"""Timetable routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status

from src.schemas.timetable import TimetableCreate, TimetableUpdate, TimetableOut, TimetableSlot
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import require_admin, get_current_user

router = APIRouter(prefix="/api/timetables", tags=["timetables"])


def _get_timetable_out(timetable: dict) -> TimetableOut:
    """Convert timetable dict to TimetableOut."""
    class_data = DB["classes"].get(timetable["class_id"], {})
    
    return TimetableOut(
        id=timetable["id"],
        class_id=timetable["class_id"],
        class_name=class_data.get("name", "Unknown"),
        section=timetable["section"],
        slots=[TimetableSlot(**s) for s in timetable.get("slots", [])],
    )


@router.get("", response_model=list[TimetableOut])
def list_timetables(
    current_user: dict = Depends(get_current_user),
) -> list[TimetableOut]:
    """List all timetables."""
    return [_get_timetable_out(t) for t in DB["timetables"].values()]


@router.post("", response_model=TimetableOut, status_code=status.HTTP_201_CREATED)
def create_timetable(
    data: TimetableCreate,
    current_user: dict = Depends(require_admin),
) -> TimetableOut:
    """Create a new timetable."""
    # Check if class exists
    if data.class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found",
        )
    
    # Check if timetable already exists for this class/section
    for tt in DB["timetables"].values():
        if tt["class_id"] == data.class_id and tt["section"] == data.section:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Timetable already exists for this class/section",
            )
    
    timetable_id = str(uuid4())
    
    timetable = {
        "id": timetable_id,
        "class_id": data.class_id,
        "section": data.section,
        "slots": [s.model_dump() for s in data.slots],
    }
    DB["timetables"][timetable_id] = timetable
    
    return _get_timetable_out(timetable)


@router.get("/{timetable_id}", response_model=TimetableOut)
def get_timetable(
    timetable_id: str,
    current_user: dict = Depends(get_current_user),
) -> TimetableOut:
    """Get a specific timetable by ID."""
    timetable = DB["timetables"].get(timetable_id)
    if not timetable:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found",
        )
    return _get_timetable_out(timetable)


@router.put("/{timetable_id}", response_model=TimetableOut)
def update_timetable(
    timetable_id: str,
    data: TimetableUpdate,
    current_user: dict = Depends(require_admin),
) -> TimetableOut:
    """Update a timetable."""
    timetable = DB["timetables"].get(timetable_id)
    if not timetable:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found",
        )
    
    if data.slots is not None:
        timetable["slots"] = [s.model_dump() for s in data.slots]
    
    return _get_timetable_out(timetable)


@router.delete("/{timetable_id}", response_model=MessageResponse)
def delete_timetable(
    timetable_id: str,
    current_user: dict = Depends(require_admin),
) -> MessageResponse:
    """Delete a timetable."""
    if timetable_id not in DB["timetables"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable not found",
        )
    
    del DB["timetables"][timetable_id]
    
    return MessageResponse(message="Timetable deleted successfully")


@router.get("/class/{class_id}", response_model=list[TimetableOut])
def get_timetables_by_class(
    class_id: str,
    current_user: dict = Depends(get_current_user),
) -> list[TimetableOut]:
    """Get timetables for a specific class."""
    if class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )
    
    timetables = [
        t for t in DB["timetables"].values()
        if t["class_id"] == class_id
    ]
    
    return [_get_timetable_out(t) for t in timetables]


@router.get("/teacher/{teacher_id}", response_model=list[TimetableOut])
def get_timetables_by_teacher(
    teacher_id: str,
    current_user: dict = Depends(get_current_user),
) -> list[TimetableOut]:
    """Get timetables for a specific teacher."""
    if teacher_id not in DB["teachers"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )
    
    timetables = []
    for tt in DB["timetables"].values():
        has_teacher_slots = any(
            s["teacher_id"] == teacher_id for s in tt.get("slots", [])
        )
        if has_teacher_slots:
            timetables.append(tt)
    
    return [_get_timetable_out(t) for t in timetables]
