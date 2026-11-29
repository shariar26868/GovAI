import asyncio
from types import SimpleNamespace

import pytest

from app.rag import normalize_retrieval_text, retrieve_sources, retrieve_sources_lexically


@pytest.mark.parametrize(
    ("query", "title", "excerpt"),
    [
        (
            "bortomane prodhanmontri ke?",
            "বর্তমান প্রধানমন্ত্রী",
            "বাংলাদেশের বর্তমান প্রধানমন্ত্রী সম্পর্কে সরকারি তথ্য।",
        ),
        (
            "nid card er jonno ki lagbe?",
            "জাতীয় পরিচয়পত্র সেবা",
            "জাতীয় পরিচয়পত্রের আবেদন ও সংশোধন সংক্রান্ত তথ্য।",
        ),
        (
            "bortoman sorkar ke chalacche?",
            "বর্তমান সরকার",
            "বর্তমান সরকারের কার্যক্রম ও দপ্তরসমূহ।",
        ),
    ],
)
def test_lexical_retrieval_matches_roman_bangla_queries(query, title, excerpt):
    sources = [{"title": title, "url": "https://example.gov.bd/info", "excerpt": excerpt}]

    results = retrieve_sources_lexically(query, sources)

    assert results
    assert results[0]["title"] == title


def test_query_normalization_converts_common_roman_bangla_aliases():
    assert normalize_retrieval_text("BORTOMANE Pradhan Montri?") == "বর্তমান প্রধানমন্ত্রী"
    assert normalize_retrieval_text("NID card-er jonno ki lagbe?") == "জাতীয় পরিচয়পত্র er jonno ki lagbe"


def test_semantic_retrieval_sends_normalized_query_and_documents_to_embeddings():
    captured_payloads = []

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {"embeddings": [{"values": [1.0, 0.0]}, {"values": [1.0, 0.0]}]}

    class FakeClient:
        async def post(self, url, headers, json):
            captured_payloads.append(json)
            return FakeResponse()

    sources = [
        {
            "title": "বর্তমান প্রধানমন্ত্রী",
            "url": "https://example.gov.bd/pm",
            "excerpt": "বর্তমান প্রধানমন্ত্রীর দপ্তরের তথ্য।",
        }
    ]

    results = asyncio.run(
        retrieve_sources(
            "bortomane prodhanmontri",
            sources,
            SimpleNamespace(
                gemini_embedding_model="test-roman-bangla-model",
                gemini_api_key="test-key",
            ),
            FakeClient(),
        )
    )

    assert results
    requests = captured_payloads[0]["requests"]
    assert requests[0]["content"]["parts"][0]["text"] == "বর্তমান প্রধানমন্ত্রী"
    assert requests[1]["content"]["parts"][0]["text"].startswith(
        "title বর্তমান প্রধানমন্ত্রী"
    )
