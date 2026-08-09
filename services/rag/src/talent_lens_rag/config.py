from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file="../../.env.local",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    talent_lens_data_dir: Path = Path("../../.data/rag")
    openai_api_key: SecretStr = SecretStr("")
    talent_lens_openai_base_url: str = "https://api.openai.com/v1"
    openai_chat_model: str = "gpt-5.6-terra"
    openai_embedding_model: str = "text-embedding-3-small"
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_chat_model: str = "qwen3:4b"
    ollama_embedding_model: str = "nomic-embed-text"
