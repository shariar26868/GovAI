from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from app.api.routes import router
from app.config import get_settings


class ReadinessResponse(BaseModel):
    ready: bool
    provider_configured: bool
    generation_providers: list[str]
    embedding_provider: str | None
    web_search_providers: list[str]


def create_app() -> FastAPI:
    application = FastAPI(
        title="GovAI AI API",
        description="Private AI provider adapter for public-source answers.",
        version="0.1.0",
    )
    application.include_router(router)

    @application.get("/health/live", tags=["health"])
    async def liveness() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/health/ready", tags=["health"])
    async def readiness() -> ReadinessResponse:
        settings = get_settings()
        if not settings.service_token:
            raise HTTPException(status_code=503, detail="AI service authentication is not configured.")
        return ReadinessResponse(
            ready=True,
            provider_configured=settings.provider_configured,
            generation_providers=list(settings.configured_generation_providers),
            embedding_provider=settings.configured_embedding_provider,
            web_search_providers=list(settings.configured_web_search_providers),
        )

    return application


app = create_app()
