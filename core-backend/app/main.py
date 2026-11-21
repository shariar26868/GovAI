import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pymongo import ASCENDING, AsyncMongoClient
from pymongo.errors import PyMongoError

from app.api.routes import router
from app.config import get_settings
from app.registrations import router as registrations_router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    client = AsyncMongoClient(settings.mongo_uri, serverSelectionTimeoutMS=5000)
    try:
        await client.admin.command("ping")
        database = client[settings.mongo_database]
        await database["services"].create_index([("is_published", ASCENDING), ("category", ASCENDING)])
        await database["services"].create_index([("name", ASCENDING)])
        await database["pending_registrations"].create_index(
            "expires_at", expireAfterSeconds=0, name="pending_registration_ttl"
        )
        await database["pending_registrations"].create_index(
            [("status", ASCENDING), ("created_at", ASCENDING)],
            name="pending_registration_status",
        )
        app.state.mongo_client = client
        app.state.database = database
    except PyMongoError as exc:
        app.state.mongo_client = None
        app.state.database = None
        logger.warning(
            "MongoDB unavailable at startup; service catalogue and registration storage are disabled (%s)",
            exc.__class__.__name__,
        )
    try:
        yield
    finally:
        await client.close()


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title="GovAI Core API",
        description="Public service catalogue and platform API.",
        version="0.1.0",
        lifespan=lifespan,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    application.include_router(router)
    application.include_router(registrations_router)

    @application.get("/health/live", tags=["health"])
    async def liveness() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/health/ready", tags=["health"])
    async def readiness() -> dict[str, str]:
        client = getattr(application.state, "mongo_client", None)
        if client is None:
            raise HTTPException(status_code=503, detail="The database is not available.")
        try:
            await client.admin.command("ping")
        except PyMongoError as exc:
            raise HTTPException(status_code=503, detail="The database is not available.") from exc
        return {"status": "ready"}

    return application


app = create_app()
