"""Attendance routes."""

from uuid import uuid4
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.attendance import (
    AttendanceCreate, AttendanceOut, AttendanceEntry, 
    AttendanceAudit, AttendanceStatus, AttendanceHistoryItem
)
from src.schemas.common import PaginatedResponse
from src.services.core import DB
from src.deps import get_current_user, require_admin_or_teacher

router = APIRouter()


def get_class_name(class_id: str) -> str:
    """Get class name from class ID."""
    cls = DB["classes"].get(class_id)
    return cls["name"] if cls else "Unknown"


def get_subject_name(subject_id: str) -> str:
    """Get subject name from subject ID."""
    subject = DB["subjects"].get(subject_id)
    return subject["name"] if subject else "Unknown"


def get_user_name(user_id: str) -> str:
    """Get user name from user ID."""
    user = DB["users"].get(user_id)
    return user["name"] if user else "Unknown"


def attendance_to_out(attendance: dict) -> AttendanceOut:
    """Convert attendance dict to AttendanceOut schema."""
    return AttendanceOut(
        id=attendance["id"],
        class_id=attendance["class_id"],
        class_name=get_class_name(attendance["class_id"]),
        section=attendance["section"],
        subject_id=attendance["subject_id"],
        subject_name=get_subject_name(attendance["subject_id"]),
        date=attendance["date"],
        entries=[
            AttendanceEntry(
                student_id=e["student_id"],
                status=e["status"],
                remarks=e.get("remarks")
            ) for e in attendance["entries"]
        ],
        submitted_by=attendance["submitted_by"],
        submitted_by_name=get_user_name(attendance["submitted_by"]),
        submitted_at=attendance["submitted_at"],
        is_locked=attendance.get("is_locked", False)
    )


@router.get("", response_model=list[AttendanceOut])
async def list_attendance(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    subject_id: str | None = Query(None),
    date_param: date | None = Query(None, alias="date"),
    user: dict = Depends(require_admin_or_teacher)
):
    """List attendance records with optional filtering."""
    attendance_records = list(DB["attendance"].values())
    
    # Filter by class
    if class_id:
        attendance_records = [a for a in attendance_records if a["class_id"] == class_id]
    
    # Filter by section
    if section:
        attendance_records = [a for a in attendance_records if a["section"] == section]
    
    # Filter by subject
    if subject_id:
        attendance_records = [a for a in attendance_records if a["subject_id"] == subject_id]
    
    # Filter by date
    if date_param:
        attendance_records = [a for a in attendance_records if a["date"] == date_param]
    
    # Sort by date descending
    attendance_records.sort(key=lambda a: a["date"], reverse=True)
    
    return [attendance_to_out(a) for a in attendance_records]


@router.post("", response_model=AttendanceOut, status_code=status.HTTP_201_CREATED)
async def submit_attendance(
    data: AttendanceCreate,
    user: dict = Depends(require_admin_or_teacher)
):
    """Submit attendance for a class/section/subject/date."""
    # Validate class
    cls = DB["classes"].get(data.class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found"
        )
    
    # Validate section
    if data.section not in cls["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section"
        )
    
    # Validate subject
    subject = DB["subjects"].get(data.subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Subject not found"
        )
    
    # Check for existing attendance record (unless draft)
    if not data.is_draft:
        for a in DB["attendance"].values():
            if (a["class_id"] == data.class_id and 
                a["section"] == data.section and 
                a["subject_id"] == data.subject_id and 
                a["date"] == data.date):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Attendance already submitted for this class/section/subject/date"
                )
    
    # Validate students exist
    for entry in data.entries:
        student = DB["students"].get(entry.student_id)
        if not student:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Student {entry.student_id} not found"
            )
    
    attendance_id = str(uuid4())
    
    if data.is_draft:
        # Save as draft
        attendance = {
            "id": attendance_id,
            "class_id": data.class_id,
            "section": data.section,
            "subject_id": data.subject_id,
            "date": data.date,
            "entries": [
                {"student_id": e.student_id, "status": e.status.value, "remarks": e.remarks}
                for e in data.entries
            ],
            "submitted_by": user["id"],
            "submitted_at": datetime.now(),
            "is_locked": False,
        }
        DB["attendance_drafts"][attendance_id] = attendance
    else:
        # Save as final
        attendance = {
            "id": attendance_id,
            "class_id": data.class_id,
            "section": data.section,
            "subject_id": data.subject_id,
            "date": data.date,
            "entries": [
                {"student_id": e.student_id, "status": e.status.value, "remarks": e.remarks}
                for e in data.entries
            ],
            "submitted_by": user["id"],
            "submitted_at": datetime.now(),
            "is_locked": False,
        }
        DB["attendance"][attendance_id] = attendance
    
    return attendance_to_out(attendance)


