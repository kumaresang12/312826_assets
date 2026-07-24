"""Dashboard schemas for request/response models."""

from pydantic import BaseModel
from typing import List, Optional
from datetime import date


class AttendanceHeatmapItem(BaseModel):
    class_id: str
    class_name: str
    section_id: str
    section_name: str
    attendance_percentage: float
    color: str


class RecentRegistration(BaseModel):
    id: str
    name: str
    role: str
    email: str
    created_at: str


class LowAttendanceAlert(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section_name: str
    attendance_percentage: float


class AdminDashboardResponse(BaseModel):
    overall_attendance_percentage: float
    total_students: int
    total_teachers: int
    total_parents: int
    pending_leave_requests: int
    unsubmitted_attendance_count: int
    attendance_heatmap: List[AttendanceHeatmapItem]
    recent_registrations: List[RecentRegistration]
    low_attendance_alerts: List[LowAttendanceAlert]


class TeacherScheduleItem(BaseModel):
    period_number: int
    start_time: str
    end_time: str
    subject_name: str
    class_name: str
    section_name: str
    room: Optional[str]
    attendance_status: str


class PendingAttendance(BaseModel):
    class_id: str
    class_name: str
    section_id: str
    section_name: str
    date: str


class TeacherDashboardResponse(BaseModel):
    assigned_classes_count: int
    today_schedule: List[TeacherScheduleItem]
    pending_attendance: List[PendingAttendance]
    pending_leave_requests: int
    attendance_completion_today: float


class SubjectAttendance(BaseModel):
    subject_id: str
    subject_name: str
    attendance_percentage: float


class UpcomingHoliday(BaseModel):
    id: str
    name: str
    date: str


class RecentAttendance(BaseModel):
    date: str
    status: str


class StudentDashboardResponse(BaseModel):
    overall_attendance_percentage: float
    is_below_threshold: bool
    attendance_deficit: int
    today_status: Optional[str]
    subject_wise_attendance: List[SubjectAttendance]
    leave_balance: dict
    upcoming_holidays: List[UpcomingHoliday]
    recent_attendance: List[RecentAttendance]


class ChildSummary(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section_name: str
    attendance_percentage: float
    is_below_threshold: bool


class MonthlyTrend(BaseModel):
    month: str
    attendance_percentage: float


class Alert(BaseModel):
    type: str
    message: str
    student_id: Optional[str] = None


class ParentDashboardResponse(BaseModel):
    children: List[ChildSummary]
    selected_child: Optional[ChildSummary]
    monthly_trend: List[MonthlyTrend]
    recent_attendance: List[RecentAttendance]
    unread_notifications: int
    alerts: List[Alert]
