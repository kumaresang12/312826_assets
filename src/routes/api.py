from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    Student, StudentRequest, PaginatedStudents,
    Class, ClassRequest, PaginatedClasses,
    AttendanceRecord, AttendanceRecordRequest, PaginatedAttendanceRecords,
    BulkAttendanceRequest, BulkAttendanceResponse,
    Alert, AlertRequest, PaginatedAlerts,
    LeaveRequest, LeaveRequestRequest, LeaveRequestUpdate, PaginatedLeaveRequests,
    DashboardStats, AttendanceReportResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Student endpoints
@router.get("/students", response_model=PaginatedStudents)
def get_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search=search, status=status, program=program, page=page, page_size=page_size)

@router.post("/students", response_model=Student, status_code=201)
def create_student(body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=Student)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=Student)
def update_student(id: str, body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_student(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Student not found")

# Class endpoints
@router.get("/classes", response_model=PaginatedClasses)
def get_classes(
    search: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, search=search, instructor_id=instructor_id, program=program, 
                           date_from=date_from, date_to=date_to, page=page, page_size=page_size)

@router.post("/classes", response_model=Class, status_code=201)
def create_class(body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=Class)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=Class)
def update_class(id: str, body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_class(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Class not found")

# Attendance endpoints
@router.get("/attendance", response_model=PaginatedAttendanceRecords)
def get_attendance_records(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(store, student_id=student_id, class_id=class_id, status=status,
                                     date_from=date_from, date_to=date_to, page=page, page_size=page_size)

@router.post("/attendance", response_model=AttendanceRecord, status_code=201)
def create_attendance_record(body: AttendanceRecordRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_attendance_record(store, body)

@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_create_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_create_attendance(store, body.class_id, body.records)

@router.get("/attendance/{id}", response_model=AttendanceRecord)
def get_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceRecord)
def update_attendance_record(id: str, body: AttendanceRecordRequest, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.delete("/attendance/{id}", status_code=204)
def delete_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_attendance_record(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Attendance record not found")

# Alert endpoints
@router.get("/alerts", response_model=PaginatedAlerts)
def get_alerts(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    rule_type: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_alerts(store, status=status, priority=priority, rule_type=rule_type,
                          student_id=student_id, assigned_to=assigned_to, page=page, page_size=page_size)

@router.post("/alerts", response_model=Alert, status_code=201)
def create_alert(body: AlertRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_alert(store, body)

@router.get("/alerts/{id}", response_model=Alert)
def get_alert(id: str, store: dict[str, Any] = Depends(get_store)):
    alert = core.get_alert(store, id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert

@router.put("/alerts/{id}", response_model=Alert)
def update_alert(id: str, body: AlertRequest, store: dict[str, Any] = Depends(get_store)):
    alert = core.update_alert(store, id, body)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert

# Leave Request endpoints
@router.get("/leave-requests", response_model=PaginatedLeaveRequests)
def get_leave_requests(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(store, student_id=student_id, status=status,
                                  date_from=date_from, date_to=date_to, page=page, page_size=page_size)

@router.post("/leave-requests", response_model=LeaveRequest, status_code=201)
def create_leave_request(body: LeaveRequestRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_leave_request(store, body)

@router.get("/leave-requests/{id}", response_model=LeaveRequest)
def get_leave_request(id: str, store: dict[str, Any] = Depends(get_store)):
    leave_request = core.get_leave_request(store, id)
    if not leave_request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return leave_request

@router.put("/leave-requests/{id}", response_model=LeaveRequest)
def update_leave_request(id: str, body: LeaveRequestUpdate, store: dict[str, Any] = Depends(get_store)):
    leave_request = core.update_leave_request_status(store, id, body)
    if not leave_request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return leave_request

# Dashboard and Reports
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to, program=program)

@router.get("/reports/attendance", response_model=AttendanceReportResponse)
def generate_attendance_report(
    format: str = Query(...),
    date_from: str = Query(...),
    date_to: str = Query(...),
    student_id: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    if format not in ['json', 'csv', 'pdf', 'excel']:
        raise HTTPException(status_code=400, detail="Invalid format")
    return core.generate_attendance_report(store, format=format, date_from=date_from, date_to=date_to,
                                         student_id=student_id, program=program, instructor_id=instructor_id)