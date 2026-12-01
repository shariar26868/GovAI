import pytest
from fastapi.testclient import TestClient

from app.main import app


def test_ai_health_is_live_without_a_provider():
    response = TestClient(app).get("/health/live")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_ai_readiness_reports_configured_capabilities(monkeypatch):
    from app.config import Settings

    monkeypatch.setattr(
        "app.main.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            openai_api_key="openai-test-key",
            generation_provider_order="openai",
            embedding_provider="none",
            web_search_provider_order="openai",
        ),
    )

    response = TestClient(app).get("/health/ready")

    assert response.status_code == 200
    assert response.json() == {
        "ready": True,
        "provider_configured": True,
        "generation_providers": ["openai"],
        "embedding_provider": None,
        "web_search_providers": ["openai"],
    }


def test_chat_is_unavailable_without_service_credentials(monkeypatch):
    from app.config import get_settings

    monkeypatch.setenv("AI_SERVICE_TOKEN", "")
    get_settings.cache_clear()
    try:
        response = TestClient(app).post(
            "/internal/v1/chat",
            json={"message": "পাসপোর্টের জন্য কী লাগবে?"},
        )
    finally:
        get_settings.cache_clear()

    assert response.status_code == 503


@pytest.mark.parametrize(
    ("message", "out_of_scope"),
    [
        ("USA politics niye bolo", True),
        ("latest USA election update", True),
        ("latest world news", True),
        ("আমেরিকার রাজনীতি নিয়ে বলো", True),
        ("বর্তমানে বাংলাদেশের প্রধানমন্ত্রী কে?", True),
        ("বাংলাদেশের বর্তমান সরকার কে চালাচ্ছে?", True),
        ("প্রধান মন্ত্রীর বিশেষ সহকারী কে?", True),
        ("বাংলাদেশের রাজনীতি ও শেখ মুজিব সম্পর্কে বলো", True),
        ("Khaleda Zia, Ziaur Rahman, Sheikh Mujib সম্পর্কে বলো", True),
        ("Explain Python decorators", True),
        ("bruh whatsapp", True),
        ("ami ranna korte pari na", True),
        ("Why did Nokia lose its dominance?", True),
        ("Sigreat ki ki ache", True),
        ("হাই", False),
        ("What is this website for?", False),
        ("GovAI ki?", False),
        ("এই সাইট কী?", False),
        ("বাংলাদেশের সর্বশেষ খবর কী?", True),
        ("বাংলাদেশের সর্বশেষ পাসপোর্ট আপডেট কী?", False),
        ("ই-পাসপোর্টের জন্য কী কী কাগজ লাগে?", False),
        ("সরকারি সেবার আবেদন লিংক কোথায়?", False),
        ("সরকারি চাকরির আবেদনের শেষ তারিখ কী?", False),
        ("hey, DM watch ki", True),
        ("Dhaka, Nilkhet e book best shop konta?", True),
        ("BNP'r Sylhet division er president ke?", True),
        ("Amake currently desh er news gula dite parba?", True),
        ("DM Watch er R&D director ke?", True),
        ("Amader website build e help korte parba?", True),
    ],
)
def test_chat_scope_classifier(message, out_of_scope):
    from app.api.routes import _is_out_of_scope

    assert _is_out_of_scope(message) is out_of_scope


@pytest.mark.parametrize(
    ("message", "needs_search"),
    [
        ("হাই", False),
        ("Explain Python decorators", False),
        ("বাংলাদেশের সর্বশেষ খবর কী?", False),
        ("বাংলাদেশে সরকারি চাকরির আবেদনের শেষ তারিখ কী?", True),
        ("বাংলাদেশের সর্বশেষ পাসপোর্ট আপডেট কী?", True),
        ("বাংলাদেশের রাজনীতি নিয়ে বিস্তারিত বলো", False),
        ("শেখ মুজিবের রাজনৈতিক ভূমিকা কী?", False),
        ("বর্তমানে বাংলাদেশের প্রধানমন্ত্রী কে?", False),
        ("প্রধান মন্ত্রীর বিশেষ সহকারী কে?", False),
        ("বাংলাদেশের বর্তমান সরকার কে চালাচ্ছে?", False),
        ("Bangladesher bortoman prodhanmontri ke?", False),
        ("bortomane sorkar ke chalacche?", False),
        ("What is the passport fee?", True),
        ("Please cite sources for that", False),
    ],
)
def test_web_search_intent_router(message, needs_search):
    from app.api.routes import _needs_web_search

    assert _needs_web_search(message) is needs_search


