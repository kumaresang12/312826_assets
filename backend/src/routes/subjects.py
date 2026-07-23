"""Subject routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import require_admin, get_current_user
from src.schemas.subject import SubjectCreate, SubjectUpdate, SubjectOut

router = APIRouter()


def subject_to_out(subject: dict) -> SubjectOut:
    """Convert subject dict to SubjectOut schema."""
    return SubjectOut(
        id=subject["id"],
        name=subject["name"],
        code=subject["code"],
        assigned_classes=subject.get("assigned_classes", []),
        assigned_teachers=subject.get("assigned_teachers", []),
        weekly_periods=subject.get("weekly_periods", 1),
    )


@router.get("", response_model=list[SubjectOut])
async def list_subjects(
    class_id: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """List all subjects."""
    subjects = list(DB["subjects"].values())

    # Filter by class
    if class_id:
        subjects = [
            s for s in subjects
            if class_id in s.get("assigned_classes", [])
        ]

    # Sort by name
    subjects.sort(key=lambda s: s["name"])

    return [subject_to_out(s) for s in subjects]


@router.post("", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
async def create_subject(
    data: SubjectCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new subject."""
    # Check for duplicate subject code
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
        "status": "active",
    }
    DB["subjects"][subject_id] = subject

    return subject_to_out(subject)


@router.get("/{subject_id}", response_model=SubjectOut)
async def get_subject(
    subject_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific subject."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )

    return subject_to_out(subject)


@router.put("/{subject_id}", response_model=SubjectOut)
async def update_subject(
    subject_id: str,
    data: SubjectUpdate,
    current_user: dict = Depends(require_admin),
):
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
        # Check for duplicate code
        for s in DB["subjects"].values():
            if s["code"] == data.code and s["id"] != subject_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Subject code already exists",
                )
        subject["code"] = data.code

    if data.assigned_classes is not None:
        subject["assigned_classes"] = data.assigned_classes

    if data.assigned_teachers is not None:
        subject["assigned_teachers"] = data.assigned_teachers

    if data.weekly_periods is not None:
        subject["weekly_periods"] = data.weekly_periods

    return subject_to_out(subject)


@router.delete("/{subject_id}")
async def delete_subject(
    subject_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete a subject."""
    subject = DB["subjects"].get(subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )

    del DB["subjects"][subject_id]
    return {"message": "Subject deleted successfully"}
