import asyncio
import json
from datetime import date, timedelta

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from app.database import get_database, get_optional_database
from app.api.routes import find_official_sources
from app.config import Settings
from app.main import app


def test_core_settings_reads_shared_ai_service_token(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "shared-local-token")

    settings = Settings(_env_file=None)

    assert settings.ai_service_token == "shared-local-token"


class FakeCursor:
    def __init__(self, source_url="https://example.gov.bd"):
        self.source_url = source_url

    def sort(self, *_args):
        return self

    def skip(self, *_args):
        return self

    def limit(self, *_args):
        return self

    async def to_list(self, length):
        return [
            {
                "_id": "service-1",
                "name": "পাসপোর্ট সেবা",
                "summary": "পাসপোর্ট-সংক্রান্ত তথ্য ও নির্দেশনা।",
                "category": "ভ্রমণ",
                "source_name": "সরকারি উৎস",
                "source_url": self.source_url,
            }
        ][:length]


class FakeCollection:
    def __init__(self, source_url):
        self.source_url = source_url

    def find(self, *_args):
        return FakeCursor(self.source_url)

    async def count_documents(self, _filters):
        return 1


class FakeDatabase:
    def __init__(self, source_url="https://example.gov.bd"):
        self.source_url = source_url

    def __getitem__(self, _name):
        return FakeCollection(self.source_url)


class FakeRegistrationCollection:
    def __init__(self):
        self.document = None

    async def insert_one(self, document):
        self.document = document


class FakeRegistrationDatabase:
    def __init__(self):
        self.collection = FakeRegistrationCollection()

    def __getitem__(self, _name):
        return self.collection


def registration_payload(**overrides):
    return {
        "full_name_english": "Test User",
        "full_name_bangla": "পরীক্ষা ব্যবহারকারী",
        "date_of_birth": "1990-01-01",
        "gender": "female",
        "division": "ঢাকা",
        "district": "ঢাকা",
        "area": "ধানমন্ডি",
        "mobile": "01712345678",
        "email": "test@example.com",
        "privacy_consent": True,
        **overrides,
    }


def test_service_catalog_returns_published_service():
    app.dependency_overrides[get_optional_database] = lambda: FakeDatabase()
    try:
        response = TestClient(app).get("/api/v1/services?q=passport")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json()["total"] == 2
    assert {item["id"] for item in response.json()["items"]} == {
        "service-1",
        "passport",
    }


