from pydantic import BaseModel
from typing import Optional, List, Dict, Any


class AdminDashboardResponse(BaseModel):
    total_students: int
    total_teachers: int
    total_classes: int
    today_attendance_percentage: float
    present_today: int
    absent_today: int
    late_today: int
    pending_leave_requests: int
    recent_activities: List[Dict[str, Any]]


class TeacherDashboardResponse(BaseModel):
    assigned_classes: int
    today_periods: int
    attendance_pending: int
    attendance_completed: int
    submission_percentage: float
    recent_activities: List[Dict[str, Any]]


class StudentDashboardResponse(BaseModel):
    attendance_percentage: float
    today_status: Optional[str] = None
    present_days: int
    absent_days: int
    late_days: int
    pending_leaves: int
    approved_leaves: int


class ParentDashboardResponse(BaseModel):
    children: List[Dict[str, Any]]
