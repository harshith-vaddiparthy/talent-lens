from __future__ import annotations

import hashlib
import math
import re
from collections.abc import Iterator
from dataclasses import replace
from queue import Queue
from threading import Thread
from typing import Any, Protocol, cast, runtime_checkable

import httpx
from haystack import Document
from haystack.components.embedders import (
    OpenAIDocumentEmbedder,
    OpenAITextEmbedder,
)
from haystack.components.generators.chat import OpenAIChatGenerator
from haystack.dataclasses import ChatMessage, StreamingChunk
from haystack.utils import Secret
from haystack_integrations.components.embedders.ollama import (
    OllamaDocumentEmbedder,
    OllamaTextEmbedder,
)
from haystack_integrations.components.generators.ollama import (
    OllamaChatGenerator,
)

from talent_lens_rag.config import Settings
from talent_lens_rag.models import ProviderName


OPENAI_EMBEDDING_DIMENSION = 1536
OLLAMA_EMBEDDING_DIMENSION = 768


@runtime_checkable
class ProviderAdapter(Protocol):
    name: ProviderName
    embedding_dimension: int

    def is_available(self) -> tuple[bool, str | None]: ...

    def embed_documents(self, documents: list[Document]) -> list[Document]: ...

    def embed_query(self, text: str) -> list[float]: ...

    def stream_answer(self, messages: list[ChatMessage]) -> Iterator[str]: ...


class OpenAIProviderAdapter:
    name = ProviderName.OPENAI
    embedding_dimension = OPENAI_EMBEDDING_DIMENSION

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        api_key = _openai_secret(settings)
        api_base_url = settings.talent_lens_openai_base_url.rstrip("/")
        self.document_embedder = OpenAIDocumentEmbedder(
            api_key=api_key,
            model=settings.openai_embedding_model,
            dimensions=self.embedding_dimension,
            api_base_url=api_base_url,
            progress_bar=False,
        )
        self.text_embedder = OpenAITextEmbedder(
            api_key=api_key,
            model=settings.openai_embedding_model,
            dimensions=self.embedding_dimension,
            api_base_url=api_base_url,
        )
        self.chat_generator = OpenAIChatGenerator(
            api_key=api_key,
            model=settings.openai_chat_model,
            api_base_url=api_base_url,
        )

    def is_available(self) -> tuple[bool, str | None]:
        if not self.settings.openai_api_key.get_secret_value().strip():
            return False, "OpenAI is not configured on this server."
        return True, None

    def embed_documents(self, documents: list[Document]) -> list[Document]:
        result = self.document_embedder.run(documents=documents)
        return cast(list[Document], result["documents"])

    def embed_query(self, text: str) -> list[float]:
        result = self.text_embedder.run(text=text)
        return cast(list[float], result["embedding"])

    def stream_answer(self, messages: list[ChatMessage]) -> Iterator[str]:
        return _stream_generator(self.chat_generator, messages)


