from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, PaginatedStudents,
    DepartmentCreate, DepartmentUpdate, DepartmentResponse, PaginatedDepartments,
    CourseCreate, CourseUpdate, CourseResponse, PaginatedCourses,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse, PaginatedEnrollments,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, PaginatedAttendance,
    BulkAttendanceCreate, BulkAttendanceResponse,
    DashboardStats, AttendanceTrendsResponse, AtRiskStudentsResponse
)
from src.services import core

router = APIRouter()


# Department Routes
@router.get("/departments", response_model=PaginatedDepartments)
def list_departments(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_departments(store, search=search, page=page, page_size=page_size)


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(
    body: DepartmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_department(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/departments/{department_id}", response_model=DepartmentResponse)
def get_department(
    department_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_department(store, department_id)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{department_id}", response_model=DepartmentResponse)
def update_department(
    department_id: str,
    body: DepartmentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_department(store, department_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/departments/{department_id}", status_code=204)
def delete_department(
    department_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_department(store, department_id)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Student Routes
@router.get("/students", response_model=PaginatedStudents)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    academic_standing: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, status=status, department_id=department_id,
        academic_standing=academic_standing, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_student(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Course Routes
@router.get("/courses", response_model=PaginatedCourses)
def list_courses(
    search: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    semester: Optional[str] = Query(default=None),
    year: Optional[int] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="course_code"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(
        store, search=search, department_id=department_id, semester=semester,
        year=year, status=status, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_course(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_course(store, course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: str,
    body: CourseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_course(store, course_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_course(store, course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return None


# Enrollment Routes
@router.get("/courses/{course_id}/enrollments", response_model=PaginatedEnrollments)
def list_course_enrollments(
    course_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.list_course_enrollments(store, course_id, page=page, page_size=page_size)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/courses/{course_id}/enrollments", response_model=EnrollmentResponse, status_code=201)
def enroll_student(
    course_id: str,
    body: EnrollmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.enroll_student(store, course_id, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        if "already enrolled" in result["error"].lower() or "capacity" in result["error"].lower():
            raise HTTPException(status_code=400, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(
    enrollment_id: str,
    body: EnrollmentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_enrollment(store, enrollment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(
    enrollment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_enrollment(store, enrollment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Attendance Routes
@router.get("/attendance", response_model=PaginatedAttendance)
def list_attendance_records(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_attendance_records(
        store, student_id=student_id, course_id=course_id, status=status,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(
    body: AttendanceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_attendance_record(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        if "not enrolled" in result["error"].lower():
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_create_attendance(
    body: BulkAttendanceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.bulk_create_attendance(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance_record(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_attendance_record(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance_record(
    attendance_id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_attendance_record(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance_record(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_attendance_record(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrendsResponse)
def get_attendance_trends(
    period: str = Query(default="month"),
    course_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_trends(store, period=period, course_id=course_id, department_id=department_id)


@router.get("/dashboard/at-risk-students", response_model=AtRiskStudentsResponse)
def get_at_risk_students(
    course_id: Optional[str] = Query(default=None),
    threshold: float = Query(default=75, ge=0, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_at_risk_students(store, course_id=course_id, threshold=threshold)