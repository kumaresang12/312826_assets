"""Main API router - includes all subrouters."""
from fastapi import APIRouter

from src.routers.auth import router as auth_router
from src.routers.requests import router as requests_router
from src.routers.comments import router as comments_router
from src.routers.users import router as users_router
from src.routers.categories import router as categories_router
from src.routers.sla_rules import router as sla_router
from src.routers.reports import router as reports_router
from src.routers.settings import router as settings_router

# Import seed to initialize data
from src.store import seed  # noqa: F401

router = APIRouter()


@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Include all routers
router.include_router(auth_router, prefix="/api")
router.include_router(requests_router, prefix="/api")
router.include_router(comments_router, prefix="/api")
router.include_router(users_router, prefix="/api")
router.include_router(categories_router, prefix="/api")
router.include_router(sla_router, prefix="/api")
router.include_router(reports_router, prefix="/api")
router.include_router(settings_router, prefix="/api")