def test_chat_scope_classifier_keeps_service_follow_up_in_context():
    from app.api.routes import ChatTurn, _is_out_of_scope

    history = [
        ChatTurn(role="user", content="ই-পাসপোর্টের জন্য কী লাগবে?"),
        ChatTurn(role="assistant", content="সরকারি পোর্টালে আবেদন করুন।"),
    ]

    assert _is_out_of_scope("এর লিংক দিন", history) is False
    assert _is_out_of_scope("bruh whatsapp", history) is True


def test_web_search_router_only_searches_in_scope_service_topics():
    from app.api.routes import ChatTurn, _needs_web_search

    service_history = [
        ChatTurn(role="user", content="ই-পাসপোর্টের জন্য কী লাগবে?"),
        ChatTurn(role="assistant", content="সরকারি পোর্টালে আবেদন করুন।"),
    ]

    assert _needs_web_search("এর লিংক দিন", service_history) is True
    assert _needs_web_search("বর্তমানে বাংলাদেশের প্রধানমন্ত্রী কে?") is False
    assert _needs_web_search("বাংলাদেশের সর্বশেষ খবর কী?") is False


def test_chat_returns_scope_refusal_without_provider(monkeypatch):
    from app.config import Settings

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(_env_file=None, service_token="core-service-token"),
    )

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "বর্তমানে বাংলাদেশের প্রধানমন্ত্রী কে?"},
    )

    assert response.status_code == 200
    assert "সরকারি সেবা" in response.json()["answer"]
    assert "অন্য বিষয়" in response.json()["answer"]
    assert response.json()["sources"] == []


@pytest.mark.parametrize(
    "message",
    [
        "bruh whatsapp",
        "ami ranna korte pari na",
        "Why did Nokia lose its dominance?",
        "hey, DM watch ki",
        "Dhaka, Nilkhet e book best shop konta?",
        "BNP'r Sylhet division er president ke?",
        "Amake currently desh er news gula dite parba?",
        "DM Watch er R&D director ke?",
        "Amader website build e help korte parba?",
    ],
)
def test_unrelated_chat_is_redirected_without_provider(monkeypatch, message):
    from app.config import Settings

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(_env_file=None, service_token="core-service-token"),
    )

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": message},
    )

    assert response.status_code == 200
    assert "GovAI" in response.json()["answer"]
    assert (
        "সরকারি সেবা" in response.json()["answer"]
        or "government services" in response.json()["answer"]
    )
    assert response.json()["sources"] == []


def test_untrusted_web_domains_are_not_returned_as_citations():
    from app.api.routes import _citation_source

    seen_urls = set()
    assert _citation_source(
        "https://vertexaisearch.cloud.google.com/grounding-api-redirect/example",
        "wikipedia.org",
        seen_urls,
    ) is None
    assert _citation_source(
        "https://vertexaisearch.cloud.google.com/grounding-api-redirect/example",
        "youtube.com",
        seen_urls,
    ) is None
    assert _citation_source(
        "https://example.com/current-news",
        "Current news",
        seen_urls,
    ) is None
    assert _citation_source(
        "https://vertexaisearch.cloud.google.com/grounding-api-redirect/example",
        "bssnews.net",
        seen_urls,
    ) is not None
    assert _citation_source(
        "https://cabinet.gov.bd/",
        "Cabinet Division",
        seen_urls,
    ) is not None


def test_chat_uses_fresh_manifest_sources_and_omits_stale_content(monkeypatch, tmp_path):
    import json
    from datetime import datetime, timedelta, timezone

    from app.config import Settings
    from app.knowledge_ingestion import prepare_source_manifest

    now = datetime.now(timezone.utc)
    records = [
        {
            "title": "Passport application",
            "url": "https://passport.gov.bd/",
            "excerpt": "নতুন পাসপোর্ট আবেদনের জন্য প্রয়োজনীয় কাগজপত্র।",
            "source_kind": "official",
            "freshness_class": "service",
            "verified_at": (now - timedelta(days=1)).isoformat(),
        },
        {
            "title": "Expired passport instructions",
            "url": "https://dip.gov.bd/",
            "excerpt": "STALE_CONTENT_MUST_NOT_REACH_THE_MODEL",
            "source_kind": "official",
            "freshness_class": "service",
            "verified_at": (now - timedelta(days=1)).isoformat(),
        },
    ]
    prepared = []
    for record in records:
        prepared.extend(prepare_source_manifest(json.dumps(record), now=now))
    prepared[1]["verified_at"] = (now - timedelta(days=91)).isoformat()
    manifest_path = tmp_path / "sources.jsonl"
    manifest_path.write_text(
        "\n".join(json.dumps(record, ensure_ascii=False) for record in prepared),
        encoding="utf-8",
    )
    captured_payloads = []

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [
                    {"content": {"parts": [{"text": "সরকারি নির্দেশনা দেখুন।"}]}}
                ]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 30.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, headers, json):
            captured_payloads.append(json)
            return FakeResponse()

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
            gemini_embedding_model="",
            knowledge_file=manifest_path,
        ),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "passport"},
    )

    assert response.status_code == 200
    system_prompt = captured_payloads[0]["systemInstruction"]["parts"][0]["text"]
    fresh_excerpt = prepared[0]["excerpt"]
    assert fresh_excerpt in system_prompt
    assert "STALE_CONTENT_MUST_NOT_REACH_THE_MODEL" not in system_prompt
    assert response.json()["sources"] == [
        {
            "title": "Passport application",
            "url": "https://passport.gov.bd/",
            "excerpt": fresh_excerpt,
        }
    ]


