from __future__ import annotations

import hashlib
import json
import os
import shutil
from dataclasses import replace
from pathlib import Path
from typing import Literal
from uuid import UUID

from haystack import Document
from haystack.components.preprocessors import DocumentCleaner, DocumentSplitter
from haystack.document_stores.types import DuplicatePolicy
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from talent_lens_rag.conversations import ConversationRepository
from talent_lens_rag.errors import RagServiceError
from talent_lens_rag.models import ProviderName
from talent_lens_rag.pdf import validate_and_extract_pdf
from talent_lens_rag.providers import ProviderAdapter
from talent_lens_rag.vector_store import ConversationVectorStores


class DocumentStatus(BaseModel):
    model_config = ConfigDict(populate_by_name=True, serialize_by_alias=True)

    filename: str
    page_count: int = Field(alias="pageCount")
    chunk_count: int = Field(alias="chunkCount")
    status: Literal["indexing", "ready", "failed"]
    retryable: bool = False
    error: str | None = None


class DocumentIngestionService:
    def __init__(
        self,
        *,
        repository: ConversationRepository,
        vector_stores: ConversationVectorStores,
        providers: dict[ProviderName, ProviderAdapter],
    ) -> None:
        self.repository = repository
        self.vector_stores = vector_stores
        self.providers = providers
        self.cleaner = DocumentCleaner()
        self.splitter = DocumentSplitter(
            split_by="word",
            split_length=600,
            split_overlap=75,
            respect_sentence_boundary=False,
        )

    def ingest(
        self,
        *,
        conversation_id: UUID,
        filename: str,
        content_type: str,
        data: bytes,
    ) -> DocumentStatus:
        conversation = self.repository.get(conversation_id)
        if conversation is None:
            raise RagServiceError(
                status_code=404,
                code="conversation_not_found",
                message="Conversation not found or expired.",
            )

        conversation_dir = self.repository.directory_for(conversation_id)
        status_path = conversation_dir / "document.json"
        safe_filename = Path(filename.replace("\\", "/")).name
        self._claim_document(status_path, safe_filename)
        temp_root = conversation_dir / "tmp"

        try:
            page_documents = validate_and_extract_pdf(
                filename=filename,
                content_type=content_type,
                data=data,
                temp_root=temp_root,
            )
            cleaned = self.cleaner.run(documents=page_documents)["documents"]
            page_anchored_documents = [
                replace(
                    document,
                    meta={
                        **document.meta,
                        "_pdf_page_number": document.meta["page_number"],
                    },
                )
                for document in cleaned
            ]
            split_documents = self.splitter.run(
                documents=page_anchored_documents
            )["documents"]
            chunks = self._prepare_chunks(
                conversation_id, split_documents
            )
            provider = self.providers[conversation.provider]
            try:
                embedded_chunks = provider.embed_documents(chunks)
            except Exception as error:
                raise self._embedding_service_error(
                    conversation.provider
                ) from error
            self._validate_embeddings(
                embedded_chunks, provider.embedding_dimension
            )
            store = self.vector_stores.get(
                conversation_id, provider.embedding_dimension
            )
            written = store.write_documents(
                embedded_chunks, policy=DuplicatePolicy.FAIL
            )
            if written != len(embedded_chunks):
                raise RuntimeError("Not every document chunk was written.")

            ready = DocumentStatus(
                filename=page_documents[0].meta["filename"],
                pageCount=len(page_documents),
                chunkCount=written,
                status="ready",
            )
            self._write_status(status_path, ready)
            return ready
        except RagServiceError as error:
            self.vector_stores.reset(conversation_id)
            self._write_failed_status(status_path, safe_filename, error)
            raise
        except Exception as error:
            self.vector_stores.reset(conversation_id)
            service_error = RagServiceError(
                status_code=503,
                code="upstream_unavailable",
                message="The document could not be indexed right now.",
                retryable=True,
            )
            self._write_failed_status(
                status_path, safe_filename, service_error
            )
            raise service_error from error
        finally:
            shutil.rmtree(temp_root, ignore_errors=True)

    def get_status(self, conversation_id: UUID) -> DocumentStatus | None:
        status_path = (
            self.repository.directory_for(conversation_id) / "document.json"
        )
        if not status_path.is_file():
            return None
        try:
            return DocumentStatus.model_validate_json(
                status_path.read_text(encoding="utf-8")
            )
        except (OSError, ValidationError, ValueError):
            return None

    @staticmethod
    def _claim_document(status_path: Path, filename: str) -> None:
        status = DocumentStatus(
            filename=filename,
            pageCount=0,
            chunkCount=0,
            status="indexing",
        )
        try:
            descriptor = os.open(
                status_path,
                os.O_WRONLY | os.O_CREAT | os.O_EXCL,
                0o600,
            )
        except FileExistsError as error:
            raise RagServiceError(
                status_code=409,
                code="document_already_exists",
                message="This conversation already has a document.",
            ) from error
        with os.fdopen(descriptor, "w", encoding="utf-8") as file:
            json.dump(status.model_dump(by_alias=True), file)

    @staticmethod
    def _prepare_chunks(
        conversation_id: UUID, documents: list[Document]
    ) -> list[Document]:
        chunks: list[Document] = []
        for chunk_index, document in enumerate(documents):
            content = document.content or ""
            page_number = document.meta.get(
                "_pdf_page_number", document.meta.get("page_number")
            )
            public_meta = {
                key: value
                for key, value in document.meta.items()
                if key != "_pdf_page_number"
            }
            chunk_id = hashlib.sha256(
                (
                    f"{conversation_id}:{chunk_index}:"
                    f"{page_number}:{content}"
                ).encode("utf-8")
            ).hexdigest()
            chunks.append(
                replace(
                    document,
                    id=chunk_id,
                    meta={
                        **public_meta,
                        "page_number": page_number,
                        "chunk_id": chunk_id,
                        "chunk_index": chunk_index,
                    },
                )
            )
        return chunks

    @staticmethod
    def _validate_embeddings(
        documents: list[Document], expected_dimension: int
    ) -> None:
        if not documents:
            raise RuntimeError("No document chunks were produced.")
        if any(
            document.embedding is None
            or len(document.embedding) != expected_dimension
            for document in documents
        ):
            raise RuntimeError("Provider returned invalid document embeddings.")

    @staticmethod
    def _embedding_service_error(provider: ProviderName) -> RagServiceError:
        if provider == ProviderName.OPENAI:
            message = (
                "OpenAI could not create document embeddings. Check the API "
                "key, endpoint, model access, and account limits, then retry."
            )
        else:
            message = (
                "Ollama could not create document embeddings. Confirm the "
                "service and configured embedding model are available, then "
                "retry."
            )
        return RagServiceError(
            status_code=503,
            code="upstream_unavailable",
            message=message,
            retryable=True,
        )

    @staticmethod
    def _write_failed_status(
        status_path: Path,
        filename: str,
        error: RagServiceError,
    ) -> None:
        DocumentIngestionService._write_status(
            status_path,
            DocumentStatus(
                filename=filename,
                pageCount=0,
                chunkCount=0,
                status="failed",
                retryable=error.retryable,
                error=error.message,
            ),
        )

    @staticmethod
    def _write_status(status_path: Path, status: DocumentStatus) -> None:
        temporary_path = status_path.with_suffix(".json.tmp")
        temporary_path.write_text(
            status.model_dump_json(by_alias=True, indent=2),
            encoding="utf-8",
        )
        os.chmod(temporary_path, 0o600)
        os.replace(temporary_path, status_path)
