"""Subjects router with CRUD and assignment endpoints."""

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.subjects.schemas import (
    SubjectCreate,
    SubjectUpdate,
    SubjectResponse,
    SubjectListResponse,
    SubjectAssignRequest,
)
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/subjects", tags=["Subjects"])


def get_subject_response(subject: dict) -> SubjectResponse:
    """Convert subject dict to SubjectResponse."""
    return SubjectResponse(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        type=subject["type"],
        is_active=subject.get("is_active", True),
        created_at=datetime.fromisoformat(subject["created_at"]),
    )


@router.get("", response_model=SubjectListResponse)
async def list_subjects(
    search: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """List all subjects."""
    subjects = []
    for subject in store.subjects.values():
        if not subject.get("is_active", True):
            continue

        if type and subject.get("type") != type:
            continue

        if search:
            search_lower = search.lower()
            if (
                search_lower not in subject.get("name", "").lower()
                and search_lower not in subject.get("code", "").lower()
            ):
                continue

        subjects.append(subject)

    # Sort by name
    subjects.sort(key=lambda s: s.get("name", ""))

    return SubjectListResponse(
        items=[get_subject_response(s) for s in subjects],
        total=len(subjects),
    )


@router.get("/{subject_id}", response_model=SubjectResponse)
async def get_subject(
    subject_id: str,
    current_user: dict = Depends(require_admin),
):
    """Get subject by ID."""
    subject = store.subjects.get(subject_id)
    if not subject or not subject.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )
    return get_subject_response(subject)


@router.post("", response_model=SubjectResponse, status_code=status.HTTP_201_CREATED)
async def create_subject(
    data: SubjectCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new subject."""
    # Check for duplicate code
    for subject in store.subjects.values():
        if subject["code"] == data.code and subject.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject code already exists",
            )

    now = datetime.utcnow().isoformat()

    subject_id = store.generate_id()
    store.subjects[subject_id] = {
        "id": subject_id,
        "name": data.name,
        "code": data.code,
        "type": data.type.value,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    return get_subject_response(store.subjects[subject_id])


@router.put("/{subject_id}", response_model=SubjectResponse)
async def update_subject(
    subject_id: str,
    data: SubjectUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a subject."""
    subject = store.subjects.get(subject_id)
    if not subject or not subject.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )

    now = datetime.utcnow().isoformat()

    if data.name is not None:
        subject["name"] = data.name

    if data.code is not None:
        # Check for duplicate
        for s in store.subjects.values():
            if (
                s["id"] != subject_id
                and s["code"] == data.code
                and s.get("is_active", True)
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Subject code already exists",
                )
        subject["code"] = data.code

    if data.type is not None:
        subject["type"] = data.type.value

    subject["updated_at"] = now

    return get_subject_response(subject)


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subject(
    subject_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete a subject."""
    subject = store.subjects.get(subject_id)
    if not subject or not subject.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )

    subject["is_active"] = False
    subject["updated_at"] = datetime.utcnow().isoformat()

    return None


@router.post("/{subject_id}/assign", status_code=status.HTTP_200_OK)
async def assign_subject(
    subject_id: str,
    data: SubjectAssignRequest,
    current_user: dict = Depends(require_admin),
):
    """Assign subject to class/section with a teacher."""
    subject = store.subjects.get(subject_id)
    if not subject or not subject.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )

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

    # Validate teacher
    teacher = store.teachers.get(data.teacher_id)
    if not teacher or not teacher.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Teacher not found",
        )

    # Get current academic year
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active academic year",
        )

    now = datetime.utcnow().isoformat()

    # Check if assignment already exists
    for assignment in store.teacher_assignments.values():
        if (
            assignment["class_id"] == data.class_id
            and assignment["section_id"] == data.section_id
            and assignment["subject_id"] == subject_id
        ):
            # Update existing assignment
            assignment["teacher_id"] = data.teacher_id
            return {"message": "Assignment updated successfully"}

    # Create new assignment
    assignment_id = store.generate_id()
    store.teacher_assignments[assignment_id] = {
        "id": assignment_id,
        "teacher_id": data.teacher_id,
        "class_id": data.class_id,
        "section_id": data.section_id,
        "subject_id": subject_id,
        "academic_year_id": academic_year["id"],
        "created_at": now,
    }

    return {"message": "Subject assigned successfully"}
