from __future__ import annotations

from pathlib import Path

import pytest
from fpdf import FPDF
from haystack import Document

from talent_lens_rag.conversations import ConversationRepository
from talent_lens_rag.errors import RagServiceError
from talent_lens_rag.ingestion import DocumentIngestionService
from talent_lens_rag.models import ProviderName
from talent_lens_rag.providers import FakeProviderAdapter
from talent_lens_rag.vector_store import ConversationVectorStores


def long_two_page_pdf() -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(False)
    for page_number in (1, 2):
        pdf.add_page()
        pdf.set_font("Helvetica", size=3)
        text = " ".join(
            f"p{page_number}w{word}" for word in range(700)
        )
        pdf.multi_cell(0, 1.5, text)
    return bytes(pdf.output())


def shared_word_overlap(first: str, second: str) -> int:
    first_words = first.split()
    second_words = second.split()
    maximum = min(len(first_words), len(second_words))
    return max(
        (
            size
            for size in range(1, maximum + 1)
            if first_words[-size:] == second_words[:size]
        ),
        default=0,
    )


@pytest.fixture
def ingestion_system(tmp_path: Path):
    repository = ConversationRepository(tmp_path / "rag-data")
    stores = ConversationVectorStores(repository)
    provider = FakeProviderAdapter(embedding_dimension=16)
    service = DocumentIngestionService(
        repository=repository,
        vector_stores=stores,
        providers={ProviderName.OPENAI: provider},
    )
    return repository, stores, service, provider


def test_ingestion_writes_page_aware_overlapping_chunks_before_ready(
    ingestion_system,
) -> None:
    repository, stores, service, provider = ingestion_system
    conversation = repository.create(ProviderName.OPENAI)

    result = service.ingest(
        conversation_id=conversation.id,
        filename="handbook.pdf",
        content_type="application/pdf",
        data=long_two_page_pdf(),
    )

    store = stores.get(conversation.id, provider.embedding_dimension)
    chunks = store.filter_documents()
    chunks_by_page = {
        page: sorted(
            [chunk for chunk in chunks if chunk.meta["page_number"] == page],
            key=lambda chunk: chunk.meta["chunk_index"],
        )
        for page in (1, 2)
    }

    assert result.status == "ready"
    assert result.page_count == 2
    assert result.chunk_count == len(chunks) > 0
    assert store.count_documents() == len(chunks)
    assert {chunk.meta["filename"] for chunk in chunks} == {
        "handbook.pdf"
    }
    assert {chunk.meta["page_number"] for chunk in chunks} == {1, 2}
    assert all(chunk.meta["chunk_id"] == chunk.id for chunk in chunks)
    assert max(len((chunk.content or "").split()) for chunk in chunks) <= 625

    for page_chunks in chunks_by_page.values():
        assert len(page_chunks) == 2
        overlap = shared_word_overlap(
            page_chunks[0].content or "", page_chunks[1].content or ""
        )
        assert 70 <= overlap <= 90

    document_status = service.get_status(conversation.id)
    assert document_status is not None
    assert document_status.status == "ready"
    assert document_status.chunk_count == len(chunks)
    assert not (repository.directory_for(conversation.id) / "tmp").exists()


def test_second_document_is_rejected_and_delete_closes_local_qdrant(
    ingestion_system,
) -> None:
    repository, stores, service, _provider = ingestion_system
    conversation = repository.create(ProviderName.OPENAI)
    service.ingest(
        conversation_id=conversation.id,
        filename="handbook.pdf",
        content_type="application/pdf",
        data=long_two_page_pdf(),
    )
    conversation_dir = repository.directory_for(conversation.id)

    with pytest.raises(RagServiceError) as captured:
        service.ingest(
            conversation_id=conversation.id,
            filename="another.pdf",
            content_type="application/pdf",
            data=long_two_page_pdf(),
        )

    assert captured.value.status_code == 409
    assert captured.value.code == "document_already_exists"

    stores.close_and_delete(conversation.id)
    assert not conversation_dir.exists()


def test_embedding_failure_removes_partial_vectors_and_records_retryable_state(
    tmp_path: Path,
) -> None:
    class FailingProvider(FakeProviderAdapter):
        def embed_documents(
            self, documents: list[Document]
        ) -> list[Document]:
            raise RuntimeError("embedding service failed")

    repository = ConversationRepository(tmp_path / "rag-data")
    stores = ConversationVectorStores(repository)
    provider = FailingProvider(embedding_dimension=8)
    service = DocumentIngestionService(
        repository=repository,
        vector_stores=stores,
        providers={ProviderName.OPENAI: provider},
    )
    conversation = repository.create(ProviderName.OPENAI)

    with pytest.raises(RagServiceError) as captured:
        service.ingest(
            conversation_id=conversation.id,
            filename="handbook.pdf",
            content_type="application/pdf",
            data=long_two_page_pdf(),
        )

    status = service.get_status(conversation.id)
    assert captured.value.code == "upstream_unavailable"
    assert captured.value.message == (
        "OpenAI could not create document embeddings. Check the API key, "
        "endpoint, model access, and account limits, then retry."
    )
    assert captured.value.retryable is True
    assert status is not None
    assert status.status == "failed"
    assert status.error == captured.value.message
    assert status.retryable is True
    assert not (repository.directory_for(conversation.id) / "qdrant").exists()
