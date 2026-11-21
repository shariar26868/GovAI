from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="AI_",
        env_file=Path(__file__).resolve().parents[2] / ".env",
        extra="ignore",
    )

    service_token: str = ""
    gemini_api_key: str = Field(
        default="",
        validation_alias=AliasChoices("AI_GEMINI_API_KEY", "GEMINI_API_KEY"),
    )
    gemini_model: str = Field(
        default="gemini-3.6-flash",
        validation_alias=AliasChoices("AI_GEMINI_MODEL", "GEMINI_MODEL"),
    )
    gemini_embedding_model: str = Field(
        default="gemini-embedding-001",
        validation_alias=AliasChoices("AI_GEMINI_EMBEDDING_MODEL", "GEMINI_EMBEDDING_MODEL"),
    )
    openai_api_key: str = Field(
        default="",
        validation_alias=AliasChoices("AI_OPENAI_API_KEY", "OPENAI_API_KEY"),
    )
    openai_model: str = Field(
        default="gpt-6-astra",
        validation_alias=AliasChoices("AI_OPENAI_MODEL", "OPENAI_MODEL"),
    )

    @property
    def provider_configured(self) -> bool:
        return bool(
            (self.gemini_api_key and self.gemini_model)
            or (self.openai_api_key and self.openai_model)
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
