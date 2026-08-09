from __future__ import annotations

from collections.abc import Callable
from contextlib import asynccontextmanager
from typing import Any
from uuid import UUID

import httpx
from fastapi import FastAPI, Response, status

from talent_lens_rag.config import Settings
from talent_lens_rag.conversations import ConversationRepository
from talent_lens_rag.errors import RagServiceError, install_error_handlers
from talent_lens_rag.models import (
    ConversationCreate,
    ConversationResponse,
    HealthResponse,
    ProviderName,
    ProviderStatus,
)


ProviderHealthCheck = Callable[[], dict[str, dict[str, Any]]]


def default_provider_health(
    settings: Settings,
) -> dict[str, dict[str, bool | str | None]]:
    openai_available = bool(
        settings.openai_api_key.get_secret_value().strip()
    )
    providers: dict[str, dict[str, bool | str | None]] = {
        "openai": {
            "available": openai_available,
            "reason": (
                None
                if openai_available
                else "OpenAI is not configured on this server."
            ),
        }
    }

    try:
        response = httpx.get(
            f"{settings.ollama_base_url.rstrip('/')}/api/tags",
            timeout=1.0,
        )
        response.raise_for_status()
    except (httpx.HTTPError, ValueError):
        providers["ollama"] = {
            "available": False,
            "reason": "Ollama is not reachable on this server.",
        }
    else:
        providers["ollama"] = {"available": True, "reason": None}

    return providers


def create_app(
    *,
    settings: Settings | None = None,
    provider_health: ProviderHealthCheck | None = None,
) -> FastAPI:
    resolved_settings = settings or Settings()
    repository = ConversationRepository(
        resolved_settings.talent_lens_data_dir
    )
    health_check = provider_health or (
        lambda: default_provider_health(resolved_settings)
    )

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        repository.cleanup_expired()
        yield

    app = FastAPI(title="Talent Lens RAG", lifespan=lifespan)
    app.state.settings = resolved_settings
    app.state.conversations = repository
    install_error_handlers(app)

    def current_provider_health() -> dict[ProviderName, ProviderStatus]:
        raw_health = health_check()
        return {
            provider: ProviderStatus.model_validate(
                raw_health.get(
                    provider.value,
                    {
                        "available": False,
                        "reason": f"{provider.value.title()} status is unavailable.",
                    },
                )
            )
            for provider in ProviderName
        }

    @app.get("/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        repository.cleanup_expired()
        return HealthResponse(providers=current_provider_health())

    @app.post(
        "/conversations",
        response_model=ConversationResponse,
        status_code=status.HTTP_201_CREATED,
    )
    def create_conversation(
        request: ConversationCreate,
    ) -> ConversationResponse:
        repository.cleanup_expired()
        provider_status = current_provider_health()[request.provider]
        if not provider_status.available:
            raise RagServiceError(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                code="provider_unavailable",
                message=(
                    provider_status.reason
                    or f"{request.provider.value.title()} is unavailable."
                ),
            )

        record = repository.create(request.provider)
        return ConversationResponse.model_validate(record)

    @app.get(
        "/conversations/{conversation_id}",
        response_model=ConversationResponse,
    )
    def get_conversation(conversation_id: UUID) -> ConversationResponse:
        record = repository.get(conversation_id)
        if record is None:
            raise RagServiceError(
                status_code=status.HTTP_404_NOT_FOUND,
                code="conversation_not_found",
                message="Conversation not found or expired.",
            )
        return ConversationResponse.model_validate(record)

    @app.delete(
        "/conversations/{conversation_id}",
        status_code=status.HTTP_204_NO_CONTENT,
    )
    def delete_conversation(conversation_id: UUID) -> Response:
        repository.delete(conversation_id)
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    return app


app = create_app()
