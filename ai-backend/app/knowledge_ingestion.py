import argparse
import hashlib
import json
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable, Literal
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    ValidationError,
    field_validator,
    model_validator,
)

from app.source_registry import (
    SOURCE_REGISTRY,
    get_trusted_source_kind,
    is_trusted_citation_source,
)


FreshnessClass = Literal["current", "service", "reference"]
SourceKind = Literal["official", "news"]
_MAX_MANIFEST_RECORDS = 1000


class KnowledgeSource(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=200)
    url: HttpUrl
    excerpt: str = Field(min_length=1, max_length=4000)
    source_kind: SourceKind | None = None
    freshness_class: FreshnessClass | None = None
    published_at: datetime | None = None
    verified_at: datetime | None = None
    expires_at: datetime | None = None
    source_id: str | None = None
    content_sha256: str | None = None

    @field_validator("published_at", "verified_at", "expires_at")
    @classmethod
    def require_timezone_aware(
        cls,
        value: datetime | None,
    ) -> datetime | None:
        if value is not None and value.utcoffset() is None:
            raise ValueError("Source timestamps must include a timezone.")
        return value

    @model_validator(mode="after")
    def validate_provenance(self) -> "KnowledgeSource":
        metadata = (
            self.source_kind,
            self.freshness_class,
            self.published_at,
            self.verified_at,
            self.expires_at,
        )
        if any(value is not None for value in metadata):
            if self.source_kind is None or self.freshness_class is None or self.verified_at is None:
                raise ValueError("Source provenance requires kind, freshness class, and verified_at.")
            if not is_trusted_citation_source(str(self.url), self.title):
                raise ValueError("Source URL is not in the trusted source registry.")
            if urlsplit(str(self.url)).hostname in SOURCE_REGISTRY.search_redirect_domains:
                raise ValueError("Ingest canonical publisher URLs, not search redirect URLs.")
            if get_trusted_source_kind(str(self.url), self.title) != self.source_kind:
                raise ValueError("Source kind does not match the registered source domain.")
            if self.source_kind == "news" and self.published_at is None:
                raise ValueError("News sources require published_at.")
            if self.published_at is not None and self.published_at > self.verified_at:
                raise ValueError("published_at cannot be later than verified_at.")
            if self.expires_at is not None and self.expires_at <= self.verified_at:
                raise ValueError("expires_at must be later than verified_at.")
        if (self.source_id is None) != (self.content_sha256 is None):
            raise ValueError("source_id and content_sha256 must be provided together.")
        if self.content_sha256 is not None and not re.fullmatch(r"[a-f0-9]{64}", self.content_sha256):
            raise ValueError("content_sha256 must be a lowercase SHA-256 digest.")
        return self


class IngestionSource(KnowledgeSource):
    source_kind: SourceKind
    freshness_class: FreshnessClass
    verified_at: datetime


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _normalize_excerpt(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text)
    return "\n".join(" ".join(line.split()) for line in normalized.splitlines()).strip()


def _source_hashes(url: str, excerpt: str) -> tuple[str, str]:
    content_hash = hashlib.sha256(excerpt.encode("utf-8")).hexdigest()
    source_id = hashlib.sha256(f"{url}\0{content_hash}".encode("utf-8")).hexdigest()[:24]
    return source_id, content_hash


def is_source_fresh(source: KnowledgeSource, now: datetime | None = None) -> bool:
    if source.freshness_class is None:
        return True

    now = now or _utc_now()
    if now.utcoffset() is None:
        raise ValueError("Current time must include a timezone.")

    verified_at = source.verified_at
    if verified_at is None or verified_at > now:
        return False
    if source.expires_at is not None and source.expires_at <= now:
        return False

    max_age = timedelta(
        days=SOURCE_REGISTRY.freshness_policy_days[source.freshness_class]
    )
    if now - verified_at > max_age:
        return False

    if source.source_kind == "news":
        if source.published_at is None or source.published_at > now:
            return False
        if now - source.published_at > max_age:
            return False
    return True


