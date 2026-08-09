from __future__ import annotations

import math

import httpx
from haystack import Document
from haystack.dataclasses import ChatMessage

from talent_lens_rag.config import Settings
from talent_lens_rag.providers import (
    FakeProviderAdapter,
    OllamaProviderAdapter,
    OpenAIProviderAdapter,
)


def settings(**overrides: object) -> Settings:
    return Settings(_env_file=None, **overrides)


def test_openai_is_unavailable_without_an_api_key() -> None:
    adapter = OpenAIProviderAdapter(settings(openai_api_key=""))

    assert adapter.is_available() == (
        False,
        "OpenAI is not configured on this server.",
    )


def test_ollama_connection_errors_map_to_unavailable() -> None:
    def offline(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("offline", request=request)

    with httpx.Client(transport=httpx.MockTransport(offline)) as client:
        adapter = OllamaProviderAdapter(
            settings(), health_client=client
        )
        available, reason = adapter.is_available()

    assert available is False
    assert reason == "Ollama is not reachable on this server."


def test_openai_components_use_talent_lens_endpoint_and_models(
    monkeypatch,
) -> None:
    monkeypatch.setenv("OPENAI_BASE_URL", "https://wrong.example/v1")
    adapter = OpenAIProviderAdapter(
        settings(
            openai_api_key="test-key",
            openai_embedding_model="text-embedding-3-small",
            talent_lens_openai_base_url="https://api.openai.com/v1",
        )
    )

    assert adapter.embedding_dimension == 1536
    assert adapter.document_embedder.api_base_url == "https://api.openai.com/v1"
    assert adapter.document_embedder.model == "text-embedding-3-small"
    assert adapter.document_embedder.dimensions == 1536
    assert adapter.text_embedder.api_base_url == "https://api.openai.com/v1"
    assert adapter.text_embedder.model == "text-embedding-3-small"
    assert adapter.text_embedder.dimensions == 1536
    assert adapter.chat_generator.api_base_url == "https://api.openai.com/v1"
    assert adapter.chat_generator.model == "gpt-5.6-terra"


def test_ollama_embedders_share_the_configured_model() -> None:
    adapter = OllamaProviderAdapter(
        settings(
            ollama_embedding_model="embed-local",
            ollama_chat_model="chat-local",
        )
    )

    assert adapter.embedding_dimension == 768
    assert adapter.document_embedder.model == "embed-local"
    assert adapter.document_embedder.dimensions == 768
    assert adapter.text_embedder.model == "embed-local"
    assert adapter.text_embedder.dimensions == 768
    assert adapter.chat_generator.model == "chat-local"


def test_ollama_health_requires_both_configured_models() -> None:
    def models(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"models": [{"name": "nomic-embed-text:latest"}]},
        )

    with httpx.Client(transport=httpx.MockTransport(models)) as client:
        adapter = OllamaProviderAdapter(
            settings(), health_client=client
        )
        available, reason = adapter.is_available()

    assert available is False
    assert reason == "Ollama is missing the configured chat model: qwen3:4b."


def test_fake_provider_is_deterministic_and_streams_known_tokens() -> None:
    adapter = FakeProviderAdapter(
        answer="The policy allows 20 days.", embedding_dimension=12
    )
    documents = [Document(content="Paid leave policy", meta={"page": 1})]

    embedded = adapter.embed_documents(documents)
    first_query = adapter.embed_query("Paid leave policy")
    second_query = adapter.embed_query("Paid leave policy")
    tokens = list(
        adapter.stream_answer([ChatMessage.from_user("What is the policy?")])
    )

    assert embedded[0].embedding == first_query == second_query
    assert len(first_query) == 12
    assert math.isclose(
        math.sqrt(sum(value * value for value in first_query)),
        1.0,
        rel_tol=1e-9,
    )
    assert tokens == ["The ", "policy ", "allows ", "20 ", "days."]
