from __future__ import annotations

import os
import shutil
from threading import RLock
from uuid import UUID

from haystack_integrations.document_stores.qdrant import (
    QdrantDocumentStore,
)

from talent_lens_rag.conversations import ConversationRepository


class ConversationVectorStores:
    def __init__(self, repository: ConversationRepository) -> None:
        self.repository = repository
        self._stores: dict[UUID, tuple[int, QdrantDocumentStore]] = {}
        self._lock = RLock()

    def get(
        self, conversation_id: UUID, embedding_dimension: int
    ) -> QdrantDocumentStore:
        with self._lock:
            cached = self._stores.get(conversation_id)
            if cached is not None:
                cached_dimension, store = cached
                if cached_dimension != embedding_dimension:
                    raise ValueError(
                        "The conversation embedding dimension is locked."
                    )
                return store

            conversation_dir = self.repository.directory_for(conversation_id)
            if not (conversation_dir / "metadata.json").is_file():
                raise KeyError("Conversation not found or expired.")
            qdrant_dir = conversation_dir / "qdrant"
            store = QdrantDocumentStore(
                path=str(qdrant_dir),
                index="chunks",
                embedding_dim=embedding_dimension,
                similarity="cosine",
                recreate_index=False,
                progress_bar=False,
            )
            if qdrant_dir.exists():
                os.chmod(qdrant_dir, 0o700)
            self._stores[conversation_id] = (embedding_dimension, store)
            return store

    def close(self, conversation_id: UUID) -> None:
        with self._lock:
            cached = self._stores.pop(conversation_id, None)
        if cached is not None:
            _dimension, store = cached
            store.close()

    def reset(self, conversation_id: UUID) -> None:
        self.close(conversation_id)
        qdrant_dir = (
            self.repository.directory_for(conversation_id) / "qdrant"
        )
        if qdrant_dir.is_dir():
            shutil.rmtree(qdrant_dir)

    def close_and_delete(self, conversation_id: UUID) -> None:
        self.reset(conversation_id)
        self.repository.delete(conversation_id)

    def close_all(self) -> None:
        with self._lock:
            conversation_ids = list(self._stores)
        for conversation_id in conversation_ids:
            self.close(conversation_id)