@router.get("/history", response_model=list[AttendanceHistoryItem])
async def get_attendance_history(
    student_id: str = Query(...),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user: dict = Depends(get_current_user)
):
    """Get attendance history for a student."""
    # Check access
    if user["role"] == "student" and user.get("student_profile_id") != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if user["role"] == "parent" and student_id not in user.get("children_ids", []):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    history = []
    
    for attendance in DB["attendance"].values():
        for entry in attendance["entries"]:
            if entry["student_id"] == student_id:
                record_date = attendance["date"]
                
                # Filter by date range
                if start_date and record_date < start_date:
                    continue
                if end_date and record_date > end_date:
                    continue
                
                history.append(AttendanceHistoryItem(
                    date=record_date,
                    status=entry["status"],
                    subject_name=get_subject_name(attendance["subject_id"]),
                    remarks=entry.get("remarks")
                ))
    
    # Sort by date descending
    history.sort(key=lambda h: h.date, reverse=True)
    
    return history


@router.get("/audit", response_model=list[AttendanceAudit])
async def get_attendance_audit(
    attendance_id: str | None = Query(None),
    user: dict = Depends(require_admin_or_teacher)
):
    """Get attendance audit trail."""
    audit_records = DB["attendance_audit"]
    
    if attendance_id:
        audit_records = [a for a in audit_records if a["attendance_id"] == attendance_id]
    
    return [
        AttendanceAudit(
            id=a["id"],
            attendance_id=a["attendance_id"],
            student_id=a["student_id"],
            old_status=a["old_status"],
            new_status=a["new_status"],
            changed_by=a["changed_by"],
            changed_at=a["changed_at"]
        ) for a in audit_records
    ]


@router.get("/{attendance_id}", response_model=AttendanceOut)
async def get_attendance(
    attendance_id: str,
    user: dict = Depends(get_current_user)
):
    """Get a specific attendance record."""
    attendance = DB["attendance"].get(attendance_id)
    if not attendance:
        attendance = DB["attendance_drafts"].get(attendance_id)
    
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    
    return attendance_to_out(attendance)


@router.put("/{attendance_id}", response_model=AttendanceOut)
async def update_attendance(
    attendance_id: str,
    data: AttendanceCreate,
    user: dict = Depends(require_admin_or_teacher)
):
    """Update an attendance record."""
    attendance = DB["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    
    if attendance.get("is_locked"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance record is locked"
        )
    
    # Create audit trail for changes
    old_entries = {e["student_id"]: e["status"] for e in attendance["entries"]}
    
    for entry in data.entries:
        old_status = old_entries.get(entry.student_id)
        if old_status and old_status != entry.status.value:
            audit_id = str(uuid4())
            DB["attendance_audit"].append({
                "id": audit_id,
                "attendance_id": attendance_id,
                "student_id": entry.student_id,
                "old_status": old_status,
                "new_status": entry.status.value,
                "changed_by": user["id"],
                "changed_at": datetime.now()
            })
    
    # Update attendance
    attendance["entries"] = [
        {"student_id": e.student_id, "status": e.status.value, "remarks": e.remarks}
        for e in data.entries
    ]
    attendance["submitted_at"] = datetime.now()
    
    return attendance_to_out(attendance)


@router.post("/draft", response_model=AttendanceOut)
async def save_attendance_draft(
    data: AttendanceCreate,
    user: dict = Depends(require_admin_or_teacher)
):
    """Save attendance as draft."""
    data.is_draft = True
    return await submit_attendance(data, user)
