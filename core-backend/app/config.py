from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="CORE_",
        env_file=Path(__file__).resolve().parents[2] / ".env",
        extra="ignore",
        populate_by_name=True,
    )

    mongo_uri: str = "mongodb://localhost:27017"
    mongo_database: str = "govai"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    ai_backend_url: str = "http://localhost:8001"
    ai_service_token: str = Field(
        default="",
        validation_alias=AliasChoices("CORE_AI_SERVICE_TOKEN", "AI_SERVICE_TOKEN"),
    )
    registration_enabled: bool = False
    registration_encryption_key: str = ""
    registration_pending_ttl_hours: int = Field(default=24, ge=1, le=24)

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