def test_current_service_answer_without_citation_is_not_returned(monkeypatch, caplog):
    import logging

    from app.config import Settings

    caplog.set_level(logging.INFO, logger="app.api.routes")
    captured_payloads = []

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [{"text": "Unverified latest Bangladesh news"}]
                        }
                    }
                ]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 30.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, headers, json):
            captured_payloads.append(json)
            return FakeResponse()

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
        ),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "বাংলাদেশের সর্বশেষ পাসপোর্ট ফি কত?"},
    )

    assert response.status_code == 200
    assert "যাচাইযোগ্য সূত্র পাওয়া যায়নি" in response.json()["answer"]
    assert "Unverified latest Bangladesh news" not in response.json()["answer"]
    assert response.json()["sources"] == []
    assert captured_payloads[0]["tools"] == [{"google_search": {}}]
    assert "outcome=missing_trusted_citations" in caplog.text
    assert "ai_chat_request outcome=unverified_refusal" in caplog.text


def test_chat_logs_metrics_without_logging_prompt_or_answer(monkeypatch, caplog):
    import logging

    from app.config import Settings

    prompt_secret = "PROMPT_PRIVATE_SENTINEL"
    answer_secret = "ANSWER_PRIVATE_SENTINEL"

    async def answer_gemini(*_args):
        return answer_secret, []

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
            embedding_provider="none",
        ),
    )
    monkeypatch.setattr("app.api.routes._ask_gemini", answer_gemini)

    with caplog.at_level(logging.INFO, logger="app.api.routes"):
        response = TestClient(app).post(
            "/internal/v1/chat",
            headers={"Authorization": "Bearer core-service-token"},
            json={"message": f"পাসপোর্টের জন্য কী লাগবে? {prompt_secret}"},
        )

    assert response.status_code == 200
    assert response.json()["answer"] == answer_secret
    assert "ai_provider_attempt provider=Gemini outcome=success" in caplog.text
    assert "ai_chat_request outcome=answered" in caplog.text
    assert "duration_ms=" in caplog.text
    assert prompt_secret not in caplog.text
    assert answer_secret not in caplog.text


def test_current_political_question_is_redirected_without_search(monkeypatch):
    from app.config import Settings

    captured_payloads = []

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [{"text": "The old office holder is still in power."}]
                        },
                        "groundingMetadata": {
                            "groundingChunks": [
                                {"web": {"uri": "https://example.org/", "title": "wikipedia.org"}},
                                {"web": {"uri": "https://example.org/video", "title": "youtube.com"}},
                            ]
                        },
                    }
                ]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 30.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, headers, json):
            captured_payloads.append(json)
            return FakeResponse()

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
        ),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "প্রধান মন্ত্রীর বিশেষ সহকারী কে?"},
    )

    assert response.status_code == 200
    assert "সরকারি সেবা" in response.json()["answer"]
    assert response.json()["sources"] == []
    assert captured_payloads == []


