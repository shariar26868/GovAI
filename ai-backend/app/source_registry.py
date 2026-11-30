import json
import re
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator


_DOMAIN_PATTERN = re.compile(r"(?:[a-z0-9-]+\.)+[a-z]{2,}")


class TrustedPublisher(BaseModel):
    model_config = ConfigDict(extra="forbid")

    domain: str
    name: str = Field(min_length=1)
    country: str = Field(min_length=1)

    @field_validator("domain")
    @classmethod
    def validate_domain(cls, value: str) -> str:
        if not _DOMAIN_PATTERN.fullmatch(value):
            raise ValueError("Publisher domain must be a hostname.")
        return value


class SourceRegistry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: Literal[1]
    official_domain_suffixes: list[str]
    search_redirect_domains: list[str]
    freshness_policy_days: dict[Literal["current", "service", "reference"], int]
    trusted_publishers: list[TrustedPublisher]

    @field_validator("official_domain_suffixes", "search_redirect_domains")
    @classmethod
    def validate_domain_list(cls, values: list[str]) -> list[str]:
        if any(not _DOMAIN_PATTERN.fullmatch(value) for value in values):
            raise ValueError("Registry domains must be hostnames.")
        return values

    @field_validator("freshness_policy_days")
    @classmethod
    def validate_freshness_policy(
        cls,
        values: dict[Literal["current", "service", "reference"], int],
    ) -> dict[Literal["current", "service", "reference"], int]:
        if set(values) != {"current", "service", "reference"} or any(
            days < 1 for days in values.values()
        ):
            raise ValueError("Freshness policy must define positive days for each source class.")
        return values


_REGISTRY_PATH = Path(__file__).with_name("source_registry.json")
try:
    SOURCE_REGISTRY = SourceRegistry.model_validate(
        json.loads(_REGISTRY_PATH.read_text(encoding="utf-8"))
    )
except (OSError, json.JSONDecodeError, ValidationError) as exc:
    raise RuntimeError(f"Could not load the AI source registry: {_REGISTRY_PATH}") from exc


def _host_matches_domain(host: str, domain: str) -> bool:
    return host == domain or host.endswith(f".{domain}")


def get_trusted_source_kind(url: str, title: str) -> Literal["official", "news"] | None:
    try:
        parsed_url = urlsplit(url)
    except ValueError:
        return None

    host = (parsed_url.hostname or "").casefold().rstrip(".")
    if (
        parsed_url.scheme != "https"
        or not host
        or parsed_url.username is not None
        or parsed_url.password is not None
    ):
        return None

    if any(
        _host_matches_domain(host, suffix)
        for suffix in SOURCE_REGISTRY.official_domain_suffixes
    ):
        return "official"

    if any(
        _host_matches_domain(host, publisher.domain)
        for publisher in SOURCE_REGISTRY.trusted_publishers
    ):
        return "news"

    if not any(
        host == redirect_domain
        for redirect_domain in SOURCE_REGISTRY.search_redirect_domains
    ):
        return None

    title_domains = _DOMAIN_PATTERN.findall(title.casefold())
    for title_domain in title_domains:
        title_domain = title_domain.rstrip(".")
        if any(
            _host_matches_domain(title_domain, suffix)
            for suffix in SOURCE_REGISTRY.official_domain_suffixes
        ):
            return "official"
        if any(
            _host_matches_domain(title_domain, publisher.domain)
            for publisher in SOURCE_REGISTRY.trusted_publishers
        ):
            return "news"
    return None


def is_trusted_citation_source(url: str, title: str) -> bool:
    return get_trusted_source_kind(url, title) is not None
