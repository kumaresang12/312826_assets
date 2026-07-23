from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.attendance import (
    AttendanceSubmit, AttendanceUpdate, AttendanceResponse,
    AttendanceAuditResponse, AttendanceDraft, AttendanceRecordCreate, AttendanceStatus
)
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


def get_attendance_response(record: dict) -> AttendanceResponse:
    """Helper to build AttendanceResponse."""
    student = store["students"].get(record["student_id"], {})
    student_name = f"{student.get('first_name', '')} {student.get('last_name', '')}".strip() or "Unknown"
    
    teacher = store["teachers"].get(record["marked_by"], {})
    teacher_name = f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}".strip() or "Unknown"
    
    return AttendanceResponse(
        id=record["id"],
        student_id=record["student_id"],
        student_name=student_name,
        class_id=record["class_id"],
        section_id=record["section_id"],
        subject_id=record.get("subject_id"),
        date=record["date"],
        status=record["status"],
        marked_by=teacher_name,
        marked_at=record["marked_at"],
        remarks=record.get("remarks"),
        is_locked=record.get("is_locked", False),
        is_draft=record.get("is_draft", False),
        created_at=record["created_at"],
        updated_at=record["updated_at"]
    )


@router.get("/", response_model=List[AttendanceResponse])
async def list_attendance(
    class_id: Optional[str] = None,
    section_id: Optional[str] = None,
    subject_id: Optional[str] = None,
    date: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    student_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List attendance records with filters."""
    records = [r for r in store["attendance"].values() if not r.get("is_draft", False)]
    
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    if section_id:
        records = [r for r in records if r["section_id"] == section_id]
    if subject_id:
        records = [r for r in records if r.get("subject_id") == subject_id]
    if date:
        records = [r for r in records if r["date"] == date]
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    if student_id:
        records = [r for r in records if r["student_id"] == student_id]
    
    # Sort by date descending, then by student
    records.sort(key=lambda x: (x["date"], x["student_id"]), reverse=True)
    
    return [get_attendance_response(r) for r in records[:500]]  # Limit to 500 records


@router.post("/", response_model=List[AttendanceResponse])
async def submit_attendance(
    attendance_data: AttendanceSubmit,
    current_user: dict = Depends(get_current_user)
):
    """Submit attendance for a class/section."""
    # Validate user can mark attendance
    if current_user["role"] not in ["ADMIN", "TEACHER"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only teachers and admins can mark attendance"
        )
    
    # Validate class and section
    if attendance_data.class_id not in store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found"
        )
    
    section = store["sections"].get(attendance_data.section_id)
    if not section or section["class_id"] != attendance_data.class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section for the class"
        )
    
    # Check if attendance already exists for this date (and not draft)
    existing = [
        r for r in store["attendance"].values()
        if r["class_id"] == attendance_data.class_id
        and r["section_id"] == attendance_data.section_id
        and r["date"] == attendance_data.date
        and r.get("subject_id") == attendance_data.subject_id
        and not r.get("is_draft", False)
    ]
    
    if existing and not attendance_data.is_draft:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance already submitted for this date. Edit existing records instead."
        )
    
    # Check for holidays
    for holiday in store["holidays"].values():
        if holiday["start_date"] <= attendance_data.date <= holiday["end_date"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot mark attendance on holiday: {holiday['name']}"
            )
    
    now = datetime.utcnow().isoformat()
    teacher_id = current_user.get("reference_id") or current_user["id"]
    
    created_records = []
    for record in attendance_data.records:
        # Validate student exists and belongs to this class/section
        student = store["students"].get(record.student_id)
        if not student:
            continue
        if student["class_id"] != attendance_data.class_id or student["section_id"] != attendance_data.section_id:
            continue
        
        # Check for existing draft to update
        existing_draft = None
        for r in store["attendance"].values():
            if (r["student_id"] == record.student_id 
                and r["date"] == attendance_data.date 
                and r.get("subject_id") == attendance_data.subject_id
                and r.get("is_draft", False)):
                existing_draft = r
                break
        
        if existing_draft:
            # Update existing draft
            existing_draft["status"] = record.status.value
            existing_draft["remarks"] = record.remarks
            existing_draft["is_draft"] = attendance_data.is_draft
            existing_draft["updated_at"] = now
            created_records.append(existing_draft)
        else:
            # Create new record
            attendance_id = generate_id()
            attendance_record = {
                "id": attendance_id,
                "student_id": record.student_id,
                "class_id": attendance_data.class_id,
                "section_id": attendance_data.section_id,
                "subject_id": attendance_data.subject_id,
                "date": attendance_data.date,
                "status": record.status.value,
                "marked_by": teacher_id,
                "marked_at": now,
                "remarks": record.remarks,
                "is_locked": False,
                "is_draft": attendance_data.is_draft,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][attendance_id] = attendance_record
            created_records.append(attendance_record)
    
    # Clear any saved draft
    draft_key = f"{attendance_data.class_id}_{attendance_data.section_id}_{attendance_data.subject_id or 'general'}_{attendance_data.date}"
    if draft_key in store["attendance_drafts"]:
        del store["attendance_drafts"][draft_key]
    
    return [get_attendance_response(r) for r in created_records]


@router.put("/{attendance_id}", response_model=AttendanceResponse)
async def update_attendance(
    attendance_id: str,
    attendance_data: AttendanceUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update an attendance record."""
    record = store["attendance"].get(attendance_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    
    if record.get("is_locked", False) and current_user["role"] != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Attendance record is locked. Only admins can edit."
        )
    
    # Create audit record
    if attendance_data.status and attendance_data.status.value != record["status"]:
        audit_id = generate_id()
        store["attendance_audits"][audit_id] = {
            "id": audit_id,
            "attendance_id": attendance_id,
            "previous_status": record["status"],
            "new_status": attendance_data.status.value,
            "changed_by": current_user["id"],
            "changed_at": datetime.utcnow().isoformat(),
            "reason": None,
        }
    
    # Update fields
    if attendance_data.status is not None:
        record["status"] = attendance_data.status.value
    if attendance_data.remarks is not None:
        record["remarks"] = attendance_data.remarks
    
    record["updated_at"] = datetime.utcnow().isoformat()
    
    return get_attendance_response(record)


@router.delete("/{attendance_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_attendance(
    attendance_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete an attendance record."""
    record = store["attendance"].get(attendance_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    
    del store["attendance"][attendance_id]
    return None


@router.get("/date/{date}", response_model=List[AttendanceResponse])
async def get_attendance_by_date(
    date: str,
    class_id: Optional[str] = None,
    section_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get attendance records for a specific date."""
    records = [
        r for r in store["attendance"].values()
        if r["date"] == date and not r.get("is_draft", False)
    ]
    
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    if section_id:
        records = [r for r in records if r["section_id"] == section_id]
    
    return [get_attendance_response(r) for r in records]


@router.post("/draft")
async def save_attendance_draft(
    attendance_data: AttendanceSubmit,
    current_user: dict = Depends(get_current_user)
):
    """Save attendance as draft."""
    now = datetime.utcnow().isoformat()
    draft_key = f"{attendance_data.class_id}_{attendance_data.section_id}_{attendance_data.subject_id or 'general'}_{attendance_data.date}"
    
    store["attendance_drafts"][draft_key] = {
        "class_id": attendance_data.class_id,
        "section_id": attendance_data.section_id,
        "subject_id": attendance_data.subject_id,
        "date": attendance_data.date,
        "records": [r.model_dump() for r in attendance_data.records],
        "created_at": store["attendance_drafts"].get(draft_key, {}).get("created_at", now),
        "updated_at": now,
    }
    
    return {"message": "Draft saved successfully", "key": draft_key}


@router.get("/draft")
async def get_attendance_draft(
    class_id: str = Query(...),
    section_id: str = Query(...),
    date: str = Query(...),
    subject_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get saved attendance draft."""
    draft_key = f"{class_id}_{section_id}_{subject_id or 'general'}_{date}"
    draft = store["attendance_drafts"].get(draft_key)
    
    if not draft:
        return None
    
    return AttendanceDraft(
        class_id=draft["class_id"],
        section_id=draft["section_id"],
        subject_id=draft.get("subject_id"),
        date=draft["date"],
        records=[AttendanceRecordCreate(**r) for r in draft["records"]],
        created_at=draft["created_at"],
        updated_at=draft["updated_at"]
    )


@router.post("/{attendance_id}/lock")
async def lock_attendance(
    attendance_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Lock an attendance record."""
    record = store["attendance"].get(attendance_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    
    record["is_locked"] = True
    record["updated_at"] = datetime.utcnow().isoformat()
    
    return {"message": "Attendance locked successfully"}


@router.post("/{attendance_id}/unlock")
async def unlock_attendance(
    attendance_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Unlock an attendance record."""
    record = store["attendance"].get(attendance_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    
    record["is_locked"] = False
    record["updated_at"] = datetime.utcnow().isoformat()
    
    return {"message": "Attendance unlocked successfully"}


@router.get("/audit", response_model=List[AttendanceAuditResponse])
async def get_attendance_audit(
    attendance_id: Optional[str] = None,
    date: Optional[str] = None,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Get attendance audit logs."""
    audits = list(store["attendance_audits"].values())
    
    if attendance_id:
        audits = [a for a in audits if a["attendance_id"] == attendance_id]
    
    if date:
        # Filter by date of the related attendance record
        filtered = []
        for audit in audits:
            record = store["attendance"].get(audit["attendance_id"])
            if record and record["date"] == date:
                filtered.append(audit)
        audits = filtered
    
    # Sort by changed_at descending
    audits.sort(key=lambda x: x["changed_at"], reverse=True)
    
    result = []
    for audit in audits:
        user = store["users"].get(audit["changed_by"], {})
        result.append(AttendanceAuditResponse(
            id=audit["id"],
            attendance_id=audit["attendance_id"],
            previous_status=audit.get("previous_status"),
            new_status=audit["new_status"],
            changed_by=user.get("email", "Unknown"),
            changed_at=audit["changed_at"],
            reason=audit.get("reason")
        ))
    
    return result


@router.get("/pending")
async def get_pending_attendance(
    current_user: dict = Depends(get_current_user)
):
    """Get classes/sections with pending attendance for today."""
    today = date.today().isoformat()
    
    # Get all active class-section combinations
    pending = []
    for section in store["sections"].values():
        class_obj = store["classes"].get(section["class_id"])
        if not class_obj or class_obj["status"] != "ACTIVE":
            continue
        
        # Check if attendance exists for today
        has_attendance = any(
            r for r in store["attendance"].values()
            if r["class_id"] == section["class_id"]
            and r["section_id"] == section["id"]
            and r["date"] == today
            and not r.get("is_draft", False)
        )
        
        if not has_attendance:
            # Check if it's a working day
            day_of_week = date.today().weekday()
            working_days = store["settings"].get("attendance", {}).get("working_days", [0, 1, 2, 3, 4, 5])
            
            if day_of_week in working_days:
                # Check if it's not a holiday
                is_holiday = any(
                    h for h in store["holidays"].values()
                    if h["start_date"] <= today <= h["end_date"]
                )
                
                if not is_holiday:
                    student_count = len([
                        s for s in store["students"].values()
                        if s["section_id"] == section["id"] and s["status"] == "ACTIVE"
                    ])
                    
                    if student_count > 0:
                        pending.append({
                            "class_id": section["class_id"],
                            "class_name": class_obj["name"],
                            "section_id": section["id"],
                            "section_name": section["name"],
                            "student_count": student_count,
                            "date": today
                        })
    
    return pending
