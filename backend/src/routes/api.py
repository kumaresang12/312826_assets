"""Main API router that includes all sub-routers."""

from fastapi import APIRouter

from src.routes.auth import router as auth_router
from src.routes.users import router as users_router
from src.routes.students import router as students_router
from src.routes.teachers import router as teachers_router
from src.routes.classes import router as classes_router
from src.routes.subjects import router as subjects_router
from src.routes.attendance import router as attendance_router
from src.routes.timetables import router as timetables_router
from src.routes.holidays import router as holidays_router
from src.routes.leaves import router as leaves_router
from src.routes.notifications import router as notifications_router
from src.routes.reports import router as reports_router
from src.routes.settings import router as settings_router

router = APIRouter()


@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "student-attendance-system"}


# Include all sub-routers under /api prefix
router.include_router(auth_router, prefix="/api/auth", tags=["auth"])
router.include_router(users_router, prefix="/api/users", tags=["users"])
router.include_router(students_router, prefix="/api/students", tags=["students"])
router.include_router(teachers_router, prefix="/api/teachers", tags=["teachers"])
router.include_router(classes_router, prefix="/api/classes", tags=["classes"])
router.include_router(subjects_router, prefix="/api/subjects", tags=["subjects"])
router.include_router(attendance_router, prefix="/api/attendance", tags=["attendance"])
router.include_router(timetables_router, prefix="/api/timetables", tags=["timetables"])
router.include_router(holidays_router, prefix="/api/holidays", tags=["holidays"])
router.include_router(leaves_router, prefix="/api/leaves", tags=["leaves"])
router.include_router(notifications_router, prefix="/api/notifications", tags=["notifications"])
router.include_router(reports_router, prefix="/api/reports", tags=["reports"])
router.include_router(settings_router, prefix="/api/settings", tags=["settings"])
