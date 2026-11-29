import pytest
from pydantic import ValidationError

from app.config import Settings


def test_provider_capabilities_follow_configured_order_and_credentials():
    settings = Settings(
        _env_file=None,
        gemini_api_key="gemini-key",
        openai_api_key="openai-key",
        generation_provider_order="openai,gemini",
        embedding_provider="none",
        web_search_provider_order="gemini",
    )

    assert settings.configured_generation_providers == ("openai", "gemini")
    assert settings.configured_embedding_provider is None
    assert settings.configured_web_search_providers == ("gemini",)
    assert settings.provider_configured is True


def test_provider_capabilities_exclude_unconfigured_providers():
    settings = Settings(
        _env_file=None,
        openai_api_key="openai-key",
        generation_provider_order="gemini,openai",
        web_search_provider_order="gemini,openai",
    )

    assert settings.configured_generation_providers == ("openai",)
    assert settings.configured_embedding_provider is None
    assert settings.configured_web_search_providers == ("openai",)


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("generation_provider_order", ""),
        ("generation_provider_order", "openai,unknown"),
        ("web_search_provider_order", "gemini,gemini"),
        ("embedding_provider", "openai"),
    ],
)
def test_invalid_provider_capability_settings_are_rejected(field, value):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, **{field: value})


def test_empty_web_search_order_disables_search_without_disabling_generation():
    settings = Settings(
        _env_file=None,
        gemini_api_key="gemini-key",
        web_search_provider_order="",
    )

    assert settings.configured_generation_providers == ("gemini",)
    assert settings.configured_web_search_providers == ()


def test_provider_capabilities_can_be_configured_through_environment(monkeypatch):
    for name in (
        "AI_GENERATION_PROVIDER_ORDER",
        "GENERATION_PROVIDER_ORDER",
        "AI_EMBEDDING_PROVIDER",
        "EMBEDDING_PROVIDER",
        "AI_WEB_SEARCH_PROVIDER_ORDER",
        "WEB_SEARCH_PROVIDER_ORDER",
    ):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("AI_OPENAI_API_KEY", "openai-key")
    monkeypatch.setenv("GENERATION_PROVIDER_ORDER", "openai")
    monkeypatch.setenv("EMBEDDING_PROVIDER", "none")
    monkeypatch.setenv("WEB_SEARCH_PROVIDER_ORDER", "")

    settings = Settings(_env_file=None)

    assert settings.configured_generation_providers == ("openai",)
    assert settings.configured_embedding_provider is None
    assert settings.configured_web_search_providers == ()
