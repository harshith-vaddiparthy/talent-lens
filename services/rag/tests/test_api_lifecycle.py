from __future__ import annotations

import json
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from talent_lens_rag.api import create_app
from talent_lens_rag.config import Settings
from talent_lens_rag.conversations import ConversationRepository


ProviderHealth = Callable[[], dict[str, dict[str, bool | str | None]]]


@pytest.fixture
def provider_health() -> ProviderHealth:
    return lambda: {
        "openai": {"available": True, "reason": None},
        "ollama": {"available": True, "reason": None},
    }


@pytest.fixture
def data_dir(tmp_path: Path) -> Path:
    return tmp_path / "rag-data"


@pytest.fixture
def client(
    data_dir: Path, provider_health: ProviderHealth
) -> TestClient:
    settings = Settings(talent_lens_data_dir=data_dir)
    with TestClient(
        create_app(settings=settings, provider_health=provider_health)
    ) as test_client:
        yield test_client


def test_health_reports_both_providers_without_secrets(
    client: TestClient,
) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "service": "ok",
        "providers": {
            "openai": {"available": True, "reason": None},
            "ollama": {"available": True, "reason": None},
        },
    }
    assert "api_key" not in response.text.lower()


def test_create_conversation_returns_uuid_and_persists_locked_provider(
    client: TestClient, data_dir: Path
) -> None:
    response = client.post("/conversations", json={"provider": "ollama"})

    assert response.status_code == 201
    payload = response.json()
    conversation_id = UUID(payload["id"])
    assert payload["provider"] == "ollama"
    assert datetime.fromisoformat(payload["expiresAt"]) > datetime.now(UTC)

    metadata_path = (
        data_dir / "conversations" / str(conversation_id) / "metadata.json"
    )
    assert metadata_path.is_file()
    assert json.loads(metadata_path.read_text())["provider"] == "ollama"

    restarted_repository = ConversationRepository(data_dir)
    restarted_record = restarted_repository.get(conversation_id)
    assert restarted_record is not None
    assert restarted_record.provider.value == "ollama"


def test_unavailable_provider_is_rejected_before_conversation_creation(
    data_dir: Path,
) -> None:
    def provider_health() -> dict[str, dict[str, bool | str | None]]:
        return {
            "openai": {
                "available": False,
                "reason": "OpenAI is not configured on this server.",
            },
            "ollama": {"available": True, "reason": None},
        }

    settings = Settings(talent_lens_data_dir=data_dir)
    with TestClient(
        create_app(settings=settings, provider_health=provider_health)
    ) as test_client:
        response = test_client.post(
            "/conversations", json={"provider": "openai"}
        )

    assert response.status_code == 503
    assert response.json() == {
        "error": {
            "code": "provider_unavailable",
            "message": "OpenAI is not configured on this server.",
            "retryable": False,
        }
    }
    assert not (data_dir / "conversations").exists()


def test_delete_is_idempotent_for_a_known_conversation(
    client: TestClient,
) -> None:
    created = client.post(
        "/conversations", json={"provider": "openai"}
    ).json()

    first = client.delete(f"/conversations/{created['id']}")
    second = client.delete(f"/conversations/{created['id']}")

    assert first.status_code == 204
    assert second.status_code == 204


def test_unknown_conversation_uses_stable_error_contract(
    client: TestClient,
) -> None:
    response = client.get(f"/conversations/{uuid4()}")

    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "conversation_not_found",
            "message": "Conversation not found or expired.",
            "retryable": False,
        }
    }


def test_health_request_removes_expired_conversation_data(
    client: TestClient, data_dir: Path
) -> None:
    created = client.post(
        "/conversations", json={"provider": "openai"}
    ).json()
    conversation_dir = data_dir / "conversations" / created["id"]
    metadata_path = conversation_dir / "metadata.json"
    metadata = json.loads(metadata_path.read_text())
    metadata["expiresAt"] = (
        datetime.now(UTC) - timedelta(minutes=1)
    ).isoformat()
    metadata_path.write_text(json.dumps(metadata))

    response = client.get("/health")

    assert response.status_code == 200
    assert not conversation_dir.exists()


def test_repository_rejects_path_like_conversation_ids(
    data_dir: Path,
) -> None:
    repository = ConversationRepository(data_dir)

    with pytest.raises(ValueError):
        repository.get("../../outside-the-data-directory")
