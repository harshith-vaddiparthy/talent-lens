from __future__ import annotations

import json
from collections.abc import Callable
from pathlib import Path

from fastapi.testclient import TestClient
from fpdf import FPDF

from talent_lens_rag.api import create_app
from talent_lens_rag.config import Settings
from talent_lens_rag.models import ProviderName
from talent_lens_rag.providers import FakeProviderAdapter, ProviderAdapter


def small_pdf() -> bytes:
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", size=12)
    pdf.multi_cell(0, 8, "Employees receive 20 days of paid leave.")
    pdf.add_page()
    pdf.multi_cell(0, 8, "Managers approve leave in the HR system.")
    return bytes(pdf.output())


def build_client(tmp_path: Path) -> TestClient:
    settings = Settings(
        _env_file=None,
        talent_lens_data_dir=tmp_path / "rag-data",
    )
    provider = FakeProviderAdapter(
        answer="Employees receive 20 days [1].",
        embedding_dimension=12,
    )
    providers: dict[ProviderName, ProviderAdapter] = {
        ProviderName.OPENAI: provider,
        ProviderName.OLLAMA: provider,
    }
    health: Callable[[], dict[str, dict[str, bool | str | None]]] = (
        lambda: {
            "openai": {"available": True, "reason": None},
            "ollama": {"available": True, "reason": None},
        }
    )
    return TestClient(
        create_app(
            settings=settings,
            provider_health=health,
            providers=providers,
        )
    )


def test_document_upload_then_message_streams_ndjson_in_order(
    tmp_path: Path,
) -> None:
    with build_client(tmp_path) as client:
        conversation = client.post(
            "/conversations", json={"provider": "openai"}
        ).json()
        upload = client.post(
            f"/conversations/{conversation['id']}/documents",
            files={
                "file": (
                    "handbook.pdf",
                    small_pdf(),
                    "application/pdf",
                )
            },
        )
        response = client.post(
            f"/conversations/{conversation['id']}/messages",
            json={"prompt": "How much paid leave do employees receive?"},
        )

    assert upload.status_code == 200
    assert upload.json() == {
        "filename": "handbook.pdf",
        "pageCount": 2,
        "chunkCount": 2,
        "status": "ready",
    }
    assert response.status_code == 200
    assert response.headers["content-type"].startswith(
        "application/x-ndjson"
    )
    events = [json.loads(line) for line in response.text.splitlines()]
    assert events[0]["type"] == "sources"
    assert events[0]["citations"][0]["pageNumber"] >= 1
    assert [event["type"] for event in events[1:-1]] == [
        "token"
    ] * (len(events) - 2)
    assert events[-1] == {"type": "complete"}


def test_message_before_document_ready_uses_stable_error(
    tmp_path: Path,
) -> None:
    with build_client(tmp_path) as client:
        conversation = client.post(
            "/conversations", json={"provider": "openai"}
        ).json()
        response = client.post(
            f"/conversations/{conversation['id']}/messages",
            json={"prompt": "What is the leave policy?"},
        )

    assert response.status_code == 409
    assert response.json() == {
        "error": {
            "code": "document_not_ready",
            "message": "Upload and finish indexing a PDF before asking questions.",
            "retryable": False,
        }
    }
