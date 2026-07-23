from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.timetable import TimetableEntryCreate, TimetableEntryUpdate, TimetableEntryResponse, DayOfWeek
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


def get_timetable_response(entry: dict) -> TimetableEntryResponse:
    """Helper to build TimetableEntryResponse."""
    subject = store["subjects"].get(entry["subject_id"], {})
    teacher = store["teachers"].get(entry["teacher_id"], {})
    
    return TimetableEntryResponse(
        id=entry["id"],
        class_id=entry["class_id"],
        section_id=entry["section_id"],
        subject_id=entry["subject_id"],
        subject_name=subject.get("name", "Unknown"),
        teacher_id=entry["teacher_id"],
        teacher_name=f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}".strip() or "Unknown",
        day_of_week=entry["day_of_week"],
        period_number=entry["period_number"],
        start_time=entry["start_time"],
        end_time=entry["end_time"],
        created_at=entry["created_at"],
        updated_at=entry["updated_at"]
    )


@router.get("/", response_model=List[TimetableEntryResponse])
async def list_timetables(
    class_id: Optional[str] = None,
    section_id: Optional[str] = None,
    teacher_id: Optional[str] = None,
    day_of_week: Optional[int] = None,
    current_user: dict = Depends(get_current_user)
):
    """List timetable entries with filters."""
    entries = list(store["timetables"].values())
    
    if class_id:
        entries = [e for e in entries if e["class_id"] == class_id]
    if section_id:
        entries = [e for e in entries if e["section_id"] == section_id]
    if teacher_id:
        entries = [e for e in entries if e["teacher_id"] == teacher_id]
    if day_of_week is not None:
        entries = [e for e in entries if e["day_of_week"] == day_of_week]
    
    # Sort by day and period
    entries.sort(key=lambda x: (x["day_of_week"], x["period_number"]))
    
    return [get_timetable_response(e) for e in entries]


@router.post("/", response_model=TimetableEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_timetable_entry(
    entry_data: TimetableEntryCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new timetable entry."""
    # Validate class
    if entry_data.class_id not in store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found"
        )
    
    # Validate section
    section = store["sections"].get(entry_data.section_id)
    if not section or section["class_id"] != entry_data.class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section for the class"
        )
    
    # Validate subject
    if entry_data.subject_id not in store["subjects"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Subject not found"
        )
    
    # Validate teacher
    if entry_data.teacher_id not in store["teachers"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Teacher not found"
        )
    
    # Check for conflicts
    for e in store["timetables"].values():
        # Same class/section, same day, same period
        if (e["class_id"] == entry_data.class_id 
            and e["section_id"] == entry_data.section_id
            and e["day_of_week"] == entry_data.day_of_week
            and e["period_number"] == entry_data.period_number):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Slot already occupied for this class/section"
            )
        
        # Same teacher, same day, same time
        if (e["teacher_id"] == entry_data.teacher_id
            and e["day_of_week"] == entry_data.day_of_week
            and e["start_time"] == entry_data.start_time):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher already assigned to another class at this time"
            )
    
    now = datetime.utcnow().isoformat()
    entry_id = generate_id()
    
    entry = {
        "id": entry_id,
        "class_id": entry_data.class_id,
        "section_id": entry_data.section_id,
        "subject_id": entry_data.subject_id,
        "teacher_id": entry_data.teacher_id,
        "day_of_week": entry_data.day_of_week,
        "period_number": entry_data.period_number,
        "start_time": entry_data.start_time,
        "end_time": entry_data.end_time,
        "created_at": now,
        "updated_at": now,
    }
    
    store["timetables"][entry_id] = entry
    
    return get_timetable_response(entry)


@router.get("/{entry_id}", response_model=TimetableEntryResponse)
async def get_timetable_entry(
    entry_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a timetable entry by ID."""
    entry = store["timetables"].get(entry_id)
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable entry not found"
        )
    
    return get_timetable_response(entry)


@router.put("/{entry_id}", response_model=TimetableEntryResponse)
async def update_timetable_entry(
    entry_id: str,
    entry_data: TimetableEntryUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a timetable entry."""
    entry = store["timetables"].get(entry_id)
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable entry not found"
        )
    
    # Validate subject if being updated
    if entry_data.subject_id:
        if entry_data.subject_id not in store["subjects"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject not found"
            )
        entry["subject_id"] = entry_data.subject_id
    
    # Validate teacher if being updated
    if entry_data.teacher_id:
        if entry_data.teacher_id not in store["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found"
            )
        entry["teacher_id"] = entry_data.teacher_id
    
    if entry_data.start_time is not None:
        entry["start_time"] = entry_data.start_time
    if entry_data.end_time is not None:
        entry["end_time"] = entry_data.end_time
    
    entry["updated_at"] = datetime.utcnow().isoformat()
    
    return get_timetable_response(entry)


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_timetable_entry(
    entry_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete a timetable entry."""
    if entry_id not in store["timetables"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timetable entry not found"
        )
    
    del store["timetables"][entry_id]
    return None


@router.get("/class/{class_id}", response_model=List[TimetableEntryResponse])
async def get_class_timetable(
    class_id: str,
    section_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get timetable for a class."""
    if class_id not in store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    entries = [e for e in store["timetables"].values() if e["class_id"] == class_id]
    
    if section_id:
        entries = [e for e in entries if e["section_id"] == section_id]
    
    entries.sort(key=lambda x: (x["day_of_week"], x["period_number"]))
    
    return [get_timetable_response(e) for e in entries]


@router.get("/teacher/{teacher_id}", response_model=List[TimetableEntryResponse])
async def get_teacher_timetable(
    teacher_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get timetable for a teacher."""
    if teacher_id not in store["teachers"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    entries = [e for e in store["timetables"].values() if e["teacher_id"] == teacher_id]
    entries.sort(key=lambda x: (x["day_of_week"], x["period_number"]))
    
    return [get_timetable_response(e) for e in entries]


@router.get("/today", response_model=List[TimetableEntryResponse])
async def get_today_timetable(
    class_id: Optional[str] = None,
    section_id: Optional[str] = None,
    teacher_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get today's timetable entries."""
    today = date.today().weekday()  # 0 = Monday
    
    entries = [e for e in store["timetables"].values() if e["day_of_week"] == today]
    
    if class_id:
        entries = [e for e in entries if e["class_id"] == class_id]
    if section_id:
        entries = [e for e in entries if e["section_id"] == section_id]
    if teacher_id:
        entries = [e for e in entries if e["teacher_id"] == teacher_id]
    
    # For current user (teacher/student), filter by their class/teacher
    if current_user["role"] == "TEACHER" and not teacher_id:
        ref_id = current_user.get("reference_id")
        if ref_id:
            entries = [e for e in entries if e["teacher_id"] == ref_id]
    elif current_user["role"] == "STUDENT":
        ref_id = current_user.get("reference_id")
        student = store["students"].get(ref_id)
        if student:
            entries = [e for e in entries if e["class_id"] == student["class_id"] and e["section_id"] == student["section_id"]]
    
    entries.sort(key=lambda x: x["period_number"])
    
    return [get_timetable_response(e) for e in entries]