def test_chat_uses_gemini_and_returns_hybrid_ranked_sources(monkeypatch):
    from app.config import Settings

    captured_requests = []

    class FakeResponse:
        def __init__(self, is_embedding):
            self.is_embedding = is_embedding

        def raise_for_status(self):
            return None

        def json(self):
            if self.is_embedding:
                return {"embeddings": [{"values": [1.0, 0.0]}, {"values": [1.0, 0.0]}, {"values": [0.0, 1.0]}]}
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [{"text": "সরকারি সূত্র দেখুন।"}]
                        },
                        "groundingMetadata": {
                            "groundingChunks": [
                                {
                                    "web": {
                                        "uri": "https://passport.gov.bd/",
                                        "title": "Bangladesh e-Passport",
                                    }
                                },
                                {
                                    "web": {
                                        "uri": "http://unsafe.example/",
                                        "title": "Unsafe link",
                                    }
                                },
                            ]
                        },
                    }
                ]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 30.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, headers, json):
            captured_requests.append({"url": url, "headers": headers, "payload": json})
            return FakeResponse(":batchEmbedContents" in url)

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
        ),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={
            "message": "apply link",
            "history": [
                {"role": "user", "content": "I want to apply for a passport"},
                {"role": "assistant", "content": "I can help with that."},
            ],
            "sources": [
                {
                    "title": "Official passport portal",
                    "url": "https://example.gov.bd/passport",
                    "excerpt": "Official passport application requirements.",
                },
                {
                    "title": "Unrelated service",
                    "url": "https://example.gov.bd/other",
                    "excerpt": "Information about another public service.",
                },
            ],
        },
    )

    assert response.status_code == 200
    assert response.json()["answer"] == "সরকারি সূত্র দেখুন।"
    assert [source["url"] for source in response.json()["sources"]] == [
        "https://example.gov.bd/passport",
        "https://passport.gov.bd/",
    ]
    embedding_request, search_request = captured_requests
    assert embedding_request["url"].endswith(
        "/models/gemini-embedding-001:batchEmbedContents"
    )
    assert embedding_request["headers"]["x-goog-api-key"] == "gemini-test-key"
    assert embedding_request["payload"]["requests"][0]["taskType"] == "RETRIEVAL_QUERY"
    assert search_request["url"].endswith(
        "/models/gemini-3.6-flash:generateContent"
    )
    assert search_request["headers"]["x-goog-api-key"] == "gemini-test-key"
    assert search_request["payload"]["tools"] == [{"google_search": {}}]
    assert search_request["payload"]["contents"] == [
        {"role": "user", "parts": [{"text": "I want to apply for a passport"}]},
        {"role": "model", "parts": [{"text": "I can help with that."}]},
        {"role": "user", "parts": [{"text": "apply link"}]},
    ]
    system_instruction = search_request["payload"]["systemInstruction"]["parts"][0]["text"]
    assert "You are not a general-purpose chatbot" in system_instruction
    assert "an independent assistant for Bangladesh government services" in system_instruction
    assert "not a government office or official portal" in system_instruction
    assert "Answer only questions that help a citizen find or use a Bangladesh government service" in system_instruction
    assert "Questions about general news, politics or political figures" in system_instruction
    assert "building websites" in system_instruction
    assert "Enforce this boundary for follow-ups and web searches too" in system_instruction
    assert "current Bangladesh office holders" not in system_instruction
    assert "trusted-domain check" in system_instruction
    assert "Khaleda Zia" not in system_instruction
    assert "Government recruitment and government scholarship application guidance" in system_instruction
    assert "clearly labeled general checklist" in system_instruction
    assert "latest official notice" in system_instruction
    assert "Resolve short follow-ups" in system_instruction
    assert "Format answers as clean Markdown" in system_instruction
    assert "never expose raw Markdown markers as visible text" in system_instruction
    assert "Official passport portal" in system_instruction
    assert response.json()["sources"] == [
        {
            "title": "Official passport portal",
            "url": "https://example.gov.bd/passport",
            "excerpt": "Official passport application requirements.",
        },
        {
            "title": "Bangladesh e-Passport",
            "url": "https://passport.gov.bd/",
            "excerpt": "Web search citation",
        },
    ]


