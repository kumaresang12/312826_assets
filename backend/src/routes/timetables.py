"""Timetable routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import get_current_user, require_admin
from src.schemas.timetable import (
    TimetableCreate,
    TimetableUpdate,
    TimetableOut,
    TimetableSlot,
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


def get_teacher_name(teacher_id: str) -> str:
    """Get teacher name by ID."""
    teacher = DB["teachers"].get(teacher_id)
    return teacher["name"] if teacher else "Unknown"


def enrich_slot(slot: dict) -> TimetableSlot:
    """Enrich slot with names."""
    return TimetableSlot(
        day=slot["day"],
        start_time=slot["start_time"],
        end_time=slot["end_time"],
        subject_id=slot["subject_id"],
        teacher_id=slot["teacher_id"],
        subject_name=get_subject_name(slot["subject_id"]),
        teacher_name=get_teacher_name(slot["teacher_id"]),
    )


def timetable_to_out(timetable: dict) -> TimetableOut:
    """Convert timetable dict to TimetableOut schema."""
    return TimetableOut(
        id=timetable["id"],
        class_id=timetable["class_id"],
        class_name=get_class_name(timetable["class_id"]),
        section=timetable["section"],
        slots=[enrich_slot(s) for s in timetable.get("slots", [])],
    )


@router.get("", response_model=list[TimetableOut])
async def list_timetables(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """List all timetables."""
    timetables = list(DB["timetables"].values())

    if class_id:
        timetables = [t for t in timetables if t["class_id"] == class_id]

    if section:
        timetables = [t for t in timetables if t["section"] == section]

    return [timetable_to_out(t) for t in timetables]


@router.post("", response_model=TimetableOut, status_code=status.HTTP_201_CREATED)
async def create_timetable(
    data: TimetableCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new timetable."""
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

    # Check for existing timetable
    for t in DB["timetables"].values():
        if t["class_id"] == data.class_id and t["section"] == data.section:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Timetable already exists for this class/section",
            )

    # Validate slots
    for slot in data.slots:
        if slot.subject_id not in DB["subjects"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Subject {slot.subject_id} not found",
            )
        if slot.teacher_id not in DB["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Teacher {slot.teacher_id} not found",
            )

    timetable_id = str(uuid4())
    timetable = {
        "id": timetable_id,
        "class_id": data.class_id,
        "section": data.section,
        "slots": [
            {
                "day": s.day,
                "start_time": s.start_time,
                "end_time": s.end_time,
                "subject_id": s.subject_id,
                "teacher_id": s.teacher_id,
            }
            for s in data.slots
        ],
    }
    DB["timetables"][timetable_id] = timetable

    return timetable_to_out(timetable)


@router.get("/class/{class_id}", response_model=list[TimetableOut])
async def get_class_timetables(
    class_id: str,
    section: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get timetables for a specific class."""
    if class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    timetables = [t for t in DB["timetables"].values() if t["class_id"] == class_id]

    if section:
        timetables = [t for t in timetables if t["section"] == section]

    return [timetable_to_out(t) for t in timetables]


@router.get("/teacher/{teacher_id}", response_model=list[TimetableSlot])
async def get_teacher_timetable(
    teacher_id: str,
    day: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get timetable slots for a specific teacher."""
    if teacher_id not in DB["teachers"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )

    slots = []
    for timetable in DB["timetables"].values():
        for slot in timetable.get("slots", []):
            if slot["teacher_id"] == teacher_id:
                if day is None or slot["day"] == day:
                    enriched = enrich_slot(slot)
                    slots.append(enriched)

    # Sort by day and start time
    day_order = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
    slots.sort(key=lambda s: (day_order.index(s.day) if s.day in day_order else 6, s.start_time))

    return slots


@router.get("/{timetable_id}", response_model=TimetableOut)
async def get_timetable(
    timetable_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific timetable."""
    timetable = DB["timetables"].get(timetable_id)
    if not timetable:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found",
        )

    return timetable_to_out(timetable)


@router.put("/{timetable_id}", response_model=TimetableOut)
async def update_timetable(
    timetable_id: str,
    data: TimetableUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a timetable."""
    timetable = DB["timetables"].get(timetable_id)
    if not timetable:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found",
        )

    if data.slots is not None:
        # Validate slots
        for slot in data.slots:
            if slot.subject_id not in DB["subjects"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Subject {slot.subject_id} not found",
                )
            if slot.teacher_id not in DB["teachers"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Teacher {slot.teacher_id} not found",
                )

        timetable["slots"] = [
            {
                "day": s.day,
                "start_time": s.start_time,
                "end_time": s.end_time,
                "subject_id": s.subject_id,
                "teacher_id": s.teacher_id,
            }
            for s in data.slots
        ]

    return timetable_to_out(timetable)


@router.delete("/{timetable_id}")
async def delete_timetable(
    timetable_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete a timetable."""
    timetable = DB["timetables"].get(timetable_id)
    if not timetable:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found",
        )

    del DB["timetables"][timetable_id]
    return {"message": "Timetable deleted successfully"}
