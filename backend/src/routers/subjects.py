"""Subject routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status

from src.schemas.subject import SubjectCreate, SubjectUpdate, SubjectOut
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/subjects", tags=["subjects"])


def _get_subject_out(subject: dict) -> SubjectOut:
    """Convert subject dict to SubjectOut."""
    # Get assigned teacher names
    assigned_teachers = []
    for teacher in DB["teachers"].values():
        if subject["id"] in teacher.get("assigned_subjects", []):
            assigned_teachers.append(teacher["name"])
    
    return SubjectOut(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        assigned_classes=subject.get("assigned_classes", []),
        assigned_teachers=assigned_teachers,
        weekly_periods=subject.get("weekly_periods", 1),
    )


@router.get("", response_model=list[SubjectOut])
def list_subjects(
    current_user: dict = Depends(require_admin_or_teacher),
) -> list[SubjectOut]:
    """List all subjects."""
    return [_get_subject_out(s) for s in DB["subjects"].values()]


@router.post("", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
def create_subject(
    data: SubjectCreate,
    current_user: dict = Depends(require_admin),
) -> SubjectOut:
    """Create a new subject."""
    # Check if code is unique
    for s in DB["subjects"].values():
        if s["code"] == data.code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject code already exists",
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
    
    return _get_subject_out(subject)


@router.get("/{subject_id}", response_model=SubjectOut)
def get_subject(
    subject_id: str,
    current_user: dict = Depends(require_admin_or_teacher),
) -> SubjectOut:
    """Get a specific subject by ID."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )
    return _get_subject_out(subject)


@router.put("/{subject_id}", response_model=SubjectOut)
def update_subject(
    subject_id: str,
    data: SubjectUpdate,
    current_user: dict = Depends(require_admin),
) -> SubjectOut:
    """Update a subject."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )
    
    if data.name is not None:
        subject["name"] = data.name
    
    if data.code is not None:
        # Check if code is already taken
        for s in DB["subjects"].values():
            if s["code"] == data.code and s["id"] != subject_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Subject code already in use",
                )
        subject["code"] = data.code
    
    if data.assigned_classes is not None:
        subject["assigned_classes"] = data.assigned_classes
    
    if data.weekly_periods is not None:
        subject["weekly_periods"] = data.weekly_periods
    
    return _get_subject_out(subject)


@router.delete("/{subject_id}", response_model=MessageResponse)
def delete_subject(
    subject_id: str,
    current_user: dict = Depends(require_admin),
) -> MessageResponse:
    """Delete a subject."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )
    
    # Remove from teacher assignments
    for teacher in DB["teachers"].values():
        if subject_id in teacher.get("assigned_subjects", []):
            teacher["assigned_subjects"].remove(subject_id)
    
    del DB["subjects"][subject_id]
    
    return MessageResponse(message="Subject deleted successfully")