def test_chat_falls_back_to_openai_when_gemini_quota_is_exhausted(monkeypatch):
    import httpx

    from app.config import Settings

    captured_requests = []

    class FakeResponse:
        def __init__(self, url):
            self.url = url

        def raise_for_status(self):
            request = httpx.Request("POST", self.url)
            if "generativelanguage.googleapis.com" in self.url:
                raise httpx.HTTPStatusError(
                    "quota exceeded",
                    request=request,
                    response=httpx.Response(429, request=request),
                )

        def json(self):
            return {
                "output": [
                    {
                        "type": "message",
                        "content": [
                            {
                                "type": "output_text",
                                "text": "সর্বশেষ বিজ্ঞপ্তি দেখুন।",
                                "annotations": [
                                    {
                                        "type": "url_citation",
                                        "url": "https://police.gov.bd/",
                                        "title": "Bangladesh Police",
                                    }
                                ],
                            }
                        ],
                    }
                ]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout in (30.0, 45.0)

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, headers, json):
            captured_requests.append({"url": url, "headers": headers, "payload": json})
            return FakeResponse(url)

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
            openai_api_key="openai-test-key",
            openai_model="gpt-6-astra",
        ),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={
            "message": "বাংলাদেশ পুলিশে কীভাবে আবেদন করব?",
            "history": [
                {"role": "user", "content": "পুলিশে নিয়োগের আবেদন লিংক চাই"},
                {"role": "assistant", "content": "নিয়োগ বিজ্ঞপ্তি দেখে আবেদন করুন।"},
            ],
        },
    )

    assert response.status_code == 200
    assert response.json()["answer"] == "সর্বশেষ বিজ্ঞপ্তি দেখুন।"
    assert response.json()["sources"] == [
        {
            "title": "Bangladesh Police",
            "url": "https://police.gov.bd/",
            "excerpt": "Web search citation",
        }
    ]
    assert len(captured_requests) == 2
    assert captured_requests[0]["url"].endswith(
        "/models/gemini-3.6-flash:generateContent"
    )
    assert captured_requests[1]["url"] == "https://api.openai.com/v1/responses"
    assert captured_requests[1]["headers"]["Authorization"] == "Bearer openai-test-key"
    assert captured_requests[1]["payload"]["model"] == "gpt-6-astra"
    assert captured_requests[1]["payload"]["tools"] == [{"type": "web_search"}]
    assert captured_requests[1]["payload"]["input"][-3:] == [
        {"role": "user", "content": "পুলিশে নিয়োগের আবেদন লিংক চাই"},
        {"role": "assistant", "content": "নিয়োগ বিজ্ঞপ্তি দেখে আবেদন করুন।"},
        {"role": "user", "content": "বাংলাদেশ পুলিশে কীভাবে আবেদন করব?"},
    ]


def test_openai_alone_can_serve_chat(monkeypatch):
    from app.config import Settings

    captured_payloads = []

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "output": [
                    {
                        "type": "message",
                        "content": [{"type": "output_text", "text": "হ্যালো!"}],
                    }
                ]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 45.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, headers, json):
            assert url == "https://api.openai.com/v1/responses"
            captured_payloads.append(json)
            return FakeResponse()

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            openai_api_key="openai-test-key",
        ),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "হাই"},
    )

    assert response.status_code == 200
    assert response.json()["answer"] == "হ্যালো!"
    assert "tools" not in captured_payloads[0]


def test_chat_reports_provider_statuses_when_fallback_also_fails(monkeypatch, caplog):
    import logging

    from fastapi import HTTPException

    from app.config import Settings

    caplog.set_level(logging.INFO, logger="app.api.routes")

    async def fail_gemini(*_args):
        raise HTTPException(status_code=429, detail="provider detail")

    async def fail_openai(*_args):
        raise HTTPException(status_code=401, detail="provider detail")

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
            openai_api_key="openai-test-key",
        ),
    )
    monkeypatch.setattr("app.api.routes._ask_gemini", fail_gemini)
    monkeypatch.setattr("app.api.routes._ask_openai", fail_openai)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "হাই"},
    )

    assert response.status_code == 503
    assert "Gemini HTTP 429" in response.json()["detail"]
    assert "OpenAI HTTP 401" in response.json()["detail"]
    assert "provider detail" not in response.json()["detail"]
    assert "provider=Gemini outcome=quota_exhausted status_code=429" in caplog.text
    assert "ai_chat_request outcome=provider_failure" in caplog.text


def test_chat_uses_configured_generation_provider_order(monkeypatch):
    from app.config import Settings

    called_providers = []

    async def answer_openai(*_args):
        called_providers.append("openai")
        return "OpenAI answer", []

    async def answer_gemini(*_args):
        called_providers.append("gemini")
        return "Gemini answer", []

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
            openai_api_key="openai-test-key",
            generation_provider_order="openai,gemini",
            embedding_provider="none",
        ),
    )
    monkeypatch.setattr("app.api.routes._ask_openai", answer_openai)
    monkeypatch.setattr("app.api.routes._ask_gemini", answer_gemini)

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "হাই"},
    )

    assert response.status_code == 200
    assert response.json()["answer"] == "OpenAI answer"
    assert called_providers == ["openai"]


def test_current_information_request_fails_when_search_is_disabled(monkeypatch):
    from app.config import Settings

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(
            _env_file=None,
            service_token="core-service-token",
            gemini_api_key="gemini-test-key",
            web_search_provider_order="",
        ),
    )

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "বাংলাদেশে সর্বশেষ পাসপোর্ট ফি কত?"},
    )

    assert response.status_code == 503
    assert response.json()["detail"] == "No configured AI provider supports web search."
