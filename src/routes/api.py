from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    User, CreateUserRequest, UpdateUserRequest,
    Class, CreateClassRequest, UpdateClassRequest,
    Student, CreateStudentRequest, UpdateStudentRequest,
    AttendanceRecord, CreateAttendanceRequest, UpdateAttendanceRequest,
    BulkAttendanceRequest, DailyReport, SummaryReport
)
from src.services import core
import csv
from io import StringIO

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# User Routes
@router.get("/users")
def get_users(
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, status=status, search=search, page=page, page_size=page_size)

@router.post("/users", response_model=User, status_code=201)
def create_user(
    body: CreateUserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=User)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=User)
def update_user(
    id: str,
    body: UpdateUserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)

# Class Routes
@router.get("/classes")
def get_classes(
    teacher_id: Optional[str] = Query(None),
    grade: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, teacher_id=teacher_id, grade=grade, search=search, page=page, page_size=page_size)

@router.post("/classes", response_model=Class, status_code=201)
def create_class(
    body: CreateClassRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=Class)
def get_class(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=Class)
def update_class(
    id: str,
    body: UpdateClassRequest,
    store: dict[str, Any] = Depends(get_store)
):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.delete("/classes/{id}", status_code=204)
def delete_class(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_class(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return Response(status_code=204)

# Student Routes
@router.get("/students")
def get_students(
    class_id: Optional[str] = Query(None),
    grade: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, class_id=class_id, grade=grade, search=search, page=page, page_size=page_size)

@router.post("/students", response_model=Student, status_code=201)
def create_student(
    body: CreateStudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=Student)
def get_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=Student)
def update_student(
    id: str,
    body: UpdateStudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)

# Attendance Routes
@router.get("/attendance")
def get_attendance_records(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date: Optional[date] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, class_id=class_id, student_id=student_id, date=date,
        date_from=date_from, date_to=date_to, status=status,
        page=page, page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceRecord, status_code=201)
def create_attendance_record(
    body: CreateAttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_attendance_record(store, body)

@router.put("/attendance/{id}", response_model=AttendanceRecord)
def update_attendance_record(
    id: str,
    body: UpdateAttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.delete("/attendance/{id}", status_code=204)
def delete_attendance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_attendance_record(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return Response(status_code=204)

@router.post("/attendance/bulk", status_code=201)
def bulk_mark_attendance(
    body: BulkAttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.bulk_mark_attendance(store, body)

# Report Routes
@router.get("/reports/daily")
def get_daily_report(
    date: date = Query(...),
    class_id: Optional[str] = Query(None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    report = core.get_daily_report(store, date, class_id)
    
    if format == "csv":
        output = StringIO()
        writer = csv.writer(output)
        writer.writerow(["Date", "Class", "Teacher", "Total Students", "Present", "Absent", "Attendance Rate"])
        for class_report in report["class_reports"]:
            writer.writerow([
                report["date"],
                class_report["class_name"],
                class_report["teacher_name"],
                class_report["total_students"],
                class_report["present_count"],
                class_report["absent_count"],
                f"{class_report['attendance_rate']:.2f}%"
            ])
        
        csv_content = output.getvalue()
        output.close()
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=daily_report_{date}.csv"}
        )
    
    return report

@router.get("/reports/summary")
def get_summary_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    report = core.get_summary_report(store, date_from, date_to, class_id, student_id)
    
    if format == "csv":
        output = StringIO()
        writer = csv.writer(output)
        writer.writerow(["Student", "Class", "Total Days", "Present Days", "Absent Days", "Attendance Rate"])
        for student_summary in report["student_summaries"]:
            writer.writerow([
                student_summary["student_name"],
                student_summary["class_name"],
                student_summary["total_days"],
                student_summary["present_days"],
                student_summary["absent_days"],
                f"{student_summary['attendance_rate']:.2f}%"
            ])
        
        csv_content = output.getvalue()
        output.close()
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=summary_report_{date_from}_{date_to}.csv"}
        )
    
    return report