"""Attendance router with marking, bulk, draft, submit, audit endpoints."""

from datetime import datetime, date as date_type
from typing import Optional, List
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.attendance.schemas import (
    AttendanceMarkRequest,
    BulkAttendanceRequest,
    AttendanceDraftRequest,
    AttendanceSubmitRequest,
    AttendanceEditRequest,
    AttendanceResponse,
    ClassAttendanceResponse,
    StudentAttendanceSummary,
    SubjectAttendanceSummary,
    AttendanceAuditLogResponse,
)
from src.store import store
from src.dependencies import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/attendance", tags=["Attendance"])


def get_attendance_response(attendance: dict) -> AttendanceResponse:
    """Convert attendance dict to AttendanceResponse."""
    student = store.students.get(attendance["student_id"], {})
    student_user = store.users.get(student.get("user_id", ""), {})
    marker_user = store.users.get(attendance.get("marked_by", ""), {})

    subject_name = None
    if attendance.get("subject_id"):
        subject = store.subjects.get(attendance["subject_id"])
        if subject:
            subject_name = subject.get("name")

    return AttendanceResponse(
        id=attendance["id"],
        student_id=attendance["student_id"],
        student_name=f"{student_user.get('first_name', '')} {student_user.get('last_name', '')}",
        roll_number=student.get("roll_number", ""),
        date=date_type.fromisoformat(attendance["date"]),
        status=attendance["status"],
        subject_id=attendance.get("subject_id"),
        subject_name=subject_name,
        arrival_time=attendance.get("arrival_time"),
        remarks=attendance.get("remarks"),
        is_draft=attendance.get("is_draft", False),
        is_locked=attendance.get("is_locked", False),
        marked_by=attendance.get("marked_by", ""),
        marked_by_name=f"{marker_user.get('first_name', '')} {marker_user.get('last_name', '')}",
        submitted_at=datetime.fromisoformat(attendance["submitted_at"]) if attendance.get("submitted_at") else None,
        created_at=datetime.fromisoformat(attendance["created_at"]),
        updated_at=datetime.fromisoformat(attendance["updated_at"]),
    )


