from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from .student import StudentResponse
from .class_ import ClassResponse
from .section import SectionResponse


class StudentAttendanceReport(BaseModel):
    student: StudentResponse
    date_range: Dict[str, str]
    total_working_days: int
    present_days: int
    absent_days: int
    late_days: int
    half_days: int
    leave_days: int
    attendance_percentage: float
    subject_wise: List[Dict[str, Any]]
    daily_records: List[Dict[str, Any]]


class ClassAttendanceReport(BaseModel):
    class_info: ClassResponse
    section_info: Optional[SectionResponse] = None
    date_range: Dict[str, str]
    total_students: int
    average_attendance: float
    student_rankings: List[Dict[str, Any]]


class SchoolReport(BaseModel):
    date_range: Dict[str, str]
    total_students: int
    total_working_days: int
    overall_attendance_percentage: float
    class_wise_summary: List[Dict[str, Any]]
    monthly_trend: List[Dict[str, Any]]


class ConsecutiveAbsenceReport(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section_name: str
    consecutive_days: int
    start_date: str
    end_date: str


class LowAttendanceReport(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section_name: str
    attendance_percentage: float
    present_days: int
    total_days: int
