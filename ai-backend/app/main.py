from fastapi import FastAPI, HTTPException

from app.api.routes import router
from app.config import get_settings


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
    async def readiness() -> dict[str, bool]:
        settings = get_settings()
        if not settings.service_token:
            raise HTTPException(status_code=503, detail="AI service authentication is not configured.")
        return {"ready": True, "provider_configured": settings.provider_configured}

    return application


app = create_app()
