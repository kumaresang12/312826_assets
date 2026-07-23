"""Attendance routes."""

from uuid import uuid4
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.attendance import (
    AttendanceCreate, AttendanceUpdate, AttendanceOut, AttendanceEntry, AttendanceAudit
)
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import require_admin_or_teacher, get_current_user

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


def _get_attendance_out(attendance: dict) -> AttendanceOut:
    """Convert attendance dict to AttendanceOut."""
    class_data = DB["classes"].get(attendance["class_id"], {})
    subject_data = DB["subjects"].get(attendance["subject_id"], {})
    submitter = DB["users"].get(attendance["submitted_by"], {})
    
    return AttendanceOut(
        id=attendance["id"],
        class_id=attendance["class_id"],
        class_name=class_data.get("name", "Unknown"),
        section=attendance["section"],
        subject_id=attendance["subject_id"],
        subject_name=subject_data.get("name", "Unknown"),
        date=attendance["date"],
        entries=[AttendanceEntry(**e) for e in attendance.get("entries", [])],
        submitted_by=attendance["submitted_by"],
        submitted_by_name=submitter.get("name", "Unknown"),
        submitted_at=attendance["submitted_at"],
        is_locked=attendance.get("is_locked", False),
        is_draft=attendance.get("is_draft", False),
    )


@router.get("", response_model=list[AttendanceOut])
def list_attendance(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    subject_id: str | None = Query(None),
    date_param: date | None = Query(None, alias="date"),
    current_user: dict = Depends(require_admin_or_teacher),
) -> list[AttendanceOut]:
    """List attendance records with filtering."""
    records = list(DB["attendance"].values())
    
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    
    if section:
        records = [r for r in records if r["section"] == section]
    
    if subject_id:
        records = [r for r in records if r["subject_id"] == subject_id]
    
    if date_param:
        records = [r for r in records if r["date"] == date_param]
    
    # Filter out drafts unless they belong to the current user
    records = [
        r for r in records
        if not r.get("is_draft") or r["submitted_by"] == current_user["id"]
    ]
    
    return [_get_attendance_out(r) for r in records]


@router.post("", response_model=AttendanceOut, status_code=status.HTTP_201_CREATED)
def create_attendance(
    data: AttendanceCreate,
    current_user: dict = Depends(require_admin_or_teacher),
) -> AttendanceOut:
    """Submit or save attendance."""
    # Validate class exists
    if data.class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found",
        )
    
    # Validate subject exists
    if data.subject_id not in DB["subjects"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Subject not found",
        )
    
    # Check if attendance already exists for this class/section/subject/date
    for att in DB["attendance"].values():
        if (att["class_id"] == data.class_id and 
            att["section"] == data.section and 
            att["subject_id"] == data.subject_id and
            att["date"] == data.date and
            not att.get("is_draft")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Attendance already submitted for this class/section/subject/date",
            )
    
    # Check for holiday
    for holiday in DB["holidays"].values():
        if holiday["start_date"] <= data.date <= holiday["end_date"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot take attendance on holiday: {holiday['name']}",
            )
    
    attendance_id = str(uuid4())
    
    attendance = {
        "id": attendance_id,
        "class_id": data.class_id,
        "section": data.section,
        "subject_id": data.subject_id,
        "date": data.date,
        "entries": [e.model_dump() for e in data.entries],
        "submitted_by": current_user["id"],
        "submitted_at": datetime.now(),
        "is_locked": False,
        "is_draft": data.is_draft,
    }
    DB["attendance"][attendance_id] = attendance
    
    return _get_attendance_out(attendance)


