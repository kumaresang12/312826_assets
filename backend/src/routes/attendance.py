"""Attendance management routes."""

import uuid
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Header, Query, status

from src.schemas import (
    AttendanceBulkCreate,
    AttendanceCreate,
    AttendanceRecordResponse,
    AttendanceResponse,
    AttendanceUnlockRequest,
    AttendanceUpdate,
    MessageResponse,
    PaginatedResponse,
    StudentAttendanceRecord,
    StudentAttendanceSummary,
)
from src.routes.auth import get_current_user, require_roles
from src.services.core import _store, _indexes, _add_to_index

router = APIRouter()


def _get_attendance_response(attendance: dict) -> AttendanceResponse:
    """Convert attendance dict to response model."""
    # Get related names
    class_obj = _store["classes"].get(attendance["class_id"], {})
    section_obj = _store["sections"].get(attendance["section_id"], {})
    subject_obj = _store["subjects"].get(attendance["subject_id"], {})
    teacher = _store["teachers"].get(attendance["submitted_by"], {})
    
    # Get records
    records = []
    for rec in _store["attendance_records"].values():
        if rec.get("attendance_id") == attendance["id"]:
            student = _store["students"].get(rec["student_id"], {})
            records.append(AttendanceRecordResponse(
                id=rec["id"],
                student_id=rec["student_id"],
                student_name=student.get("name", "Unknown"),
                roll_number=student.get("roll_number"),
                status=rec["status"],
                arrival_time=rec.get("arrival_time"),
                remarks=rec.get("remarks"),
            ))
    
    # Sort by roll number
    records.sort(key=lambda x: (x.roll_number or "999", x.student_name))
    
    return AttendanceResponse(
        id=attendance["id"],
        class_id=attendance["class_id"],
        section_id=attendance["section_id"],
        subject_id=attendance["subject_id"],
        date=date.fromisoformat(attendance["date"]) if isinstance(attendance["date"], str) else attendance["date"],
        records=records,
        submitted_by=attendance["submitted_by"],
        submitted_at=attendance["submitted_at"],
        is_locked=attendance.get("is_locked", False),
        is_draft=attendance.get("is_draft", False),
        class_name=class_obj.get("name"),
        section_name=section_obj.get("name"),
        subject_name=subject_obj.get("name"),
        teacher_name=teacher.get("name"),
    )