class OllamaProviderAdapter:
    name = ProviderName.OLLAMA
    embedding_dimension = OLLAMA_EMBEDDING_DIMENSION

    def __init__(
        self,
        settings: Settings,
        *,
        health_client: httpx.Client | None = None,
    ) -> None:
        self.settings = settings
        self.health_client = health_client
        base_url = settings.ollama_base_url.rstrip("/")
        self.document_embedder = OllamaDocumentEmbedder(
            model=settings.ollama_embedding_model,
            url=base_url,
            dimensions=self.embedding_dimension,
            progress_bar=False,
        )
        self.text_embedder = OllamaTextEmbedder(
            model=settings.ollama_embedding_model,
            url=base_url,
            dimensions=self.embedding_dimension,
        )
        self.chat_generator = OllamaChatGenerator(
            model=settings.ollama_chat_model,
            url=base_url,
        )

    def is_available(self) -> tuple[bool, str | None]:
        url = f"{self.settings.ollama_base_url.rstrip('/')}/api/tags"
        try:
            if self.health_client is None:
                response = httpx.get(url, timeout=2.0)
            else:
                response = self.health_client.get(url, timeout=2.0)
            response.raise_for_status()
            payload = response.json()
        except (httpx.HTTPError, ValueError):
            return False, "Ollama is not reachable on this server."

        installed_models = {
            str(model.get("name") or model.get("model"))
            for model in payload.get("models", [])
            if isinstance(model, dict)
            and (model.get("name") or model.get("model"))
        }
        required_models = (
            ("embedding", self.settings.ollama_embedding_model),
            ("chat", self.settings.ollama_chat_model),
        )
        for purpose, model in required_models:
            if not _has_ollama_model(model, installed_models):
                return (
                    False,
                    f"Ollama is missing the configured {purpose} model: {model}.",
                )
        return True, None

    def embed_documents(self, documents: list[Document]) -> list[Document]:
        result = self.document_embedder.run(documents=documents)
        return cast(list[Document], result["documents"])

    def embed_query(self, text: str) -> list[float]:
        result = self.text_embedder.run(text=text)
        return cast(list[float], result["embedding"])

    def stream_answer(self, messages: list[ChatMessage]) -> Iterator[str]:
        return _stream_generator(self.chat_generator, messages)


class FakeProviderAdapter:
    def __init__(
        self,
        *,
        answer: str = "Grounded test answer.",
        embedding_dimension: int = 16,
        name: ProviderName = ProviderName.OPENAI,
    ) -> None:
        if embedding_dimension <= 0:
            raise ValueError("Embedding dimension must be positive.")
        self.answer = answer
        self.embedding_dimension = embedding_dimension
        self.name = name

    def is_available(self) -> tuple[bool, str | None]:
        return True, None

    def embed_documents(self, documents: list[Document]) -> list[Document]:
        return [
            replace(
                document,
                embedding=self.embed_query(document.content or ""),
            )
            for document in documents
        ]

    def embed_query(self, text: str) -> list[float]:
        values: list[float] = []
        counter = 0
        while len(values) < self.embedding_dimension:
            digest = hashlib.sha256(
                f"{counter}:{text}".encode("utf-8")
            ).digest()
            values.extend((byte - 127.5) / 127.5 for byte in digest)
            counter += 1
        values = values[: self.embedding_dimension]
        norm = math.sqrt(sum(value * value for value in values))
        return [value / norm for value in values]

    def stream_answer(self, messages: list[ChatMessage]) -> Iterator[str]:
        del messages
        yield from re.findall(r"\S+\s*", self.answer)


def build_provider_adapters(
    settings: Settings,
) -> dict[ProviderName, ProviderAdapter]:
    return {
        ProviderName.OPENAI: OpenAIProviderAdapter(settings),
        ProviderName.OLLAMA: OllamaProviderAdapter(settings),
    }


def _openai_secret(settings: Settings) -> Secret:
    configured_key = settings.openai_api_key.get_secret_value()
    if configured_key:
        return Secret.from_token(configured_key)
    return Secret.from_env_var("OPENAI_API_KEY", strict=False)


def _has_ollama_model(required: str, installed: set[str]) -> bool:
    if required in installed:
        return True
    if ":" not in required and f"{required}:latest" in installed:
        return True
    return False


def _stream_generator(
    generator: Any, messages: list[ChatMessage]
) -> Iterator[str]:
    events: Queue[str | Exception | object] = Queue()
    complete = object()

    def on_chunk(chunk: StreamingChunk) -> None:
        if chunk.content:
            events.put(chunk.content)

    def run() -> None:
        try:
            generator.run(messages=messages, streaming_callback=on_chunk)
        except Exception as error:
            events.put(error)
        finally:
            events.put(complete)

    Thread(target=run, daemon=True).start()
    while True:
        event = events.get()
        if event is complete:
            return
        if isinstance(event, Exception):
            raise event
        yield cast(str, event)