@router.get("", response_model=List[AttendanceResponse])
async def list_attendance(
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    date: Optional[str] = Query(None),
    subject_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """List attendance records with filters."""
    records = []
    for attendance in store.attendance.values():
        if student_id and attendance["student_id"] != student_id:
            continue
        if date and attendance["date"] != date:
            continue
        if subject_id is not None:
            if attendance.get("subject_id") != subject_id:
                continue

        # Filter by class/section through student
        student = store.students.get(attendance["student_id"])
        if student:
            if class_id and student["class_id"] != class_id:
                continue
            if section_id and student["section_id"] != section_id:
                continue
            records.append(attendance)

    # Sort by date and student
    records.sort(key=lambda r: (r["date"], store.students.get(r["student_id"], {}).get("roll_number", "")))

    return [get_attendance_response(r) for r in records]


@router.get("/{class_id}/{section_id}/{date}", response_model=ClassAttendanceResponse)
async def get_class_attendance(
    class_id: str,
    section_id: str,
    date: str,
    subject_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Get attendance for a class/section/date."""
    # Validate class and section
    cls = store.classes.get(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")

    section = store.sections.get(section_id)
    if not section or section["class_id"] != class_id:
        raise HTTPException(status_code=404, detail="Section not found")

    # Get students in this section
    students_in_section = [
        s for s in store.students.values()
        if s["class_id"] == class_id and s["section_id"] == section_id and not s.get("is_archived")
    ]

    # Get attendance records
    records = []
    for attendance in store.attendance.values():
        if attendance["date"] != date:
            continue
        if subject_id is not None and attendance.get("subject_id") != subject_id:
            continue
        student = store.students.get(attendance["student_id"])
        if student and student["class_id"] == class_id and student["section_id"] == section_id:
            records.append(attendance)

    # Count statuses
    present_count = sum(1 for r in records if r["status"] == "present")
    absent_count = sum(1 for r in records if r["status"] == "absent")
    late_count = sum(1 for r in records if r["status"] == "late")
    leave_count = sum(1 for r in records if r["status"] == "leave")

    is_draft = any(r.get("is_draft", False) for r in records)
    is_locked = all(r.get("is_locked", False) for r in records) if records else False

    return ClassAttendanceResponse(
        class_id=class_id,
        section_id=section_id,
        date=date_type.fromisoformat(date),
        subject_id=subject_id,
        total_students=len(students_in_section),
        present_count=present_count,
        absent_count=absent_count,
        late_count=late_count,
        leave_count=leave_count,
        is_draft=is_draft,
        is_locked=is_locked,
        records=[get_attendance_response(r) for r in records],
    )


@router.post("/mark", response_model=AttendanceResponse)
async def mark_attendance(
    data: AttendanceMarkRequest,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Mark attendance for a single student."""
    # Validate student
    student = store.students.get(data.student_id)
    if not student or student.get("is_archived"):
        raise HTTPException(status_code=404, detail="Student not found")

    # Validate subject if provided
    if data.subject_id and data.subject_id not in store.subjects:
        raise HTTPException(status_code=400, detail="Subject not found")

    now = datetime.utcnow().isoformat()

    # Check if attendance already exists
    existing = None
    for att in store.attendance.values():
        if (
            att["student_id"] == data.student_id
            and att["date"] == data.date.isoformat()
            and att.get("subject_id") == data.subject_id
        ):
            existing = att
            break

    if existing:
        if existing.get("is_locked"):
            raise HTTPException(status_code=400, detail="Attendance is locked")
        # Update existing
        existing["status"] = data.status.value
        existing["arrival_time"] = data.arrival_time
        existing["remarks"] = data.remarks
        existing["marked_by"] = current_user["id"]
        existing["updated_at"] = now
        return get_attendance_response(existing)

    # Create new attendance
    attendance_id = store.generate_id()
    store.attendance[attendance_id] = {
        "id": attendance_id,
        "student_id": data.student_id,
        "date": data.date.isoformat(),
        "status": data.status.value,
        "subject_id": data.subject_id,
        "marked_by": current_user["id"],
        "arrival_time": data.arrival_time,
        "remarks": data.remarks,
        "is_draft": True,
        "is_locked": False,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }

    return get_attendance_response(store.attendance[attendance_id])


@router.post("/bulk-mark", response_model=ClassAttendanceResponse)
async def bulk_mark_attendance(
    data: BulkAttendanceRequest,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Bulk mark attendance for a class/section."""
    now = datetime.utcnow().isoformat()

    for record in data.records:
        # Validate student
        student = store.students.get(record.student_id)
        if not student or student.get("is_archived"):
            continue
        if student["class_id"] != data.class_id or student["section_id"] != data.section_id:
            continue

        # Check if attendance already exists
        existing = None
        for att in store.attendance.values():
            if (
                att["student_id"] == record.student_id
                and att["date"] == data.date.isoformat()
                and att.get("subject_id") == data.subject_id
            ):
                existing = att
                break

        if existing:
            if not existing.get("is_locked"):
                existing["status"] = record.status.value
                existing["arrival_time"] = record.arrival_time
                existing["remarks"] = record.remarks
                existing["marked_by"] = current_user["id"]
                existing["is_draft"] = False
                existing["submitted_at"] = now
                existing["is_locked"] = True
                existing["updated_at"] = now
        else:
            attendance_id = store.generate_id()
            store.attendance[attendance_id] = {
                "id": attendance_id,
                "student_id": record.student_id,
                "date": data.date.isoformat(),
                "status": record.status.value,
                "subject_id": data.subject_id,
                "marked_by": current_user["id"],
                "arrival_time": record.arrival_time,
                "remarks": record.remarks,
                "is_draft": False,
                "is_locked": True,
                "submitted_at": now,
                "created_at": now,
                "updated_at": now,
            }

    # Return updated attendance
    return await get_class_attendance(
        data.class_id, data.section_id, data.date.isoformat(), data.subject_id, current_user
    )


@router.post("/save-draft", response_model=ClassAttendanceResponse)
async def save_draft(
    data: AttendanceDraftRequest,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Save attendance as draft."""
    now = datetime.utcnow().isoformat()

    for record in data.records:
        student = store.students.get(record.student_id)
        if not student or student.get("is_archived"):
            continue

        existing = None
        for att in store.attendance.values():
            if (
                att["student_id"] == record.student_id
                and att["date"] == data.date.isoformat()
                and att.get("subject_id") == data.subject_id
            ):
                existing = att
                break

        if existing:
            if not existing.get("is_locked"):
                existing["status"] = record.status.value
                existing["arrival_time"] = record.arrival_time
                existing["remarks"] = record.remarks
                existing["marked_by"] = current_user["id"]
                existing["is_draft"] = True
                existing["updated_at"] = now
        else:
            attendance_id = store.generate_id()
            store.attendance[attendance_id] = {
                "id": attendance_id,
                "student_id": record.student_id,
                "date": data.date.isoformat(),
                "status": record.status.value,
                "subject_id": data.subject_id,
                "marked_by": current_user["id"],
                "arrival_time": record.arrival_time,
                "remarks": record.remarks,
                "is_draft": True,
                "is_locked": False,
                "submitted_at": None,
                "created_at": now,
                "updated_at": now,
            }

    return await get_class_attendance(
        data.class_id, data.section_id, data.date.isoformat(), data.subject_id, current_user
    )


@router.post("/submit", response_model=ClassAttendanceResponse)
async def submit_attendance(
    data: AttendanceSubmitRequest,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Submit finalized attendance."""
    now = datetime.utcnow().isoformat()

    for att in store.attendance.values():
        if att["date"] != data.date.isoformat():
            continue
        if att.get("subject_id") != data.subject_id:
            continue

        student = store.students.get(att["student_id"])
        if not student:
            continue
        if student["class_id"] != data.class_id or student["section_id"] != data.section_id:
            continue

        if not att.get("is_locked"):
            att["is_draft"] = False
            att["is_locked"] = True
            att["submitted_at"] = now
            att["updated_at"] = now

    return await get_class_attendance(
        data.class_id, data.section_id, data.date.isoformat(), data.subject_id, current_user
    )


@router.put("/{attendance_id}", response_model=AttendanceResponse)
async def edit_attendance(
    attendance_id: str,
    data: AttendanceEditRequest,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Edit attendance with reason (creates audit log)."""
    attendance = store.attendance.get(attendance_id)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance not found")

    now = datetime.utcnow().isoformat()
    previous_status = attendance["status"]

    # Create audit log
    log_id = store.generate_id()
    store.attendance_audit_logs[log_id] = {
        "id": log_id,
        "attendance_id": attendance_id,
        "changed_by": current_user["id"],
        "previous_status": previous_status,
        "new_status": data.status.value,
        "reason": data.reason,
        "changed_at": now,
    }

    # Update attendance
    attendance["status"] = data.status.value
    if data.arrival_time is not None:
        attendance["arrival_time"] = data.arrival_time
    if data.remarks is not None:
        attendance["remarks"] = data.remarks
    attendance["updated_at"] = now

    return get_attendance_response(attendance)


@router.post("/{attendance_id}/unlock", response_model=AttendanceResponse)
async def unlock_attendance(
    attendance_id: str,
    current_user: dict = Depends(require_admin),
):
    """Admin unlock locked attendance."""
    attendance = store.attendance.get(attendance_id)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance not found")

    attendance["is_locked"] = False
    attendance["updated_at"] = datetime.utcnow().isoformat()

    return get_attendance_response(attendance)


@router.get("/audit-log", response_model=List[AttendanceAuditLogResponse])
async def get_audit_log(
    attendance_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """Get attendance audit trail."""
    logs = []
    for log in store.attendance_audit_logs.values():
        if attendance_id and log["attendance_id"] != attendance_id:
            continue

        user = store.users.get(log["changed_by"], {})
        logs.append(
            AttendanceAuditLogResponse(
                id=log["id"],
                attendance_id=log["attendance_id"],
                changed_by=log["changed_by"],
                changed_by_name=f"{user.get('first_name', '')} {user.get('last_name', '')}",
                previous_status=log["previous_status"],
                new_status=log["new_status"],
                reason=log["reason"],
                changed_at=datetime.fromisoformat(log["changed_at"]),
            )
        )

    logs.sort(key=lambda l: l.changed_at, reverse=True)
    return logs


@router.get("/student/{student_id}", response_model=List[AttendanceResponse])
async def get_student_attendance(
    student_id: str,
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get student's attendance records."""
    student = store.students.get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Check permission - students can only view their own, parents can view linked children
    if current_user["role"] == "student":
        student_user = store.users.get(student["user_id"])
        if not student_user or student_user["id"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="Access denied")
    elif current_user["role"] == "parent":
        # Check if student is linked to this parent
        parent = next(
            (p for p in store.parents.values() if p["user_id"] == current_user["id"]), None
        )
        if not parent:
            raise HTTPException(status_code=403, detail="Access denied")
        linked = any(
            link["parent_id"] == parent["id"] and link["student_id"] == student_id
            for link in store.parent_students.values()
        )
        if not linked:
            raise HTTPException(status_code=403, detail="Access denied")

    records = []
    for att in store.attendance.values():
        if att["student_id"] != student_id:
            continue
        if start_date and att["date"] < start_date:
            continue
        if end_date and att["date"] > end_date:
            continue
        records.append(att)

    records.sort(key=lambda r: r["date"], reverse=True)
    return [get_attendance_response(r) for r in records]


@router.get("/student/{student_id}/summary", response_model=StudentAttendanceSummary)
async def get_student_summary(
    student_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get student's attendance summary."""
    student = store.students.get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student_user = store.users.get(student["user_id"], {})

    # Collect attendance (daily only, not subject-wise)
    records = [
        att for att in store.attendance.values()
        if att["student_id"] == student_id and att.get("subject_id") is None
    ]

    total_days = len(records)
    present_days = sum(1 for r in records if r["status"] == "present")
    absent_days = sum(1 for r in records if r["status"] == "absent")
    late_days = sum(1 for r in records if r["status"] == "late")
    leave_days = sum(1 for r in records if r["status"] == "leave")

    percentage = (present_days + late_days) / total_days * 100 if total_days > 0 else 0
    threshold = store.school_settings.get("attendance_threshold_percentage", 75)

    return StudentAttendanceSummary(
        student_id=student_id,
        student_name=f"{student_user.get('first_name', '')} {student_user.get('last_name', '')}",
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        late_days=late_days,
        leave_days=leave_days,
        attendance_percentage=round(percentage, 2),
        is_below_threshold=percentage < threshold,
    )


@router.get("/student/{student_id}/subject-wise", response_model=List[SubjectAttendanceSummary])
async def get_student_subject_wise(
    student_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get subject-wise attendance breakdown for a student."""
    student = store.students.get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Group by subject
    subject_data = {}
    for att in store.attendance.values():
        if att["student_id"] != student_id or not att.get("subject_id"):
            continue

        sid = att["subject_id"]
        if sid not in subject_data:
            subject_data[sid] = {"total": 0, "present": 0, "absent": 0}

        subject_data[sid]["total"] += 1
        if att["status"] in ["present", "late"]:
            subject_data[sid]["present"] += 1
        elif att["status"] == "absent":
            subject_data[sid]["absent"] += 1

    result = []
    for sid, data in subject_data.items():
        subject = store.subjects.get(sid, {})
        percentage = data["present"] / data["total"] * 100 if data["total"] > 0 else 0
        result.append(
            SubjectAttendanceSummary(
                subject_id=sid,
                subject_name=subject.get("name", "Unknown"),
                total_periods=data["total"],
                present_count=data["present"],
                absent_count=data["absent"],
                attendance_percentage=round(percentage, 2),
            )
        )

    return result
