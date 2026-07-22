"""Timetable routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.timetable import TimetableCreate, TimetableOut, TimetableSlot
from src.services.core import DB
from src.deps import get_current_user, require_admin

router = APIRouter()


def get_class_name(class_id: str) -> str:
    """Get class name from class ID."""
    cls = DB["classes"].get(class_id)
    return cls["name"] if cls else "Unknown"


def timetable_to_out(timetable: dict) -> TimetableOut:
    """Convert timetable dict to TimetableOut schema."""
    return TimetableOut(
        id=timetable["id"],
        class_id=timetable["class_id"],
        class_name=get_class_name(timetable["class_id"]),
        section=timetable["section"],
        slots=[
            TimetableSlot(
                day=s["day"],
                start_time=s["start_time"],
                end_time=s["end_time"],
                subject_id=s["subject_id"],
                teacher_id=s["teacher_id"]
            ) for s in timetable["slots"]
        ]
    )


@router.get("", response_model=list[TimetableOut])
async def list_timetables(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    user: dict = Depends(get_current_user)
):
    """List timetables with optional filtering."""
    timetables = list(DB["timetables"].values())
    
    # Filter by class
    if class_id:
        timetables = [t for t in timetables if t["class_id"] == class_id]
    
    # Filter by section
    if section:
        timetables = [t for t in timetables if t["section"] == section]
    
    return [timetable_to_out(t) for t in timetables]


@router.post("", response_model=TimetableOut, status_code=status.HTTP_201_CREATED)
async def create_timetable(
    data: TimetableCreate,
    user: dict = Depends(require_admin)
):
    """Create a new timetable."""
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
    
    # Check for existing timetable
    for t in DB["timetables"].values():
        if t["class_id"] == data.class_id and t["section"] == data.section:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Timetable already exists for this class/section"
            )
    
    # Validate slots
    for slot in data.slots:
        # Validate subject
        if slot.subject_id not in DB["subjects"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Subject {slot.subject_id} not found"
            )
        
        # Validate teacher
        if slot.teacher_id not in DB["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Teacher {slot.teacher_id} not found"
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
                "teacher_id": s.teacher_id
            } for s in data.slots
        ]
    }
    
    DB["timetables"][timetable_id] = timetable
    
    return timetable_to_out(timetable)


@router.get("/class/{class_id}", response_model=list[TimetableOut])
async def get_class_timetables(
    class_id: str,
    user: dict = Depends(get_current_user)
):
    """Get timetables for a class."""
    cls = DB["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    timetables = [t for t in DB["timetables"].values() if t["class_id"] == class_id]
    return [timetable_to_out(t) for t in timetables]


@router.get("/teacher/{teacher_id}", response_model=list[TimetableOut])
async def get_teacher_timetables(
    teacher_id: str,
    user: dict = Depends(get_current_user)
):
    """Get timetables for a teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Find all timetables that have slots with this teacher
    teacher_timetables = []
    for timetable in DB["timetables"].values():
        teacher_slots = [s for s in timetable["slots"] if s["teacher_id"] == teacher_id]
        if teacher_slots:
            # Create a copy with only the teacher's slots
            filtered_timetable = {
                **timetable,
                "slots": teacher_slots
            }
            teacher_timetables.append(timetable_to_out(filtered_timetable))
    
    return teacher_timetables


@router.get("/{timetable_id}", response_model=TimetableOut)
async def get_timetable(
    timetable_id: str,
    user: dict = Depends(get_current_user)
):
    """Get a specific timetable."""
    timetable = DB["timetables"].get(timetable_id)
    if not timetable:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found"
        )
    
    return timetable_to_out(timetable)


@router.put("/{timetable_id}", response_model=TimetableOut)
async def update_timetable(
    timetable_id: str,
    data: TimetableCreate,
    user: dict = Depends(require_admin)
):
    """Update a timetable."""
    timetable = DB["timetables"].get(timetable_id)
    if not timetable:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found"
        )
    
    # Validate slots
    for slot in data.slots:
        # Validate subject
        if slot.subject_id not in DB["subjects"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Subject {slot.subject_id} not found"
            )
        
        # Validate teacher
        if slot.teacher_id not in DB["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Teacher {slot.teacher_id} not found"
            )
    
    timetable["slots"] = [
        {
            "day": s.day,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "subject_id": s.subject_id,
            "teacher_id": s.teacher_id
        } for s in data.slots
    ]
    
    return timetable_to_out(timetable)
