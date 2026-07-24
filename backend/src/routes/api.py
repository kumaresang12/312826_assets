"""Main API router that aggregates all module routers."""

from fastapi import APIRouter

from src.auth.router import router as auth_router
from src.students.router import router as students_router
from src.teachers.router import router as teachers_router
from src.parents.router import router as parents_router
from src.classes.router import router as classes_router
from src.subjects.router import router as subjects_router
from src.timetable.router import router as timetable_router
from src.calendar.router import router as calendar_router
from src.attendance.router import router as attendance_router
from src.leave.router import router as leave_router
from src.reports.router import router as reports_router
from src.notifications.router import router as notifications_router
from src.announcements.router import router as announcements_router
from src.settings.router import router as settings_router
from src.dashboard.router import router as dashboard_router
from src.search.router import router as search_router
from src.users.router import router as users_router

router = APIRouter()

# Include all module routers
router.include_router(auth_router)
router.include_router(students_router)
router.include_router(teachers_router)
router.include_router(parents_router)
router.include_router(classes_router)
router.include_router(subjects_router)
router.include_router(timetable_router)
router.include_router(calendar_router)
router.include_router(attendance_router)
router.include_router(leave_router)
router.include_router(reports_router)
router.include_router(notifications_router)
router.include_router(announcements_router)
router.include_router(settings_router)
router.include_router(dashboard_router)
router.include_router(search_router)
router.include_router(users_router)


@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "student-records-management"}
