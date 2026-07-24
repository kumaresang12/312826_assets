"""Timetable router with CRUD endpoints."""

from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.timetable.schemas import (
    TimetableEntryCreate,
    TimetableEntryUpdate,
    TimetableEntryResponse,
    TimetableResponse,
)
from src.store import store
from src.dependencies import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/timetable", tags=["Timetable"])


def get_entry_response(entry: dict) -> TimetableEntryResponse:
    """Convert entry dict to TimetableEntryResponse."""
    subject_name = None
    if entry.get("subject_id"):
        subject = store.subjects.get(entry["subject_id"])
        if subject:
            subject_name = subject.get("name")

    teacher_name = None
    if entry.get("teacher_id"):
        teacher = store.teachers.get(entry["teacher_id"])
        if teacher:
            user = store.users.get(teacher["user_id"], {})
            teacher_name = f"{user.get('first_name', '')} {user.get('last_name', '')}"

    return TimetableEntryResponse(
        id=entry["id"],
        class_id=entry["class_id"],
        section_id=entry["section_id"],
        day_of_week=entry["day_of_week"],
        period_number=entry["period_number"],
        start_time=entry["start_time"],
        end_time=entry["end_time"],
        subject_id=entry.get("subject_id"),
        subject_name=subject_name,
        teacher_id=entry.get("teacher_id"),
        teacher_name=teacher_name,
        room=entry.get("room"),
        is_break=entry.get("is_break", False),
    )


@router.get("", response_model=List[TimetableEntryResponse])
async def list_timetable(
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """List all timetable entries with optional filters."""
    entries = []
    for entry in store.timetable_entries.values():
        if class_id and entry["class_id"] != class_id:
            continue
        if section_id and entry["section_id"] != section_id:
            continue
        entries.append(entry)

    # Sort by day and period
    day_order = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}
    entries.sort(key=lambda e: (day_order.get(e["day_of_week"], 7), e["period_number"]))

    return [get_entry_response(e) for e in entries]


@router.get("/{class_id}/{section_id}", response_model=TimetableResponse)
async def get_timetable(
    class_id: str,
    section_id: str,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Get timetable for a class/section."""
    # Validate class
    cls = store.classes.get(class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    # Validate section
    section = store.sections.get(section_id)
    if not section or section["class_id"] != class_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found",
        )

    entries = []
    for entry in store.timetable_entries.values():
        if entry["class_id"] == class_id and entry["section_id"] == section_id:
            entries.append(entry)

    # Sort by day and period
    day_order = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}
    entries.sort(key=lambda e: (day_order.get(e["day_of_week"], 7), e["period_number"]))

    return TimetableResponse(
        class_id=class_id,
        section_id=section_id,
        entries=[get_entry_response(e) for e in entries],
    )


@router.post("", response_model=TimetableEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_entry(
    data: TimetableEntryCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a timetable entry."""
    # Validate class
    cls = store.classes.get(data.class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found",
        )

    # Validate section
    section = store.sections.get(data.section_id)
    if not section or section["class_id"] != data.class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Section not found or doesn't belong to the class",
        )

    # Check for duplicate entry (same class, section, day, period)
    for entry in store.timetable_entries.values():
        if (
            entry["class_id"] == data.class_id
            and entry["section_id"] == data.section_id
            and entry["day_of_week"] == data.day_of_week.value
            and entry["period_number"] == data.period_number
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Entry already exists for this day and period",
            )

    # Validate subject if provided
    if data.subject_id and data.subject_id not in store.subjects:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Subject not found",
        )

    # Validate teacher if provided
    if data.teacher_id:
        teacher = store.teachers.get(data.teacher_id)
        if not teacher or not teacher.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found",
            )

    now = datetime.utcnow().isoformat()

    entry_id = store.generate_id()
    store.timetable_entries[entry_id] = {
        "id": entry_id,
        "class_id": data.class_id,
        "section_id": data.section_id,
        "day_of_week": data.day_of_week.value,
        "period_number": data.period_number,
        "start_time": data.start_time,
        "end_time": data.end_time,
        "subject_id": data.subject_id,
        "teacher_id": data.teacher_id,
        "room": data.room,
        "is_break": data.is_break,
        "created_at": now,
        "updated_at": now,
    }

    return get_entry_response(store.timetable_entries[entry_id])


@router.put("/{entry_id}", response_model=TimetableEntryResponse)
async def update_entry(
    entry_id: str,
    data: TimetableEntryUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a timetable entry."""
    entry = store.timetable_entries.get(entry_id)
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entry not found",
        )

    now = datetime.utcnow().isoformat()

    if data.subject_id is not None:
        if data.subject_id and data.subject_id not in store.subjects:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject not found",
            )
        entry["subject_id"] = data.subject_id or None

    if data.teacher_id is not None:
        if data.teacher_id:
            teacher = store.teachers.get(data.teacher_id)
            if not teacher or not teacher.get("is_active", True):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Teacher not found",
                )
        entry["teacher_id"] = data.teacher_id or None

    if data.room is not None:
        entry["room"] = data.room
    if data.start_time is not None:
        entry["start_time"] = data.start_time
    if data.end_time is not None:
        entry["end_time"] = data.end_time
    if data.is_break is not None:
        entry["is_break"] = data.is_break

    entry["updated_at"] = now

    return get_entry_response(entry)


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entry(
    entry_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete a timetable entry."""
    entry = store.timetable_entries.get(entry_id)
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entry not found",
        )

    del store.timetable_entries[entry_id]

    return None
