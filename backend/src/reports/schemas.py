"""Reports schemas for request/response models."""

from pydantic import BaseModel
from typing import List, Optional
from datetime import date
from enum import Enum


class ReportFormat(str, Enum):
    PDF = "pdf"
    EXCEL = "excel"
    CSV = "csv"


class DailyClassBreakdown(BaseModel):
    class_id: str
    class_name: str
    section_id: str
    section_name: str
    total_students: int
    present: int
    absent: int
    late: int
    leave: int
    attendance_percentage: float


class DailyReportResponse(BaseModel):
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    leave: int
    attendance_percentage: float
    class_breakdown: List[DailyClassBreakdown]


class WeeklyReportResponse(BaseModel):
    week_start: date
    week_end: date
    daily_breakdown: List[DailyReportResponse]
    weekly_average: float


class StudentWiseAttendance(BaseModel):
    student_id: str
    student_name: str
    roll_number: str
    present_days: int
    absent_days: int
    late_days: int
    leave_days: int
    attendance_percentage: float


class MonthlyReportResponse(BaseModel):
    month: str
    year: int
    total_working_days: int
    daily_breakdown: List[DailyReportResponse]
    monthly_average: float
    student_wise: List[StudentWiseAttendance]


class ConsecutiveAbsenceStudent(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section_name: str
    consecutive_days: int
    dates: List[str]


class ConsecutiveAbsenceReport(BaseModel):
    threshold: int
    students: List[ConsecutiveAbsenceStudent]


class TeacherComplianceReport(BaseModel):
    teacher_id: str
    teacher_name: str
    assigned_classes: int
    total_submissions_required: int
    on_time_submissions: int
    late_submissions: int
    missing_submissions: int
    compliance_percentage: float
