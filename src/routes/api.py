from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Header
from fastapi.responses import StreamingResponse
from typing import Any, Optional, List
from datetime import date
import io

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, RefreshTokenRequest,
    TeacherResponse, TeacherUpdateRequest,
    ClassCreateRequest, ClassUpdateRequest, ClassResponse, ClassListResponse,
    StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
    ImportResultResponse,
    AttendanceBulkRequest, AttendanceBulkMarkRequest, AttendanceBulkResponse,
    AttendanceUpdateRequest, AttendanceResponse, AttendanceListResponse,
    AttendanceSummaryResponse, DashboardStatsResponse
)
from src.services import core

router = APIRouter()


def get_current_teacher_id(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    teacher_id = core.validate_access_token(store, token)
    if not teacher_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return teacher_id


@router.post("/auth/login", response_model=LoginResponse)
def login_teacher(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login_teacher(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", status_code=204)
def logout_teacher(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    core.logout_teacher(store, token)
    return None


@router.post("/auth/refresh", response_model=LoginResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.refresh_token(store, body.refresh_token)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
    return result


@router.get("/teachers/me", response_model=TeacherResponse)
def get_current_teacher(
    teacher_id: str = Depends(get_current_teacher_id),
    store: dict[str, Any] = Depends(get_store)
):
    teacher = core.get_teacher(store, teacher_id)
    if not teacher:
        raise HTTPException(status_code=401, detail="Teacher not found")
    return teacher


@router.put("/teachers/me", response_model=TeacherResponse)
def update_current_teacher(
    body: TeacherUpdateRequest,
    teacher_id: str = Depends(get_current_teacher_id),
    store: dict[str, Any] = Depends(get_store)
):
    teacher = core.update_teacher(store, teacher_id, body)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher


@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    teacher_id: str = Depends(get_current_teacher_id),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_classes(store, teacher_id, search, status, sort_by, order, page, page_size)


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreateRequest,
    teacher_id: str = Depends(get_current_teacher_id),
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_class(store, teacher_id, body)


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: str,
    body: ClassUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.update_class(store, class_id, body)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_class(store, class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{class_id}/students", response_model=StudentListResponse)
def list_students(
    class_id: str,
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.list_students(store, class_id, search, sort_by, order)


@router.post("/classes/{class_id}/students", response_model=StudentResponse, status_code=201)
def create_student(
    class_id: str,
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.create_student(store, class_id, body)


@router.post("/classes/{class_id}/students/import", response_model=ImportResultResponse, status_code=201)
async def import_students_csv(
    class_id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    content = await file.read()
    return core.import_students_csv(store, class_id, content.decode("utf-8"))


@router.get("/classes/{class_id}/students/export")
def export_students_csv(
    class_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    csv_content = core.export_students_csv(store, class_id)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=students_{class_id}.csv"}
    )


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/classes/{class_id}/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    class_id: str,
    date_filter: Optional[date] = Query(default=None, alias="date"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.list_attendance(store, class_id, date_filter, start_date, end_date, student_id, status)


@router.post("/classes/{class_id}/attendance", response_model=AttendanceBulkResponse, status_code=201)
def mark_attendance(
    class_id: str,
    body: AttendanceBulkRequest,
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.mark_attendance(store, class_id, body)


@router.post("/classes/{class_id}/attendance/bulk", response_model=AttendanceBulkResponse, status_code=201)
def bulk_mark_attendance(
    class_id: str,
    body: AttendanceBulkMarkRequest,
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.bulk_mark_attendance(store, class_id, body)


@router.get("/classes/{class_id}/attendance/export")
def export_attendance_csv(
    class_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    csv_content = core.export_attendance_csv(store, class_id, start_date, end_date)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_{class_id}.csv"}
    )


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: str,
    body: AttendanceUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_attendance(store, attendance_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.get("/classes/{class_id}/reports/summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    class_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_attendance_summary(store, class_id, start_date, end_date)


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    teacher_id: str = Depends(get_current_teacher_id),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, teacher_id)