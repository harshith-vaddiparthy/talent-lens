from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ApiModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True, serialize_by_alias=True)


class ProviderName(str, Enum):
    OPENAI = "openai"
    OLLAMA = "ollama"


class ProviderStatus(ApiModel):
    available: bool
    reason: str | None = None


class HealthResponse(ApiModel):
    service: str = "ok"
    providers: dict[ProviderName, ProviderStatus]


class ConversationCreate(ApiModel):
    provider: ProviderName


class ConversationResponse(ApiModel):
    id: UUID
    provider: ProviderName
    expires_at: datetime = Field(alias="expiresAt")


class ConversationRecord(ConversationResponse):
    created_at: datetime = Field(alias="createdAt")


class DocumentReady(ApiModel):
    filename: str
    page_count: int = Field(alias="pageCount")
    chunk_count: int = Field(alias="chunkCount")
    status: str = "ready"


class MessageCreate(ApiModel):
    prompt: str = Field(min_length=1, max_length=4000)

    @field_validator("prompt")
    @classmethod
    def prompt_must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Prompt must not be blank.")
        return stripped
