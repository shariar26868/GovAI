import re
import logging
from typing import Annotated, Any
from urllib.parse import urlsplit

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from pymongo.errors import PyMongoError

from app.config import get_settings
from app.database import get_optional_database
from app.service_catalog import SERVICE_CATALOG

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1")


class ServiceItem(BaseModel):
    id: str
    name: str
    summary: str
    category: str
    icon: str | None = None
    source_name: str | None = None
    source_url: str | None = None


class ServicePage(BaseModel):
    items: list[ServiceItem]
    total: int
    limit: int
    offset: int


class ChatTurn(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=12)


async def find_official_sources(database: Any, message: str) -> list[dict[str, str]]:
    tokens = list(dict.fromkeys(token for token in re.findall(r"\w+", message) if len(token) > 1))[:5]
    if not tokens:
        return []

    text_filters = [
        {field: {"$regex": re.escape(token), "$options": "i"}}
        for token in tokens
        for field in ("name", "summary", "category")
    ]
    documents = await (
        database["services"]
        .find(
            {
                "is_published": True,
                "source_url": {"$type": "string"},
                "$or": text_filters,
            },
            {"name": 1, "summary": 1, "category": 1, "source_name": 1, "source_url": 1},
        )
        .sort("name", 1)
        .limit(40)
        .to_list(length=40)
    )

    sources = []
    for document in documents:
        title = document.get("source_name") or document.get("name")
        url = document.get("source_url", "")
        name = document.get("name", "").strip()
        category = document.get("category", "").strip()
        summary = document.get("summary", "").strip()
        excerpt = f"Service: {name}\nCategory: {category}\nSummary: {summary}".strip()
        parsed_url = urlsplit(url)
        if (
            title
            and excerpt
            and parsed_url.scheme == "https"
            and parsed_url.netloc
            and parsed_url.username is None
            and parsed_url.password is None
        ):
            sources.append({"title": title, "url": url, "excerpt": excerpt[:2000]})
    return sources


@router.get("/services", response_model=ServicePage)
async def list_services(
    database: Annotated[Any | None, Depends(get_optional_database)],
    q: Annotated[str, Query(max_length=100)] = "",
    category: Annotated[str, Query(max_length=80)] = "",
    limit: Annotated[int, Query(ge=1, le=50)] = 12,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> ServicePage:
    query = q.strip().casefold()
    query_tokens = re.findall(r"\w+", query)
    catalog: dict[str, ServiceItem] = {}

    for service in SERVICE_CATALOG:
        searchable = " ".join(
            [
                service["name"],
                service["summary"],
                service["category"],
                *service["keywords"],
            ]
        ).casefold()
        if category and service["category"] != category:
            continue
        if query and query not in searchable and not all(token in searchable for token in query_tokens):
            continue
        catalog[service["name"].casefold()] = ServiceItem(
            id=service["id"],
            name=service["name"],
            summary=service["summary"],
            category=service["category"],
            source_name=service["source_name"],
            source_url=service["source_url"],
        )

    if database is not None:
        filters: dict[str, Any] = {"is_published": True}
        if category:
            filters["category"] = category
        if query_tokens:
            filters["$or"] = [
                {field: {"$regex": re.escape(token), "$options": "i"}}
                for token in query_tokens[:5]
                for field in ("name", "summary", "category")
            ]
        try:
            documents = await (
                database["services"]
                .find(
                    filters,
                    {
                        "_id": 1,
                        "name": 1,
                        "summary": 1,
                        "category": 1,
                        "icon": 1,
                        "source_name": 1,
                        "source_url": 1,
                    },
                )
                .sort("name", 1)
                .limit(500)
                .to_list(length=500)
            )
        except PyMongoError as exc:
            logger.warning(
                "MongoDB service lookup failed; returning built-in catalogue results (%s)",
                exc.__class__.__name__,
            )
        else:
            for document in documents:
                service = ServiceItem(
                    id=str(document["_id"]),
                    name=document["name"],
                    summary=document["summary"],
                    category=document["category"],
                    icon=document.get("icon"),
                    source_name=document.get("source_name"),
                    source_url=document.get("source_url"),
                )
                catalog[service.name.casefold()] = service

    if query and not catalog and not category:
        for service in SERVICE_CATALOG:
            if service["id"] in {"mygov", "national-portal"}:
                item = ServiceItem(
                    id=service["id"],
                    name=service["name"],
                    summary=f"“{q.strip()}” সেবাটি সরকারি সেবা-ডিরেক্টরিতে খুঁজে দেখুন।",
                    category=service["category"],
                    source_name=service["source_name"],
                    source_url=service["source_url"],
                )
                catalog[item.name.casefold()] = item

    items = sorted(catalog.values(), key=lambda service: service.name.casefold())
    if not query and not category:
        items = items[:12]
    total = len(items)
    return ServicePage(
        items=items[offset : offset + limit],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post("/chat")
async def chat(
    payload: ChatRequest,
    database: Annotated[Any | None, Depends(get_optional_database)],
) -> dict[str, Any]:
    settings = get_settings()
    if not settings.ai_service_token:
        raise HTTPException(status_code=503, detail="AI service authentication is not configured.")

    sources = []
    if database is not None:
        try:
            source_query = "\n".join(
                [
                    turn.content
                    for turn in payload.history
                    if turn.role == "user"
                ][-3:]
                + [payload.message]
            )
            sources = await find_official_sources(database, source_query)
        except PyMongoError as exc:
            logger.warning(
                "MongoDB source lookup failed; continuing chat without catalogue sources (%s)",
                exc.__class__.__name__,
            )
    try:
        async with httpx.AsyncClient(timeout=65.0) as client:
            response = await client.post(
                f"{settings.ai_backend_url.rstrip('/')}/internal/v1/chat",
                headers={"Authorization": f"Bearer {settings.ai_service_token}"},
                json={
                    "message": payload.message,
                    "history": [turn.model_dump() for turn in payload.history],
                    "sources": sources,
                },
            )
            response.raise_for_status()
    except httpx.TimeoutException as exc:
        logger.warning("AI backend request timed out")
        raise HTTPException(status_code=504, detail="The AI service did not respond in time.") from exc
    except httpx.HTTPStatusError as exc:
        logger.warning("AI backend returned HTTP %s", exc.response.status_code)
        if exc.response.status_code in (429, 503):
            try:
                body = exc.response.json()
                detail = body.get("detail")
            except (ValueError, httpx.DecodingError):
                detail = None
            if not isinstance(detail, str):
                detail = "AI সেবা সাময়িকভাবে অনুপলব্ধ। কিছুক্ষণ পরে আবার চেষ্টা করুন।"
            raise HTTPException(status_code=exc.response.status_code, detail=detail) from exc
        raise HTTPException(status_code=502, detail="The AI service could not process this request.") from exc
    except httpx.RequestError as exc:
        logger.warning("AI backend is unreachable: %s", exc.__class__.__name__)
        raise HTTPException(status_code=503, detail="The AI service is temporarily unavailable.") from exc

    return response.json()