@router.put("/{attendance_id}", response_model=AttendanceOut)
def update_attendance(
    attendance_id: str,
    data: AttendanceUpdate,
    current_user: dict = Depends(require_admin_or_teacher),
) -> AttendanceOut:
    """Update an attendance record."""
    attendance = DB["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found",
        )
    
    # Check if locked
    if attendance.get("is_locked") and current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Attendance record is locked",
        )
    
    # Track changes for audit
    if data.entries is not None:
        old_entries = {e["student_id"]: e for e in attendance.get("entries", [])}
        new_entries = {e.student_id: e.model_dump() for e in data.entries}
        
        for student_id, new_entry in new_entries.items():
            old_entry = old_entries.get(student_id, {})
            if old_entry.get("status") != new_entry["status"]:
                # Create audit entry
                student = DB["students"].get(student_id, {})
                audit_entry = {
                    "id": str(uuid4()),
                    "attendance_id": attendance_id,
                    "student_id": student_id,
                    "student_name": student.get("name", "Unknown"),
                    "old_status": old_entry.get("status", "none"),
                    "new_status": new_entry["status"],
                    "changed_by": current_user["id"],
                    "changed_by_name": current_user["name"],
                    "changed_at": datetime.now(),
                }
                DB["attendance_audit"].append(audit_entry)
        
        attendance["entries"] = list(new_entries.values())
    
    if data.is_draft is not None:
        attendance["is_draft"] = data.is_draft
    
    attendance["submitted_at"] = datetime.now()
    
    return _get_attendance_out(attendance)


@router.get("/history", response_model=list[AttendanceOut])
def get_attendance_history(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    student_id: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    current_user: dict = Depends(get_current_user),
) -> list[AttendanceOut]:
    """Get attendance history with filters."""
    records = list(DB["attendance"].values())
    
    # Filter out drafts
    records = [r for r in records if not r.get("is_draft")]
    
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    
    if section:
        records = [r for r in records if r["section"] == section]
    
    if student_id:
        records = [
            r for r in records
            if any(e["student_id"] == student_id for e in r.get("entries", []))
        ]
    
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    # For students/parents, only show their own attendance
    if current_user["role"] == "student":
        student_profile_id = current_user.get("student_profile_id")
        if student_profile_id:
            records = [
                r for r in records
                if any(e["student_id"] == student_profile_id for e in r.get("entries", []))
            ]
    elif current_user["role"] == "parent":
        children_ids = current_user.get("children_ids", [])
        records = [
            r for r in records
            if any(e["student_id"] in children_ids for e in r.get("entries", []))
        ]
    
    return [_get_attendance_out(r) for r in records]


@router.post("/draft", response_model=AttendanceOut)
def save_attendance_draft(
    data: AttendanceCreate,
    current_user: dict = Depends(require_admin_or_teacher),
) -> AttendanceOut:
    """Save attendance as draft."""
    data.is_draft = True
    return create_attendance(data, current_user)


@router.get("/audit", response_model=list[AttendanceAudit])
def get_attendance_audit(
    attendance_id: str | None = Query(None),
    student_id: str | None = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
) -> list[AttendanceAudit]:
    """Get attendance audit trail."""
    audits = DB["attendance_audit"]
    
    if attendance_id:
        audits = [a for a in audits if a["attendance_id"] == attendance_id]
    
    if student_id:
        audits = [a for a in audits if a["student_id"] == student_id]
    
    return [AttendanceAudit(**a) for a in audits]


@router.post("/{attendance_id}/lock", response_model=AttendanceOut)
def lock_attendance(
    attendance_id: str,
    current_user: dict = Depends(require_admin_or_teacher),
) -> AttendanceOut:
    """Lock an attendance record."""
    attendance = DB["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found",
        )
    
    # Only admin can lock
    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can lock attendance records",
        )
    
    attendance["is_locked"] = True
    
    return _get_attendance_out(attendance)


@router.post("/{attendance_id}/unlock", response_model=AttendanceOut)
def unlock_attendance(
    attendance_id: str,
    current_user: dict = Depends(require_admin_or_teacher),
) -> AttendanceOut:
    """Unlock an attendance record."""
    attendance = DB["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found",
        )
    
    # Only admin can unlock
    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can unlock attendance records",
        )
    
    attendance["is_locked"] = False
    
    return _get_attendance_out(attendance)