@router.get("", response_model=PaginatedResponse)
async def list_attendance(
    date: str | None = Query(None),
    class_id: str | None = Query(None),
    section_id: str | None = Query(None),
    subject_id: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """List attendance records with filters."""
    attendance_list = list(_store["attendance"].values())
    
    if date:
        attendance_list = [a for a in attendance_list if a["date"] == date]
    if class_id:
        attendance_list = [a for a in attendance_list if a["class_id"] == class_id]
    if section_id:
        attendance_list = [a for a in attendance_list if a["section_id"] == section_id]
    if subject_id:
        attendance_list = [a for a in attendance_list if a["subject_id"] == subject_id]
    
    # Sort by date descending
    attendance_list.sort(key=lambda x: x["date"], reverse=True)
    
    total = len(attendance_list)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = attendance_list[start:end]
    
    items = [_get_attendance_response(a) for a in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
async def create_attendance(
    data: AttendanceCreate,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Submit attendance for a class/section/subject."""
    # Validate class, section, subject
    if data.class_id not in _store["classes"]:
        raise HTTPException(status_code=400, detail="Invalid class ID")
    if data.section_id not in _store["sections"]:
        raise HTTPException(status_code=400, detail="Invalid section ID")
    if data.subject_id not in _store["subjects"]:
        raise HTTPException(status_code=400, detail="Invalid subject ID")
    
    # Get teacher ID from current user
    teacher_id = None
    for t in _store["teachers"].values():
        if t["user_id"] == current_user["id"]:
            teacher_id = t["id"]
            break
    
    if not teacher_id and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Teacher record not found")
    
    # Use admin ID if no teacher found
    if not teacher_id:
        teacher_id = current_user["id"]
    
    # Check for existing attendance for same class/section/subject/date
    date_str = data.date.isoformat()
    existing_key = f"{data.class_id}-{data.section_id}-{date_str}"
    existing_ids = _indexes.get("attendance_by_class_date", {}).get(existing_key, [])
    for att_id in existing_ids:
        att = _store["attendance"].get(att_id)
        if att and att["subject_id"] == data.subject_id:
            raise HTTPException(
                status_code=400,
                detail="Attendance already submitted for this class/section/subject/date"
            )
    
    now = datetime.utcnow()
    attendance_id = f"att_{uuid.uuid4().hex[:12]}"
    
    attendance = {
        "id": attendance_id,
        "class_id": data.class_id,
        "section_id": data.section_id,
        "subject_id": data.subject_id,
        "date": date_str,
        "submitted_by": teacher_id,
        "submitted_at": now,
        "is_locked": not data.is_draft,
        "is_draft": data.is_draft,
    }
    _store["attendance"][attendance_id] = attendance
    
    # Add to indexes
    _add_to_index("attendance_by_date", date_str, attendance_id)
    _add_to_index("attendance_by_class_date", existing_key, attendance_id)
    
    # Create attendance records
    for record in data.records:
        # Validate student
        if record.student_id not in _store["students"]:
            continue
        
        rec_id = f"rec_{uuid.uuid4().hex[:12]}"
        rec = {
            "id": rec_id,
            "attendance_id": attendance_id,
            "student_id": record.student_id,
            "status": record.status.value,
            "arrival_time": record.arrival_time,
            "remarks": record.remarks,
        }
        _store["attendance_records"][rec_id] = rec
        _add_to_index("attendance_by_student", record.student_id, rec_id)
    
    return _get_attendance_response(attendance)


@router.get("/{attendance_id}", response_model=AttendanceResponse)
async def get_attendance(
    attendance_id: str,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Get a specific attendance record."""
    attendance = _store["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance not found"
        )
    
    return _get_attendance_response(attendance)


@router.put("/{attendance_id}", response_model=AttendanceResponse)
async def update_attendance(
    attendance_id: str,
    data: AttendanceUpdate,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Update attendance records."""
    attendance = _store["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance not found"
        )
    
    # Check if locked
    if attendance.get("is_locked") and current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Attendance is locked. Request admin to unlock."
        )
    
    if data.is_draft is not None:
        attendance["is_draft"] = data.is_draft
        attendance["is_locked"] = not data.is_draft
    
    if data.records:
        # Update existing records
        for record_data in data.records:
            # Find existing record for this student
            existing_rec = None
            for rec in _store["attendance_records"].values():
                if rec["attendance_id"] == attendance_id and rec["student_id"] == record_data.student_id:
                    existing_rec = rec
                    break
            
            if existing_rec:
                existing_rec["status"] = record_data.status.value
                existing_rec["arrival_time"] = record_data.arrival_time
                existing_rec["remarks"] = record_data.remarks
            else:
                # Create new record
                rec_id = f"rec_{uuid.uuid4().hex[:12]}"
                rec = {
                    "id": rec_id,
                    "attendance_id": attendance_id,
                    "student_id": record_data.student_id,
                    "status": record_data.status.value,
                    "arrival_time": record_data.arrival_time,
                    "remarks": record_data.remarks,
                }
                _store["attendance_records"][rec_id] = rec
                _add_to_index("attendance_by_student", record_data.student_id, rec_id)
    
    return _get_attendance_response(attendance)


@router.post("/bulk", response_model=list[AttendanceResponse])
async def create_bulk_attendance(
    data: AttendanceBulkCreate,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Submit multiple attendance records at once."""
    results = []
    for entry in data.entries:
        try:
            # Reuse single create logic
            result = await create_attendance(entry, current_user)
            results.append(result)
        except HTTPException:
            continue  # Skip failed entries
    return results


@router.get("/class/{class_id}", response_model=PaginatedResponse)
async def get_class_attendance(
    class_id: str,
    section_id: str | None = Query(None),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Get attendance for a class."""
    attendance_list = [a for a in _store["attendance"].values() if a["class_id"] == class_id]
    
    if section_id:
        attendance_list = [a for a in attendance_list if a["section_id"] == section_id]
    if start_date:
        attendance_list = [a for a in attendance_list if a["date"] >= start_date]
    if end_date:
        attendance_list = [a for a in attendance_list if a["date"] <= end_date]
    
    attendance_list.sort(key=lambda x: x["date"], reverse=True)
    
    total = len(attendance_list)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = attendance_list[start:end]
    
    items = [_get_attendance_response(a) for a in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/student/{student_id}", response_model=StudentAttendanceSummary)
async def get_student_attendance(
    student_id: str,
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    authorization: str | None = Header(None),
):
    """Get attendance for a specific student."""
    # Get current user
    current_user = None
    if authorization:
        from src.routes.auth import get_current_user as get_user
        try:
            current_user = get_user(authorization)
        except HTTPException:
            raise HTTPException(status_code=401, detail="Invalid token")
    
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    student = _store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Check permissions
    if current_user["role"] == "student" and student["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Cannot view other students")
    
    if current_user["role"] == "parent":
        parent = None
        for p in _store["parents"].values():
            if p["user_id"] == current_user["id"]:
                parent = p
                break
        if not parent or student_id not in parent.get("children_ids", []):
            raise HTTPException(status_code=403, detail="Cannot view this student")
    
    # Get attendance records
    record_ids = _indexes.get("attendance_by_student", {}).get(student_id, [])
    
    records = []
    present = absent = late = leave = half_day = 0
    
    for rec_id in record_ids:
        rec = _store["attendance_records"].get(rec_id)
        if not rec:
            continue
        
        # Get attendance for date filtering and subject info
        attendance = _store["attendance"].get(rec["attendance_id"])
        if not attendance:
            continue
        
        rec_date = attendance["date"]
        if start_date and rec_date < start_date:
            continue
        if end_date and rec_date > end_date:
            continue
        
        subject = _store["subjects"].get(attendance["subject_id"], {})
        
        records.append(StudentAttendanceRecord(
            date=date.fromisoformat(rec_date) if isinstance(rec_date, str) else rec_date,
            subject_id=attendance["subject_id"],
            subject_name=subject.get("name", "Unknown"),
            status=rec["status"],
            arrival_time=rec.get("arrival_time"),
            remarks=rec.get("remarks"),
        ))
        
        # Count by status
        if rec["status"] == "present":
            present += 1
        elif rec["status"] == "absent":
            absent += 1
        elif rec["status"] == "late":
            late += 1
        elif rec["status"] == "leave":
            leave += 1
        elif rec["status"] == "half_day":
            half_day += 1
    
    records.sort(key=lambda x: x.date, reverse=True)
    total = len(records)
    attendance_pct = (present + late + half_day * 0.5) / total * 100 if total > 0 else 0
    
    return StudentAttendanceSummary(
        student_id=student_id,
        student_name=student["name"],
        total_days=total,
        present_days=present,
        absent_days=absent,
        late_days=late,
        leave_days=leave,
        half_days=half_day,
        attendance_percentage=round(attendance_pct, 2),
        records=records,
    )


@router.post("/{attendance_id}/unlock", response_model=AttendanceResponse)
async def unlock_attendance(
    attendance_id: str,
    data: AttendanceUnlockRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    """Unlock attendance for editing (admin only)."""
    attendance = _store["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance not found"
        )
    
    attendance["is_locked"] = False
    attendance["is_draft"] = True
    
    # Log the unlock action
    log_id = f"log_{uuid.uuid4().hex[:12]}"
    _store["audit_logs"][log_id] = {
        "id": log_id,
        "action": "attendance_unlock",
        "entity_type": "attendance",
        "entity_id": attendance_id,
        "user_id": current_user["id"],
        "reason": data.reason,
        "timestamp": datetime.utcnow(),
    }
    
    return _get_attendance_response(attendance)
