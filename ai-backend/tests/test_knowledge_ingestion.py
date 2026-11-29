import json
from datetime import datetime, timedelta, timezone

import pytest

from app.knowledge_ingestion import (
    ingest_manifest_file,
    is_source_fresh,
    load_source_manifest,
    prepare_source_manifest,
)


NOW = datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)


def _record(**overrides):
    record = {
        "title": "Passport service",
        "url": "https://passport.gov.bd/",
        "excerpt": "পাসপোর্ট আবেদন সংক্রান্ত তথ্য।",
        "source_kind": "official",
        "freshness_class": "service",
        "verified_at": (NOW - timedelta(days=1)).isoformat(),
    }
    record.update(overrides)
    return record


def test_prepare_manifest_normalizes_content_and_assigns_stable_hashes():
    manifest = json.dumps(_record(excerpt="  পাসপোর্ট   আবেদন \n  সংক্রান্ত তথ্য।  "))

    prepared = prepare_source_manifest(manifest, now=NOW)

    assert len(prepared) == 1
    assert prepared[0]["excerpt"] == "পাসপোর্ট আবেদন\nসংক্রান্ত তথ্য।"
    assert len(prepared[0]["source_id"]) == 24
    assert len(prepared[0]["content_sha256"]) == 64


def test_prepare_manifest_deduplicates_identical_records():
    record = json.dumps(_record())

    prepared = prepare_source_manifest(f"{record}\n{record}", now=NOW)

    assert len(prepared) == 1


def test_ingest_manifest_file_writes_a_loadable_jsonl_manifest(tmp_path):
    now = datetime.now(timezone.utc)
    input_path = tmp_path / "reviewed.jsonl"
    output_path = tmp_path / "sources.jsonl"
    input_path.write_text(
        json.dumps(_record(verified_at=(now - timedelta(hours=1)).isoformat())),
        encoding="utf-8",
    )

    assert ingest_manifest_file(input_path, output_path) == 1
    sources, stale_count = load_source_manifest(output_path)

    assert stale_count == 0
    assert len(sources) == 1


@pytest.mark.parametrize(
    "record",
    [
        _record(url="https://example.com/passport"),
        _record(source_kind="news"),
        _record(verified_at=(NOW - timedelta(days=91)).isoformat()),
        _record(expires_at=(NOW - timedelta(hours=1)).isoformat()),
        _record(verified_at="2026-11-28T12:00:00"),
    ],
)
def test_prepare_manifest_rejects_untrusted_incomplete_or_stale_records(record):
    with pytest.raises(ValueError, match="Manifest line 1"):
        prepare_source_manifest(json.dumps(record), now=NOW)


def test_prepare_manifest_rejects_news_without_a_publication_date():
    record = _record(
        title="Bangladesh news",
        url="https://bssnews.net/news/example",
        source_kind="news",
    )

    with pytest.raises(ValueError, match="published_at"):
        prepare_source_manifest(json.dumps(record), now=NOW)


def test_source_freshness_uses_registry_policy_and_expiry():
    from app.knowledge_ingestion import IngestionSource

    source = IngestionSource.model_validate(_record())
    old_source = IngestionSource.model_validate(
        _record(verified_at=(NOW - timedelta(days=91)).isoformat())
    )

    assert is_source_fresh(source, now=NOW)
    assert not is_source_fresh(old_source, now=NOW)


def test_load_manifest_skips_stale_records_and_detects_hash_tampering(tmp_path):
    prepared = prepare_source_manifest(json.dumps(_record()), now=NOW)
    source_file = tmp_path / "sources.jsonl"
    source_file.write_text(json.dumps(prepared[0], ensure_ascii=False), encoding="utf-8")

    fresh_sources, stale_count = load_source_manifest(source_file, now=NOW)
    assert len(fresh_sources) == 1
    assert stale_count == 0

    stale_record = dict(prepared[0])
    stale_record["verified_at"] = (NOW - timedelta(days=91)).isoformat()
    source_file.write_text(json.dumps(stale_record, ensure_ascii=False), encoding="utf-8")
    fresh_sources, stale_count = load_source_manifest(source_file, now=NOW)
    assert fresh_sources == []
    assert stale_count == 1

    stale_record["excerpt"] = "tampered content"
    source_file.write_text(json.dumps(stale_record, ensure_ascii=False), encoding="utf-8")
    with pytest.raises(ValueError, match="content hash check"):
        load_source_manifest(source_file, now=NOW)
