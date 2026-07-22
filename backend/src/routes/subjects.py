"""Subject routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.subject import SubjectCreate, SubjectUpdate, SubjectOut
from src.services.core import DB
from src.deps import get_current_user, require_admin

router = APIRouter()


def get_assigned_teachers(subject_id: str) -> list[str]:
    """Get list of teacher names assigned to a subject."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        return []
    
    teacher_names = []
    for teacher_id in subject.get("assigned_teachers", []):
        teacher = DB["teachers"].get(teacher_id)
        if teacher:
            teacher_names.append(teacher["name"])
    
    return teacher_names


def subject_to_out(subject: dict) -> SubjectOut:
    """Convert subject dict to SubjectOut schema."""
    return SubjectOut(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        assigned_classes=subject["assigned_classes"],
        assigned_teachers=get_assigned_teachers(subject["id"]),
        weekly_periods=subject["weekly_periods"]
    )


@router.get("", response_model=list[SubjectOut])
async def list_subjects(
    class_id: str | None = Query(None),
    user: dict = Depends(get_current_user)
):
    """List all subjects."""
    subjects = list(DB["subjects"].values())
    
    # Filter by class
    if class_id:
        subjects = [s for s in subjects if class_id in s["assigned_classes"]]
    
    # Sort by name
    subjects.sort(key=lambda s: s["name"])
    
    return [subject_to_out(s) for s in subjects]


@router.post("", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
async def create_subject(
    data: SubjectCreate,
    user: dict = Depends(require_admin)
):
    """Create a new subject."""
    # Check code uniqueness
    for s in DB["subjects"].values():
        if s["code"] == data.code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject code already exists"
            )
    
    # Validate assigned classes
    for class_id in data.assigned_classes:
        if class_id not in DB["classes"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Class {class_id} not found"
            )
    
    subject_id = str(uuid4())
    
    subject = {
        "id": subject_id,
        "name": data.name,
        "code": data.code,
        "assigned_classes": data.assigned_classes,
        "assigned_teachers": [],
        "weekly_periods": data.weekly_periods,
    }
    
    DB["subjects"][subject_id] = subject
    
    return subject_to_out(subject)


@router.get("/{subject_id}", response_model=SubjectOut)
async def get_subject(
    subject_id: str,
    user: dict = Depends(get_current_user)
):
    """Get a specific subject by ID."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    return subject_to_out(subject)


@router.put("/{subject_id}", response_model=SubjectOut)
async def update_subject(
    subject_id: str,
    data: SubjectUpdate,
    user: dict = Depends(require_admin)
):
    """Update a subject."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    if data.name is not None:
        subject["name"] = data.name
    
    if data.code is not None:
        # Check code uniqueness
        for s in DB["subjects"].values():
            if s["code"] == data.code and s["id"] != subject_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Subject code already exists"
                )
        subject["code"] = data.code
    
    if data.assigned_classes is not None:
        # Validate assigned classes
        for class_id in data.assigned_classes:
            if class_id not in DB["classes"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Class {class_id} not found"
                )
        subject["assigned_classes"] = data.assigned_classes
    
    if data.weekly_periods is not None:
        subject["weekly_periods"] = data.weekly_periods
    
    return subject_to_out(subject)


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subject(
    subject_id: str,
    user: dict = Depends(require_admin)
):
    """Delete a subject."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Remove subject from teacher assignments
    for teacher in DB["teachers"].values():
        if subject_id in teacher.get("assigned_subjects", []):
            teacher["assigned_subjects"].remove(subject_id)
    
    del DB["subjects"][subject_id]
