from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import AliasChoices, Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


EmbeddingProvider = Literal["gemini", "none"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="AI_",
        env_file=Path(__file__).resolve().parents[2] / ".env",
        extra="ignore",
    )

    service_token: str = ""
    knowledge_file: Path | None = None
    generation_provider_order: str = Field(
        default="gemini,openai",
        validation_alias=AliasChoices(
            "AI_GENERATION_PROVIDER_ORDER",
            "GENERATION_PROVIDER_ORDER",
        ),
    )
    embedding_provider: EmbeddingProvider = Field(
        default="gemini",
        validation_alias=AliasChoices(
            "AI_EMBEDDING_PROVIDER",
            "EMBEDDING_PROVIDER",
        ),
    )
    web_search_provider_order: str = Field(
        default="gemini,openai",
        validation_alias=AliasChoices(
            "AI_WEB_SEARCH_PROVIDER_ORDER",
            "WEB_SEARCH_PROVIDER_ORDER",
        ),
    )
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

    @field_validator("knowledge_file", mode="before")
    @classmethod
    def empty_knowledge_file_is_unset(cls, value: str | Path | None) -> str | Path | None:
        return None if value == "" else value

    @field_validator("generation_provider_order", "web_search_provider_order", mode="before")
    @classmethod
    def normalize_provider_order(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Provider order must be a comma-separated string.")
        providers = [provider.strip().lower() for provider in value.split(",") if provider.strip()]
        if any(provider not in ("gemini", "openai") for provider in providers):
            raise ValueError("Provider order may contain only gemini and openai.")
        if len(providers) != len(set(providers)):
            raise ValueError("Provider order must not contain duplicates.")
        return ",".join(providers)

    @model_validator(mode="after")
    def require_generation_provider_order(self) -> "Settings":
        if not self.generation_provider_order:
            raise ValueError("Generation provider order must include at least one provider.")
        return self

    @property
    def configured_generation_providers(self) -> tuple[str, ...]:
        return tuple(
            provider
            for provider in self.generation_provider_order.split(",")
            if self._provider_is_configured(provider)
        )

    @property
    def configured_web_search_providers(self) -> tuple[str, ...]:
        return tuple(
            provider
            for provider in self.web_search_provider_order.split(",")
            if self._provider_is_configured(provider)
        )

    @property
    def configured_embedding_provider(self) -> str | None:
        if (
            self.embedding_provider == "gemini"
            and self.gemini_api_key
            and self.gemini_embedding_model
        ):
            return "gemini"
        return None

    @property
    def provider_configured(self) -> bool:
        return bool(self.configured_generation_providers)

    def _provider_is_configured(self, provider: str) -> bool:
        if provider == "gemini":
            return bool(self.gemini_api_key and self.gemini_model)
        if provider == "openai":
            return bool(self.openai_api_key and self.openai_model)
        return False


@lru_cache
def get_settings() -> Settings:
    return Settings()
