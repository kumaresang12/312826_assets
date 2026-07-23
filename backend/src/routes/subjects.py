"""Subject management routes."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    AssignTeacherRequest,
    MessageResponse,
    PaginatedResponse,
    SubjectCreate,
    SubjectResponse,
    SubjectUpdate,
)
from src.routes.auth import require_roles
from src.services.core import _store

router = APIRouter()


def _get_subject_response(subject: dict) -> SubjectResponse:
    """Convert subject dict to response model."""
    # Get assigned classes and teachers from subject_assignments
    assigned_classes = []
    assigned_teachers = []
    
    for key, teacher_id in _store["subject_assignments"].items():
        parts = key.split("-")
        if len(parts) >= 3 and parts[2] == subject["id"]:
            class_id = parts[0]
            section_id = parts[1]
            
            if class_id not in assigned_classes:
                assigned_classes.append(class_id)
            
            teacher = _store["teachers"].get(teacher_id)
            assigned_teachers.append({
                "class_id": class_id,
                "section_id": section_id,
                "teacher_id": teacher_id,
                "teacher_name": teacher["name"] if teacher else "Unknown",
            })
    
    return SubjectResponse(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        description=subject.get("description"),
        weekly_periods=subject.get("weekly_periods"),
        assigned_classes=assigned_classes,
        assigned_teachers=assigned_teachers,
    )


@router.get("", response_model=PaginatedResponse)
async def list_subjects(
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """List all subjects."""
    subjects = list(_store["subjects"].values())
    
    if search:
        search_lower = search.lower()
        subjects = [s for s in subjects if 
                   search_lower in s["name"].lower() or 
                   search_lower in s["code"].lower()]
    
    subjects.sort(key=lambda x: x["name"])
    
    total = len(subjects)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = subjects[start:end]
    
    items = [_get_subject_response(s) for s in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=SubjectResponse, status_code=status.HTTP_201_CREATED)
async def create_subject(
    data: SubjectCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new subject."""
    # Check for duplicate code
    for s in _store["subjects"].values():
        if s["code"] == data.code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject code already exists"
            )
    
    subject_id = f"sub_{uuid.uuid4().hex[:12]}"
    
    subject = {
        "id": subject_id,
        "name": data.name,
        "code": data.code,
        "description": data.description,
        "weekly_periods": data.weekly_periods,
    }
    _store["subjects"][subject_id] = subject
    
    return _get_subject_response(subject)


@router.get("/{subject_id}", response_model=SubjectResponse)
async def get_subject(
    subject_id: str,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Get a specific subject."""
    subject = _store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    return _get_subject_response(subject)


@router.put("/{subject_id}", response_model=SubjectResponse)
async def update_subject(
    subject_id: str,
    data: SubjectUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a subject."""
    subject = _store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Check for duplicate code
    if data.code and data.code != subject["code"]:
        for s in _store["subjects"].values():
            if s["code"] == data.code:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Subject code already exists"
                )
    
    if data.name:
        subject["name"] = data.name
    if data.code:
        subject["code"] = data.code
    if data.description is not None:
        subject["description"] = data.description
    if data.weekly_periods is not None:
        subject["weekly_periods"] = data.weekly_periods
    
    return _get_subject_response(subject)


@router.delete("/{subject_id}", response_model=MessageResponse)
async def delete_subject(
    subject_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a subject."""
    subject = _store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Remove subject assignments
    keys_to_delete = [k for k in _store["subject_assignments"] if subject_id in k]
    for key in keys_to_delete:
        del _store["subject_assignments"][key]
    
    del _store["subjects"][subject_id]
    
    return MessageResponse(message="Subject deleted successfully")


@router.post("/{subject_id}/assign-teacher", response_model=SubjectResponse)
async def assign_teacher_to_subject(
    subject_id: str,
    data: AssignTeacherRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    """Assign a teacher to teach a subject for a class/section."""
    subject = _store["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Validate class, section, teacher
    if data.class_id not in _store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid class ID"
        )
    if data.section_id not in _store["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section ID"
        )
    if data.teacher_id not in _store["teachers"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid teacher ID"
        )
    
    # Create assignment
    assignment_key = f"{data.class_id}-{data.section_id}-{subject_id}"
    _store["subject_assignments"][assignment_key] = data.teacher_id
    
    # Update teacher's assigned classes and subjects
    teacher = _store["teachers"][data.teacher_id]
    if data.class_id not in teacher.get("assigned_classes", []):
        teacher.setdefault("assigned_classes", []).append(data.class_id)
    if subject_id not in teacher.get("assigned_subjects", []):
        teacher.setdefault("assigned_subjects", []).append(subject_id)
    
    return _get_subject_response(subject)
