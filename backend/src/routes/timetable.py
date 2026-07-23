"""Timetable management routes."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    MessageResponse,
    PaginatedResponse,
    PeriodConfig,
    PeriodConfigResponse,
    TimetableEntryCreate,
    TimetableEntryResponse,
    TimetableEntryUpdate,
)
from src.routes.auth import get_current_user, require_roles
from src.services.core import _store, _indexes, _add_to_index, _remove_from_index

router = APIRouter()


def _get_timetable_response(entry: dict) -> TimetableEntryResponse:
    """Convert timetable entry dict to response model."""
    class_obj = _store["classes"].get(entry["class_id"], {})
    section_obj = _store["sections"].get(entry["section_id"], {})
    subject = _store["subjects"].get(entry["subject_id"], {})
    teacher = _store["teachers"].get(entry["teacher_id"], {})
    
    # Get period config for times
    start_time = end_time = None
    for pc in _store["period_config"].values():
        if pc["period_number"] == entry["period_number"]:
            start_time = pc["start_time"]
            end_time = pc["end_time"]
            break
    
    return TimetableEntryResponse(
        id=entry["id"],
        class_id=entry["class_id"],
        section_id=entry["section_id"],
        subject_id=entry["subject_id"],
        teacher_id=entry["teacher_id"],
        day_of_week=entry["day_of_week"],
        period_number=entry["period_number"],
        subject_name=subject.get("name", "Unknown"),
        teacher_name=teacher.get("name", "Unknown"),
        class_name=class_obj.get("name"),
        section_name=section_obj.get("name"),
        start_time=start_time,
        end_time=end_time,
    )


@router.get("", response_model=PaginatedResponse)
async def list_timetable_entries(
    class_id: str | None = Query(None),
    section_id: str | None = Query(None),
    teacher_id: str | None = Query(None),
    day_of_week: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    """List timetable entries."""
    entries = list(_store["timetable_entries"].values())
    
    if class_id:
        entries = [e for e in entries if e["class_id"] == class_id]
    if section_id:
        entries = [e for e in entries if e["section_id"] == section_id]
    if teacher_id:
        entries = [e for e in entries if e["teacher_id"] == teacher_id]
    if day_of_week:
        entries = [e for e in entries if e["day_of_week"] == day_of_week]
    
    # Sort by day and period
    day_order = {"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5}
    entries.sort(key=lambda x: (day_order.get(x["day_of_week"], 99), x["period_number"]))
    
    total = len(entries)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = entries[start:end]
    
    items = [_get_timetable_response(e) for e in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=TimetableEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_timetable_entry(
    data: TimetableEntryCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new timetable entry."""
    # Validate references
    if data.class_id not in _store["classes"]:
        raise HTTPException(status_code=400, detail="Invalid class ID")
    if data.section_id not in _store["sections"]:
        raise HTTPException(status_code=400, detail="Invalid section ID")
    if data.subject_id not in _store["subjects"]:
        raise HTTPException(status_code=400, detail="Invalid subject ID")
    if data.teacher_id not in _store["teachers"]:
        raise HTTPException(status_code=400, detail="Invalid teacher ID")
    
    # Check for conflicts
    for entry in _store["timetable_entries"].values():
        if (entry["class_id"] == data.class_id and 
            entry["section_id"] == data.section_id and
            entry["day_of_week"] == data.day_of_week.value and 
            entry["period_number"] == data.period_number):
            raise HTTPException(
                status_code=400, 
                detail="Slot already occupied for this class/section"
            )
        if (entry["teacher_id"] == data.teacher_id and 
            entry["day_of_week"] == data.day_of_week.value and 
            entry["period_number"] == data.period_number):
            raise HTTPException(
                status_code=400, 
                detail="Teacher already has a class at this time"
            )
    
    entry_id = f"tt_{uuid.uuid4().hex[:12]}"
    
    entry = {
        "id": entry_id,
        "class_id": data.class_id,
        "section_id": data.section_id,
        "subject_id": data.subject_id,
        "teacher_id": data.teacher_id,
        "day_of_week": data.day_of_week.value,
        "period_number": data.period_number,
    }
    _store["timetable_entries"][entry_id] = entry
    
    _add_to_index("timetable_by_class", f"{data.class_id}-{data.section_id}", entry_id)
    _add_to_index("timetable_by_teacher", data.teacher_id, entry_id)
    
    return _get_timetable_response(entry)


