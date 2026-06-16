from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from datetime import date, datetime

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse,
    EnrollmentCreate, EnrollmentResponse, EnrollmentListResponse,
    AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecordResponse, 
    AttendanceRecordListResponse, AttendanceBatchCreate, AttendanceBatchResponse,
    AttendanceSummary, DashboardStats, ChronicAbsenceRecord, ChronicAbsenceListResponse,
    AttendanceTrendPoint, AttendanceTrendResponse,
    ReportCreate, ReportResponse, ReportListResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    grade_level: Optional[str] = Query(default=None),
    enrollment_status: Optional[str] = Query(default=None),
    has_accommodation: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store, search=search, grade_level=grade_level,
        enrollment_status=enrollment_status, has_accommodation=has_accommodation,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    if body.date_of_birth > date.today():
        raise HTTPException(status_code=400, detail="Date of birth cannot be in the future")
    return core.create_student(store, body)


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.date_of_birth and body.date_of_birth > date.today():
        raise HTTPException(status_code=400, detail="Date of birth cannot be in the future")
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)


@router.get("/students/{student_id}/attendance-summary", response_model=AttendanceSummary)
def get_student_attendance_summary(
    student_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_attendance_summary(store, student_id, start_date, end_date)


# Class Endpoints
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    search: Optional[str] = Query(default=None, max_length=100),
    teacher_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    subject: Optional[str] = Query(default=None, max_length=50),
    period: Optional[int] = Query(default=None, ge=1, le=10),
    sort_by: str = Query(default="period"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_classes(
        store, search=search, teacher_id=teacher_id, grade_level=grade_level,
        subject=subject, period=period, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(class_id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.update_class(store, class_id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class(store, class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return Response(status_code=204)


# Enrollment Endpoints
@router.get("/classes/{class_id}/enrollments", response_model=EnrollmentListResponse)
def list_class_enrollments(class_id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.list_class_enrollments(store, class_id)


@router.post("/classes/{class_id}/enrollments", response_model=EnrollmentResponse, status_code=201)
def enroll_student_in_class(class_id: str, body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    existing = core.check_enrollment_exists(store, class_id, body.student_id)
    if existing:
        raise HTTPException(status_code=422, detail="Student already enrolled in this class")
    
    if class_obj["current_enrollment"] >= class_obj["max_capacity"]:
        raise HTTPException(status_code=422, detail="Class has reached maximum capacity")
    
    return core.enroll_student(store, class_id, body.student_id)


@router.delete("/classes/{class_id}/enrollments/{enrollment_id}", status_code=204)
def remove_student_from_class(class_id: str, enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    success = core.remove_enrollment(store, class_id, enrollment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return Response(status_code=204)


# Attendance Record Endpoints
@router.get("/attendance-records", response_model=AttendanceRecordListResponse)
def list_attendance_records(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date_filter: Optional[date] = Query(default=None, alias="date"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(
        store, class_id=class_id, student_id=student_id, date_filter=date_filter,
        start_date=start_date, end_date=end_date, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/attendance-records", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(body: AttendanceRecordCreate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    class_obj = core.get_class(store, body.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    if not core.check_enrollment_exists(store, body.class_id, body.student_id):
        raise HTTPException(status_code=422, detail="Student is not enrolled in this class")
    
    if core.check_attendance_exists(store, body.student_id, body.class_id, body.date):
        raise HTTPException(status_code=422, detail="Attendance record already exists for this student/class/date")
    
    return core.create_attendance_record(store, body)


@router.post("/attendance-records/batch", response_model=AttendanceBatchResponse, status_code=201)
def create_attendance_records_batch(body: AttendanceBatchCreate, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, body.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    for record in body.records:
        student = core.get_student(store, record.student_id)
        if not student:
            raise HTTPException(status_code=404, detail=f"Student {record.student_id} not found")
        if not core.check_enrollment_exists(store, body.class_id, record.student_id):
            raise HTTPException(status_code=422, detail=f"Student {record.student_id} is not enrolled in this class")
        if core.check_attendance_exists(store, record.student_id, body.class_id, body.date):
            raise HTTPException(status_code=422, detail=f"Attendance record already exists for student {record.student_id}")
    
    return core.create_attendance_records_batch(store, body)


@router.get("/attendance-records/{record_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/attendance-records/{record_id}", response_model=AttendanceRecordResponse)
def update_attendance_record(record_id: str, body: AttendanceRecordUpdate, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance_record(store, record_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.delete("/attendance-records/{record_id}", status_code=204)
def delete_attendance_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_attendance_record(store, record_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return Response(status_code=204)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_filter: Optional[date] = Query(default=None, alias="date"),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, date_filter=date_filter or date.today(), class_id=class_id)


@router.get("/dashboard/chronic-absences", response_model=ChronicAbsenceListResponse)
def get_chronic_absences(
    threshold_percent: float = Query(default=10, ge=0, le=100),
    grade_level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chronic_absences(store, threshold_percent=threshold_percent, grade_level=grade_level, page=page, page_size=page_size)


@router.get("/dashboard/attendance-trend", response_model=AttendanceTrendResponse)
def get_attendance_trend(
    start_date: date = Query(...),
    end_date: date = Query(...),
    granularity: str = Query(default="daily"),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    if end_date < start_date:
        raise HTTPException(status_code=400, detail="end_date must be >= start_date")
    return core.get_attendance_trend(store, start_date=start_date, end_date=end_date, granularity=granularity, class_id=class_id)


# Report Endpoints
@router.get("/reports", response_model=ReportListResponse)
def list_reports(
    report_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reports(
        store, report_type=report_type, status=status,
        start_date=start_date, end_date=end_date,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/reports", response_model=ReportResponse, status_code=201)
def generate_report(body: ReportCreate, store: dict[str, Any] = Depends(get_store)):
    if body.end_date < body.start_date:
        raise HTTPException(status_code=400, detail="end_date must be >= start_date")
    if body.class_id:
        class_obj = core.get_class(store, body.class_id)
        if not class_obj:
            raise HTTPException(status_code=404, detail="Class not found")
    return core.create_report(store, body)


@router.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    report = core.get_report(store, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.delete("/reports/{report_id}", status_code=204)
def delete_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_report(store, report_id)
    if not success:
        raise HTTPException(status_code=404, detail="Report not found")
    return Response(status_code=204)


@router.get("/reports/{report_id}/download")
def download_report(
    report_id: str,
    format: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    report = core.get_report(store, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report["status"] != "completed":
        raise HTTPException(status_code=400, detail="Report is not yet completed")
    
    content = core.generate_report_content(store, report, format)
    media_type = {
        "pdf": "application/pdf",
        "excel": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "csv": "text/csv"
    }.get(format, "application/octet-stream")
    
    filename = f"{report['report_number']}.{format}"
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )