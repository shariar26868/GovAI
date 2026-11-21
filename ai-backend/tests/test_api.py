import pytest
from fastapi.testclient import TestClient

from app.main import app


def test_ai_health_is_live_without_a_provider():
    response = TestClient(app).get("/health/live")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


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
        ("বাংলাদেশের রাজনীতি ও শেখ মুজিব সম্পর্কে বলো", False),
        ("Khaleda Zia, Ziaur Rahman, Sheikh Mujib সম্পর্কে বলো", False),
        ("Explain Python decorators", False),
        ("বাংলাদেশের সর্বশেষ খবর কী?", False),
        ("বাংলাদেশের সর্বশেষ পাসপোর্ট আপডেট কী?", False),
    ],
)
def test_chat_scope_classifier(message, out_of_scope):
    from app.api.routes import _is_out_of_scope

    assert _is_out_of_scope(message) is out_of_scope


def test_chat_returns_scope_refusal_without_provider(monkeypatch):
    from app.config import Settings

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(_env_file=None, service_token="core-service-token"),
    )

    response = TestClient(app).post(
        "/internal/v1/chat",
        headers={"Authorization": "Bearer core-service-token"},
        json={"message": "USA politics niye bolo"},
    )

    assert response.status_code == 200
    assert "বাংলাদেশের বাইরের রাজনীতি" in response.json()["answer"]
    assert response.json()["sources"] == []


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
    assert "capable Bengali-first general-purpose assistant" in system_instruction
    assert "Answer ordinary non-political questions" in system_instruction
    assert "Current news and updates must be limited to Bangladesh" in system_instruction
    assert (
        "Do not provide political discussion, news, analysis, or historical explanations "
        "about countries other than Bangladesh"
    ) in system_instruction
    assert (
        "Apply this boundary to follow-up questions and requests to search the web"
        in system_instruction
    )
    assert "Search only for Bangladesh-related information" in system_instruction
    assert (
        "For the latest Bangladesh news or other current updates, use live web search"
        in system_instruction
    )
    assert "Include publication dates when available" in system_instruction
    assert "even-handed, evidence-led approach" in system_instruction
    assert "Khaleda Zia, Ziaur Rahman, and Sheikh Mujibur Rahman" in system_instruction
    assert "Do not present labels such as 'enemy of the country' or 'traitor'" in system_instruction
    assert "questions about GovAI's purpose" in system_instruction
    assert "Do not claim that a service or direct-application flow is currently available" in system_instruction
    assert "any Bangladeshi government or private service, public-sector recruitment" in system_instruction
    assert "clearly labeled general roadmap" in system_instruction
    assert "latest official notice" in system_instruction
    assert "Resolve short follow-ups" in system_instruction
    assert "Format answers as clean Markdown" in system_instruction
    assert "never expose raw formatting markers as visible text" in system_instruction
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


def test_chat_reports_provider_statuses_when_fallback_also_fails(monkeypatch):
    from fastapi import HTTPException

    from app.config import Settings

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
