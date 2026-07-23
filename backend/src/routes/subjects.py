from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query
from pydantic import BaseModel

from src.schemas.subject import SubjectCreate, SubjectUpdate, SubjectResponse, TeacherAssignment
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


class TeacherAssignmentRequest(BaseModel):
    assignments: List[TeacherAssignment]


@router.get("/", response_model=List[SubjectResponse])
async def list_subjects(
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List all subjects."""
    subjects = list(store["subjects"].values())
    
    if search:
        search_lower = search.lower()
        subjects = [
            s for s in subjects
            if search_lower in s["name"].lower() or search_lower in s["code"].lower()
        ]
    
    # Sort by name
    subjects.sort(key=lambda x: x["name"])
    
    return [
        SubjectResponse(
            id=s["id"],
            name=s["name"],
            code=s["code"],
            description=s.get("description"),
            weekly_periods=s["weekly_periods"],
            created_at=s["created_at"],
            updated_at=s["updated_at"]
        )
        for s in subjects
    ]


@router.post("/", response_model=SubjectResponse, status_code=status.HTTP_201_CREATED)
async def create_subject(
    subject_data: SubjectCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new subject."""
    # Check for duplicate code
    for s in store["subjects"].values():
        if s["code"].upper() == subject_data.code.upper():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject with this code already exists"
            )
    
    now = datetime.utcnow().isoformat()
    subject_id = generate_id()
    
    subject = {
        "id": subject_id,
        "name": subject_data.name,
        "code": subject_data.code.upper(),
        "description": subject_data.description,
        "weekly_periods": subject_data.weekly_periods,
        "created_at": now,
        "updated_at": now,
    }
    
    store["subjects"][subject_id] = subject
    
    return SubjectResponse(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        description=subject.get("description"),
        weekly_periods=subject["weekly_periods"],
        created_at=subject["created_at"],
        updated_at=subject["updated_at"]
    )


@router.get("/{subject_id}", response_model=SubjectResponse)
async def get_subject(
    subject_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a subject by ID."""
    subject = store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    return SubjectResponse(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        description=subject.get("description"),
        weekly_periods=subject["weekly_periods"],
        created_at=subject["created_at"],
        updated_at=subject["updated_at"]
    )


@router.put("/{subject_id}", response_model=SubjectResponse)
async def update_subject(
    subject_id: str,
    subject_data: SubjectUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a subject."""
    subject = store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Check code uniqueness if being updated
    if subject_data.code:
        for s in store["subjects"].values():
            if s["id"] != subject_id and s["code"].upper() == subject_data.code.upper():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Subject with this code already exists"
                )
        subject["code"] = subject_data.code.upper()
    
    if subject_data.name is not None:
        subject["name"] = subject_data.name
    if subject_data.description is not None:
        subject["description"] = subject_data.description
    if subject_data.weekly_periods is not None:
        subject["weekly_periods"] = subject_data.weekly_periods
    
    subject["updated_at"] = datetime.utcnow().isoformat()
    
    return SubjectResponse(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        description=subject.get("description"),
        weekly_periods=subject["weekly_periods"],
        created_at=subject["created_at"],
        updated_at=subject["updated_at"]
    )


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subject(
    subject_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete a subject."""
    subject = store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Check if subject is used in timetable
    timetable_entries = [
        t for t in store["timetables"].values()
        if t["subject_id"] == subject_id
    ]
    if timetable_entries:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete subject that is used in timetable"
        )
    
    del store["subjects"][subject_id]
    return None


@router.post("/{subject_id}/teachers")
async def assign_teachers_to_subject(
    subject_id: str,
    request: TeacherAssignmentRequest,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Assign teachers to teach a subject for specific classes/sections."""
    subject = store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    created = []
    for assignment in request.assignments:
        # Validate teacher
        if assignment.teacher_id not in store["teachers"]:
            continue
        
        # Validate class
        if assignment.class_id not in store["classes"]:
            continue
        
        # Validate section
        section = store["sections"].get(assignment.section_id)
        if not section or section["class_id"] != assignment.class_id:
            continue
        
        # Create teacher assignment
        assign_id = generate_id()
        store["teacher_assignments"][assign_id] = {
            "id": assign_id,
            "teacher_id": assignment.teacher_id,
            "subject_id": subject_id,
            "class_id": assignment.class_id,
            "section_id": assignment.section_id,
            "created_at": datetime.utcnow().isoformat(),
        }
        created.append(assign_id)
    
    return {
        "message": f"Created {len(created)} teacher assignments",
        "assignment_ids": created
    }
