"""Attendance routes."""

from uuid import uuid4
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import get_current_user, require_admin_or_teacher
from src.schemas.attendance import (
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceOut,
    AttendanceEntry,
    AttendanceAudit,
)

router = APIRouter()


def get_class_name(class_id: str) -> str:
    """Get class name by ID."""
    cls = DB["classes"].get(class_id)
    return cls["name"] if cls else "Unknown"


def get_subject_name(subject_id: str) -> str:
    """Get subject name by ID."""
    subject = DB["subjects"].get(subject_id)
    return subject["name"] if subject else "Unknown"


def get_user_name(user_id: str) -> str:
    """Get user name by ID."""
    user = DB["users"].get(user_id)
    return user["name"] if user else "Unknown"


def get_student_name(student_id: str) -> str:
    """Get student name by ID."""
    student = DB["students"].get(student_id)
    return student["name"] if student else "Unknown"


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
                remarks=e.get("remarks"),
            )
            for e in attendance.get("entries", [])
        ],
        submitted_by=attendance["submitted_by"],
        submitted_by_name=get_user_name(attendance["submitted_by"]),
        submitted_at=attendance["submitted_at"],
        is_locked=attendance.get("is_locked", False),
        is_draft=attendance.get("is_draft", False),
    )


def check_is_locked(attendance_date: str) -> bool:
    """Check if attendance for a date should be locked."""
    settings = DB["settings"]
    lock_time = settings.get("attendance_lock_time", "18:00")

    try:
        att_date = datetime.fromisoformat(attendance_date).date()
    except ValueError:
        att_date = datetime.strptime(attendance_date, "%Y-%m-%d").date()

    today = date.today()

    # If date is in the past, check lock time
    if att_date < today:
        return True

    # If date is today, check if current time is past lock time
    if att_date == today:
        now = datetime.now()
        lock_hour, lock_minute = map(int, lock_time.split(":"))
        if now.hour > lock_hour or (now.hour == lock_hour and now.minute >= lock_minute):
            return True

    return False


@router.get("", response_model=list[AttendanceOut])
async def list_attendance(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    subject_id: str | None = Query(None),
    date_str: str | None = Query(None, alias="date"),
    current_user: dict = Depends(get_current_user),
):
    """List attendance records with optional filters."""
    records = list(DB["attendance"].values())

    # Filter out drafts for non-owners
    records = [
        r for r in records
        if not r.get("is_draft") or r["submitted_by"] == current_user["id"]
    ]

    if class_id:
        records = [r for r in records if r["class_id"] == class_id]

    if section:
        records = [r for r in records if r["section"] == section]

    if subject_id:
        records = [r for r in records if r["subject_id"] == subject_id]

    if date_str:
        records = [r for r in records if r["date"] == date_str]

    # Sort by date descending
    records.sort(key=lambda r: r["date"], reverse=True)

    return [attendance_to_out(r) for r in records]


