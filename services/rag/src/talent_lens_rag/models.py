from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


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