@pytest.mark.parametrize("query", ["passport", "পাসপোর্ট", "e-passport"])
def test_service_catalog_finds_passport_without_mongodb(query):
    app.dependency_overrides[get_optional_database] = lambda: None
    try:
        response = TestClient(app).get(
            "/api/v1/services",
            params={"q": query},
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["id"] == "passport"


def test_unknown_service_search_suggests_official_directories_without_mongodb():
    app.dependency_overrides[get_optional_database] = lambda: None
    try:
        response = TestClient(app).get(
            "/api/v1/services",
            params={"q": "কৃষি ভর্তুকি"},
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert {item["id"] for item in response.json()["items"]} == {
        "mygov",
        "national-portal",
    }


def test_service_catalog_rejects_excessive_page_size():
    app.dependency_overrides[get_optional_database] = lambda: FakeDatabase()
    try:
        response = TestClient(app).get("/api/v1/services?limit=1000")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 422


def test_ai_context_accepts_only_https_source_links():
    sources = asyncio.run(
        find_official_sources(FakeDatabase("http://example.gov.bd"), "পাসপোর্টের তথ্য")
    )

    assert sources == []


def test_chat_preserves_safe_ai_provider_diagnostics(monkeypatch):
    import httpx

    class FakeResponse:
        status_code = 503

        def json(self):
            return {"detail": "সব provider ব্যর্থ (Gemini HTTP 429, OpenAI HTTP 401)।"}

        def raise_for_status(self):
            request = httpx.Request("POST", "http://localhost:8001/internal/v1/chat")
            raise httpx.HTTPStatusError(
                "AI unavailable",
                request=request,
                response=httpx.Response(
                    self.status_code,
                    request=request,
                    json=self.json(),
                ),
            )

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 65.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, *_args, **_kwargs):
            return FakeResponse()

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(ai_service_token="core-service-token"),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)
    app.dependency_overrides[get_optional_database] = lambda: FakeDatabase()
    try:
        response = TestClient(app).post(
            "/api/v1/chat",
            json={"message": "হাই"},
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert "Gemini HTTP 429" in response.json()["detail"]
    assert "OpenAI HTTP 401" in response.json()["detail"]


def test_chat_continues_without_mongodb(monkeypatch):
    import httpx

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 65.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, _url, **kwargs):
            assert kwargs["json"]["sources"] == []
            assert kwargs["json"]["history"] == [
                {"role": "user", "content": "আমি পাসপোর্ট করতে চাই"},
                {"role": "assistant", "content": "কীভাবে সাহায্য করতে পারি?"},
            ]
            return httpx.Response(
                200,
                json={"answer": "সাধারণ নির্দেশনা।", "sources": [], "disclaimer": "যাচাই করুন।"},
                request=httpx.Request("POST", _url),
            )

    monkeypatch.setattr(
        "app.api.routes.get_settings",
        lambda: Settings(ai_service_token="core-service-token"),
    )
    monkeypatch.setattr("app.api.routes.httpx.AsyncClient", FakeAsyncClient)
    app.dependency_overrides[get_optional_database] = lambda: None
    try:
        response = TestClient(app).post(
            "/api/v1/chat",
            json={
                "message": "আবেদনের লিংক দাও",
                "history": [
                    {"role": "user", "content": "আমি পাসপোর্ট করতে চাই"},
                    {"role": "assistant", "content": "কীভাবে সাহায্য করতে পারি?"},
                ],
            },
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json()["answer"] == "সাধারণ নির্দেশনা।"


def test_registration_encrypts_personal_data_and_returns_only_reference(monkeypatch):
    key = Fernet.generate_key()
    monkeypatch.setattr(
        "app.registrations.get_settings",
        lambda: Settings(
            registration_enabled=True,
            registration_encryption_key=key.decode(),
        ),
    )
    database = FakeRegistrationDatabase()
    app.dependency_overrides[get_database] = lambda: database
    try:
        response = TestClient(app).post(
            "/api/v1/registrations", json=registration_payload()
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 202
    result = response.json()
    assert result["status"] == "pending_phone_verification"
    assert "active account was created" in result["message"]
    assert "Test User" not in response.text

    stored = database.collection.document
    assert stored["phone_lookup"] != "01712345678"
    assert "01712345678" not in json.dumps(stored, default=str)
    encrypted = stored["personal_data_encrypted"].encode("ascii")
    decrypted = json.loads(Fernet(key).decrypt(encrypted))
    assert decrypted["full_name_english"] == "Test User"
    assert decrypted["mobile"] == "+8801712345678"
    assert decrypted["email"] == "test@example.com"
    assert stored["expires_at"] > stored["created_at"]


@pytest.mark.parametrize(
    "overrides",
    [
        {"privacy_consent": False},
        {"mobile": "01112345678"},
        {"date_of_birth": (date.today() + timedelta(days=1)).isoformat()},
    ],
)
def test_registration_rejects_invalid_consent_phone_and_birth_date(overrides):
    database = FakeRegistrationDatabase()
    app.dependency_overrides[get_database] = lambda: database
    try:
        response = TestClient(app).post(
            "/api/v1/registrations",
            json=registration_payload(**overrides),
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 422
    assert database.collection.document is None


def test_registration_rejects_unicode_phone_digits():
    database = FakeRegistrationDatabase()
    app.dependency_overrides[get_database] = lambda: database
    try:
        response = TestClient(app).post(
            "/api/v1/registrations",
            json=registration_payload(mobile="٠١٧١٢٣٤٥٦٧٨"),
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 422
    assert database.collection.document is None


def test_registration_fails_closed_when_encryption_key_is_missing(monkeypatch):
    monkeypatch.setattr(
        "app.registrations.get_settings",
        lambda: Settings(registration_enabled=True),
    )
    database = FakeRegistrationDatabase()
    app.dependency_overrides[get_database] = lambda: database
    try:
        response = TestClient(app).post(
            "/api/v1/registrations", json=registration_payload()
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert database.collection.document is None


def test_registration_is_disabled_until_an_application_flow_is_enabled(monkeypatch):
    monkeypatch.setattr("app.registrations.get_settings", lambda: Settings())
    database = FakeRegistrationDatabase()
    app.dependency_overrides[get_database] = lambda: database
    try:
        response = TestClient(app).post(
            "/api/v1/registrations", json=registration_payload()
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert "supported application flow" in response.json()["detail"]
    assert database.collection.document is None