@router.post("", response_model=AttendanceOut, status_code=status.HTTP_201_CREATED)
async def submit_attendance(
    data: AttendanceCreate,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Submit attendance for a class."""
    # Validate class
    if data.class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found",
        )

    cls = DB["classes"][data.class_id]
    if data.section not in cls["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Section {data.section} not found in class",
        )

    # Validate subject
    if data.subject_id not in DB["subjects"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Subject not found",
        )

    date_str = data.date.isoformat()

    # Check if attendance is locked (unless admin or saving draft)
    if not data.is_draft and current_user["role"] != "admin":
        if check_is_locked(date_str):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Attendance is locked for this date. Contact administrator.",
            )

    # Check for existing attendance
    existing = None
    for att in DB["attendance"].values():
        if (
            att["class_id"] == data.class_id
            and att["section"] == data.section
            and att["subject_id"] == data.subject_id
            and att["date"] == date_str
        ):
            existing = att
            break

    # Also check drafts
    draft_key = f"{data.class_id}_{data.section}_{data.subject_id}_{date_str}"
    existing_draft = DB["attendance_drafts"].get(draft_key)

    if existing and not existing.get("is_draft"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance already submitted for this class/section/subject/date",
        )

    attendance_id = str(uuid4())
    now = datetime.now().isoformat()

    attendance = {
        "id": attendance_id,
        "class_id": data.class_id,
        "section": data.section,
        "subject_id": data.subject_id,
        "date": date_str,
        "entries": [
            {
                "student_id": e.student_id,
                "status": e.status.value if hasattr(e.status, 'value') else e.status,
                "remarks": e.remarks,
            }
            for e in data.entries
        ],
        "submitted_by": current_user["id"],
        "submitted_at": now,
        "is_locked": False,
        "is_draft": data.is_draft,
    }

    if data.is_draft:
        # Save as draft
        DB["attendance_drafts"][draft_key] = attendance
    else:
        # Remove draft if exists
        if draft_key in DB["attendance_drafts"]:
            del DB["attendance_drafts"][draft_key]

    DB["attendance"][attendance_id] = attendance

    return attendance_to_out(attendance)


@router.get("/history", response_model=list[AttendanceOut])
async def get_attendance_history(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    subject_id: str | None = Query(None),
    student_id: str | None = Query(None),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get attendance history with filters."""
    records = [r for r in DB["attendance"].values() if not r.get("is_draft")]

    if class_id:
        records = [r for r in records if r["class_id"] == class_id]

    if section:
        records = [r for r in records if r["section"] == section]

    if subject_id:
        records = [r for r in records if r["subject_id"] == subject_id]

    if student_id:
        # Filter records that contain this student
        records = [
            r for r in records
            if any(e["student_id"] == student_id for e in r.get("entries", []))
        ]

    if start_date:
        records = [r for r in records if r["date"] >= start_date]

    if end_date:
        records = [r for r in records if r["date"] <= end_date]

    # Role-based filtering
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
            if any(
                e["student_id"] in children_ids
                for e in r.get("entries", [])
            )
        ]

    # Sort by date descending
    records.sort(key=lambda r: r["date"], reverse=True)

    return [attendance_to_out(r) for r in records]


@router.get("/audit", response_model=list[AttendanceAudit])
async def get_attendance_audit(
    attendance_id: str | None = Query(None),
    student_id: str | None = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Get attendance audit trail."""
    audits = list(DB["attendance_audit"])

    if attendance_id:
        audits = [a for a in audits if a["attendance_id"] == attendance_id]

    if student_id:
        audits = [a for a in audits if a["student_id"] == student_id]

    # Sort by changed_at descending
    audits.sort(key=lambda a: a["changed_at"], reverse=True)

    return [
        AttendanceAudit(
            id=a["id"],
            attendance_id=a["attendance_id"],
            student_id=a["student_id"],
            student_name=get_student_name(a["student_id"]),
            old_status=a["old_status"],
            new_status=a["new_status"],
            changed_by=a["changed_by"],
            changed_by_name=get_user_name(a["changed_by"]),
            changed_at=a["changed_at"],
        )
        for a in audits
    ]


@router.post("/draft", response_model=AttendanceOut)
async def save_attendance_draft(
    data: AttendanceCreate,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Save attendance as draft."""
    data.is_draft = True
    return await submit_attendance(data, current_user)


@router.get("/{attendance_id}", response_model=AttendanceOut)
async def get_attendance(
    attendance_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific attendance record."""
    attendance = DB["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found",
        )

    return attendance_to_out(attendance)


@router.put("/{attendance_id}", response_model=AttendanceOut)
async def update_attendance(
    attendance_id: str,
    data: AttendanceUpdate,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Update an attendance record."""
    attendance = DB["attendance"].get(attendance_id)
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found",
        )

    # Check if locked (unless admin)
    if attendance.get("is_locked") and current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance is locked. Contact administrator.",
        )

    # Check date-based lock (unless admin)
    if current_user["role"] != "admin" and check_is_locked(attendance["date"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance is locked for this date. Contact administrator.",
        )

    # Create audit entries for changes
    old_entries = {e["student_id"]: e["status"] for e in attendance.get("entries", [])}
    now = datetime.now().isoformat()

    for entry in data.entries:
        old_status = old_entries.get(entry.student_id)
        new_status = entry.status.value if hasattr(entry.status, 'value') else entry.status
        if old_status and old_status != new_status:
            audit = {
                "id": str(uuid4()),
                "attendance_id": attendance_id,
                "student_id": entry.student_id,
                "old_status": old_status,
                "new_status": new_status,
                "changed_by": current_user["id"],
                "changed_at": now,
            }
            DB["attendance_audit"].append(audit)

    # Update entries
    attendance["entries"] = [
        {
            "student_id": e.student_id,
            "status": e.status.value if hasattr(e.status, 'value') else e.status,
            "remarks": e.remarks,
        }
        for e in data.entries
    ]
    attendance["submitted_at"] = now

    return attendance_to_out(attendance)
