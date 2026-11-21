from typing import Any

from fastapi import HTTPException, Request


async def get_database(request: Request) -> Any:
    database = getattr(request.app.state, "database", None)
    if database is None:
        raise HTTPException(status_code=503, detail="The database is not available.")
    return database


async def get_optional_database(request: Request) -> Any | None:
    return getattr(request.app.state, "database", None)
