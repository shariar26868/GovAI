import pytest

from app.source_registry import SOURCE_REGISTRY, is_trusted_citation_source


@pytest.mark.parametrize(
    "url",
    [
        "https://cabinet.gov.bd/",
        "https://www.passport.gov.bd/",
        "https://bssnews.net/news/example",
        "https://www.thedailystar.net/news/example",
    ],
)
def test_registry_accepts_official_and_allowlisted_domains(url):
    assert is_trusted_citation_source(url, "Source")


@pytest.mark.parametrize(
    ("url", "title"),
    [
        ("https://vertexaisearch.cloud.google.com/grounding-api-redirect/id", "bssnews.net"),
        ("https://vertexaisearch.cloud.google.com/grounding-api-redirect/id", "cabinet.gov.bd"),
    ],
)
def test_registry_accepts_trusted_google_search_redirects(url, title):
    assert is_trusted_citation_source(url, title)


@pytest.mark.parametrize(
    ("url", "title"),
    [
        ("https://vertexaisearch.cloud.google.com/grounding-api-redirect/id", "wikipedia.org"),
        ("https://vertexaisearch.cloud.google.com/grounding-api-redirect/id", "youtube.com"),
        ("https://example.com/news", "Current news"),
        ("https://cabinet.gov.bd.evil.example/", "Cabinet Division"),
        ("http://cabinet.gov.bd/", "Cabinet Division"),
    ],
)
def test_registry_rejects_untrusted_or_spoofed_domains(url, title):
    assert not is_trusted_citation_source(url, title)


def test_registry_has_versioned_official_and_publisher_sources():
    assert SOURCE_REGISTRY.schema_version == 1
    assert "gov.bd" in SOURCE_REGISTRY.official_domain_suffixes
    assert any(publisher.domain == "bssnews.net" for publisher in SOURCE_REGISTRY.trusted_publishers)