def prepare_source_manifest(
    manifest_text: str,
    now: datetime | None = None,
) -> list[dict[str, str | None]]:
    now = now or _utc_now()
    if now.utcoffset() is None:
        raise ValueError("Current time must include a timezone.")

    prepared: list[dict[str, str | None]] = []
    seen_sources: set[str] = set()
    for line_number, line in enumerate(manifest_text.splitlines(), start=1):
        if not line.strip():
            continue
        try:
            record = IngestionSource.model_validate_json(line)
        except (json.JSONDecodeError, ValidationError) as exc:
            raise ValueError(f"Manifest line {line_number} is invalid: {exc}") from exc

        if not is_source_fresh(record, now):
            raise ValueError(
                f"Manifest line {line_number} is expired or outside its freshness policy."
            )

        excerpt = _normalize_excerpt(record.excerpt)
        if not excerpt:
            raise ValueError(f"Manifest line {line_number} has no readable excerpt.")
        source_id, content_sha256 = _source_hashes(str(record.url), excerpt)
        if source_id in seen_sources:
            continue
        seen_sources.add(source_id)
        if len(seen_sources) > _MAX_MANIFEST_RECORDS:
            raise ValueError(f"Manifest exceeds the {_MAX_MANIFEST_RECORDS}-record limit.")

        prepared_record = record.model_dump(mode="json")
        prepared_record.update(
            excerpt=excerpt,
            source_id=source_id,
            content_sha256=content_sha256,
        )
        prepared.append(prepared_record)
    return prepared


def load_source_manifest(
    path: Path,
    now: datetime | None = None,
) -> tuple[list[KnowledgeSource], int]:
    manifest_text = path.read_text(encoding="utf-8")
    sources: list[KnowledgeSource] = []
    stale_count = 0
    seen_ids: set[str] = set()

    for line_number, line in enumerate(manifest_text.splitlines(), start=1):
        if not line.strip():
            continue
        try:
            source = KnowledgeSource.model_validate_json(line)
        except (json.JSONDecodeError, ValidationError) as exc:
            raise ValueError(f"Knowledge file line {line_number} is invalid: {exc}") from exc

        if (
            source.source_id is None
            or source.content_sha256 is None
            or source.freshness_class is None
            or source.verified_at is None
        ):
            raise ValueError(f"Knowledge file line {line_number} is missing ingestion metadata.")

        expected_id, expected_hash = _source_hashes(
            str(source.url),
            _normalize_excerpt(source.excerpt),
        )
        if source.source_id != expected_id or source.content_sha256 != expected_hash:
            raise ValueError(f"Knowledge file line {line_number} failed its content hash check.")
        if source.source_id in seen_ids:
            raise ValueError(f"Knowledge file contains duplicate source_id on line {line_number}.")
        seen_ids.add(source.source_id)
        if len(seen_ids) > _MAX_MANIFEST_RECORDS:
            raise ValueError(f"Knowledge file exceeds the {_MAX_MANIFEST_RECORDS}-record limit.")

        if is_source_fresh(source, now):
            sources.append(source)
        else:
            stale_count += 1
    return sources, stale_count


def ingest_manifest_file(input_path: Path, output_path: Path) -> int:
    resolved_input = input_path.resolve(strict=True)
    resolved_output = output_path.resolve()
    if resolved_input == resolved_output:
        raise ValueError("Input and output paths must be different.")

    prepared = prepare_source_manifest(resolved_input.read_text(encoding="utf-8"))
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_text = "".join(
        json.dumps(record, ensure_ascii=False, sort_keys=True) + "\n"
        for record in prepared
    )
    temporary_path = output_path.with_name(f"{output_path.name}.tmp")
    temporary_path.write_text(output_text, encoding="utf-8")
    temporary_path.replace(output_path)
    return len(prepared)


def main(argv: Iterable[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Validate and prepare GovAI source records.")
    parser.add_argument("--input", type=Path, required=True, help="Input JSONL manifest.")
    parser.add_argument("--output", type=Path, required=True, help="Prepared JSONL output.")
    args = parser.parse_args(argv)
    try:
        count = ingest_manifest_file(args.input, args.output)
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    print(f"Prepared {count} trusted, fresh source record(s) in {args.output}.")


if __name__ == "__main__":
    main()