@router.get("/periods", response_model=list[PeriodConfigResponse])
async def get_period_config(
    current_user: dict = Depends(get_current_user),
):
    """Get period configuration."""
    periods = list(_store["period_config"].values())
    periods.sort(key=lambda x: x["period_number"])
    
    return [
        PeriodConfigResponse(
            id=p["id"],
            period_number=p["period_number"],
            start_time=p["start_time"],
            end_time=p["end_time"],
            period_type=p["period_type"],
        )
        for p in periods
    ]


@router.post("/periods", response_model=PeriodConfigResponse, status_code=status.HTTP_201_CREATED)
async def create_period_config(
    data: PeriodConfig,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new period configuration."""
    # Check for duplicate period number
    for pc in _store["period_config"].values():
        if pc["period_number"] == data.period_number:
            raise HTTPException(
                status_code=400,
                detail="Period number already exists"
            )
    
    period_id = f"prd_{uuid.uuid4().hex[:12]}"
    
    period = {
        "id": period_id,
        "period_number": data.period_number,
        "start_time": data.start_time,
        "end_time": data.end_time,
        "period_type": data.period_type.value,
    }
    _store["period_config"][period_id] = period
    
    return PeriodConfigResponse(
        id=period["id"],
        period_number=period["period_number"],
        start_time=period["start_time"],
        end_time=period["end_time"],
        period_type=period["period_type"],
    )


@router.get("/class/{class_id}", response_model=list[TimetableEntryResponse])
async def get_class_timetable(
    class_id: str,
    section_id: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get timetable for a class."""
    if class_id not in _store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    entries = [e for e in _store["timetable_entries"].values() if e["class_id"] == class_id]
    
    if section_id:
        entries = [e for e in entries if e["section_id"] == section_id]
    
    # Sort by day and period
    day_order = {"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5}
    entries.sort(key=lambda x: (day_order.get(x["day_of_week"], 99), x["period_number"]))
    
    return [_get_timetable_response(e) for e in entries]


@router.get("/teacher/{teacher_id}", response_model=list[TimetableEntryResponse])
async def get_teacher_timetable(
    teacher_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get timetable for a teacher."""
    if teacher_id not in _store["teachers"]:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    entry_ids = _indexes.get("timetable_by_teacher", {}).get(teacher_id, [])
    entries = [_store["timetable_entries"][eid] for eid in entry_ids if eid in _store["timetable_entries"]]
    
    # Sort by day and period
    day_order = {"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5}
    entries.sort(key=lambda x: (day_order.get(x["day_of_week"], 99), x["period_number"]))
    
    return [_get_timetable_response(e) for e in entries]


@router.get("/{entry_id}", response_model=TimetableEntryResponse)
async def get_timetable_entry(
    entry_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific timetable entry."""
    entry = _store["timetable_entries"].get(entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Timetable entry not found")
    
    return _get_timetable_response(entry)


@router.put("/{entry_id}", response_model=TimetableEntryResponse)
async def update_timetable_entry(
    entry_id: str,
    data: TimetableEntryUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a timetable entry."""
    entry = _store["timetable_entries"].get(entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Timetable entry not found")
    
    if data.subject_id:
        if data.subject_id not in _store["subjects"]:
            raise HTTPException(status_code=400, detail="Invalid subject ID")
        entry["subject_id"] = data.subject_id
    
    if data.teacher_id:
        if data.teacher_id not in _store["teachers"]:
            raise HTTPException(status_code=400, detail="Invalid teacher ID")
        
        # Check for teacher conflict
        for e in _store["timetable_entries"].values():
            if (e["id"] != entry_id and
                e["teacher_id"] == data.teacher_id and 
                e["day_of_week"] == entry["day_of_week"] and 
                e["period_number"] == entry["period_number"]):
                raise HTTPException(
                    status_code=400, 
                    detail="Teacher already has a class at this time"
                )
        
        # Update index
        old_teacher_id = entry["teacher_id"]
        _remove_from_index("timetable_by_teacher", old_teacher_id, entry_id)
        _add_to_index("timetable_by_teacher", data.teacher_id, entry_id)
        
        entry["teacher_id"] = data.teacher_id
    
    return _get_timetable_response(entry)


@router.delete("/{entry_id}", response_model=MessageResponse)
async def delete_timetable_entry(
    entry_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a timetable entry."""
    entry = _store["timetable_entries"].get(entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Timetable entry not found")
    
    # Remove from indexes
    _remove_from_index("timetable_by_class", f"{entry['class_id']}-{entry['section_id']}", entry_id)
    _remove_from_index("timetable_by_teacher", entry["teacher_id"], entry_id)
    
    del _store["timetable_entries"][entry_id]
    
    return MessageResponse(message="Timetable entry deleted successfully")
