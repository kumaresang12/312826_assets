"""Main API router aggregating all route modules."""

from fastapi import APIRouter

from src.routes.auth import router as auth_router
from src.routes.users import router as users_router
from src.routes.students import router as students_router
from src.routes.teachers import router as teachers_router
from src.routes.parents import router as parents_router
from src.routes.classes import router as classes_router
from src.routes.subjects import router as subjects_router
from src.routes.attendance import router as attendance_router
from src.routes.leave import router as leave_router
from src.routes.holidays import router as holidays_router
from src.routes.timetable import router as timetable_router
from src.routes.dashboard import router as dashboard_router
from src.routes.reports import router as reports_router

router = APIRouter()


@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "student-attendance-system"}


# Include all route modules
router.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])
router.include_router(users_router, prefix="/api/users", tags=["Users"])
router.include_router(students_router, prefix="/api/students", tags=["Students"])
router.include_router(teachers_router, prefix="/api/teachers", tags=["Teachers"])
router.include_router(parents_router, prefix="/api/parents", tags=["Parents"])
router.include_router(classes_router, prefix="/api/classes", tags=["Classes"])
router.include_router(subjects_router, prefix="/api/subjects", tags=["Subjects"])
router.include_router(attendance_router, prefix="/api/attendance", tags=["Attendance"])
router.include_router(leave_router, prefix="/api/leave", tags=["Leave"])
router.include_router(holidays_router, prefix="/api/holidays", tags=["Holidays"])
router.include_router(timetable_router, prefix="/api/timetable", tags=["Timetable"])
router.include_router(dashboard_router, prefix="/api/dashboard", tags=["Dashboard"])
router.include_router(reports_router, prefix="/api/reports", tags=["Reports"])
