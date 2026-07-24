"""Teachers router with CRUD and assignment management endpoints."""

from datetime import datetime, date
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.teachers.schemas import (
    TeacherCreate,
    TeacherUpdate,
    TeacherResponse,
    TeacherListResponse,
    TeacherAssignment,
    TeacherAssignmentsUpdate,
)
from src.auth.utils import hash_password
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/teachers", tags=["Teachers"])


def get_teacher_assignments(teacher_id: str) -> list:
    """Get all assignments for a teacher."""
    assignments = []
    for assignment in store.teacher_assignments.values():
        if assignment["teacher_id"] == teacher_id:
            assignments.append(
                TeacherAssignment(
                    class_id=assignment["class_id"],
                    section_id=assignment["section_id"],
                    subject_id=assignment["subject_id"],
                )
            )
    return assignments


def get_teacher_response(teacher: dict) -> TeacherResponse:
    """Convert teacher dict to TeacherResponse."""
    user = store.users.get(teacher["user_id"], {})

    return TeacherResponse(
        id=teacher["id"],
        user_id=teacher["user_id"],
        email=user.get("email", ""),
        first_name=user.get("first_name", ""),
        last_name=user.get("last_name", ""),
        employee_id=teacher["employee_id"],
        joining_date=date.fromisoformat(teacher["joining_date"]),
        phone=user.get("phone"),
        qualification=teacher.get("qualification"),
        specialization=teacher.get("specialization"),
        assignments=get_teacher_assignments(teacher["id"]),
        is_active=teacher.get("is_active", True),
        created_at=datetime.fromisoformat(teacher["created_at"]),
    )


@router.get("", response_model=TeacherListResponse)
async def list_teachers(
    search: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """List all teachers."""
    teachers = []
    for teacher in store.teachers.values():
        if not teacher.get("is_active", True):
            continue

        user = store.users.get(teacher["user_id"], {})
        if search:
            search_lower = search.lower()
            full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".lower()
            if (
                search_lower not in full_name
                and search_lower not in teacher.get("employee_id", "").lower()
            ):
                continue

        teachers.append(teacher)

    # Sort by employee ID
    teachers.sort(key=lambda t: t.get("employee_id", ""))

    return TeacherListResponse(
        items=[get_teacher_response(t) for t in teachers],
        total=len(teachers),
    )


@router.get("/{teacher_id}", response_model=TeacherResponse)
async def get_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_admin),
):
    """Get teacher by ID."""
    teacher = store.teachers.get(teacher_id)
    if not teacher or not teacher.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )
    return get_teacher_response(teacher)


@router.post("", response_model=TeacherResponse, status_code=status.HTTP_201_CREATED)
async def create_teacher(
    data: TeacherCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new teacher."""
    # Check if email exists
    for user in store.users.values():
        if user["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

    # Check employee ID uniqueness
    for teacher in store.teachers.values():
        if teacher["employee_id"] == data.employee_id and teacher.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Employee ID already exists",
            )

    now = datetime.utcnow().isoformat()

    # Create user
    user_id = store.generate_id()
    store.users[user_id] = {
        "id": user_id,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "role": "teacher",
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create teacher
    teacher_id = store.generate_id()
    store.teachers[teacher_id] = {
        "id": teacher_id,
        "user_id": user_id,
        "employee_id": data.employee_id,
        "joining_date": data.joining_date.isoformat(),
        "qualification": data.qualification,
        "specialization": data.specialization,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    return get_teacher_response(store.teachers[teacher_id])


@router.put("/{teacher_id}", response_model=TeacherResponse)
async def update_teacher(
    teacher_id: str,
    data: TeacherUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a teacher."""
    teacher = store.teachers.get(teacher_id)
    if not teacher or not teacher.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )

    user = store.users.get(teacher["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    now = datetime.utcnow().isoformat()

    # Update user fields
    if data.first_name is not None:
        user["first_name"] = data.first_name
    if data.last_name is not None:
        user["last_name"] = data.last_name
    if data.phone is not None:
        user["phone"] = data.phone
    user["updated_at"] = now

    # Update teacher fields
    if data.employee_id is not None:
        # Check uniqueness
        for t in store.teachers.values():
            if (
                t["id"] != teacher_id
                and t["employee_id"] == data.employee_id
                and t.get("is_active", True)
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Employee ID already exists",
                )
        teacher["employee_id"] = data.employee_id

    if data.qualification is not None:
        teacher["qualification"] = data.qualification
    if data.specialization is not None:
        teacher["specialization"] = data.specialization

    teacher["updated_at"] = now

    return get_teacher_response(teacher)


@router.delete("/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_admin),
):
    """Soft-delete a teacher."""
    teacher = store.teachers.get(teacher_id)
    if not teacher or not teacher.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )

    teacher["is_active"] = False
    teacher["updated_at"] = datetime.utcnow().isoformat()

    # Deactivate user
    user = store.users.get(teacher["user_id"])
    if user:
        user["is_active"] = False
        user["updated_at"] = datetime.utcnow().isoformat()

    return None


@router.put("/{teacher_id}/assignments", response_model=TeacherResponse)
async def update_assignments(
    teacher_id: str,
    data: TeacherAssignmentsUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update teacher's class/subject assignments."""
    teacher = store.teachers.get(teacher_id)
    if not teacher or not teacher.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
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

    # Remove existing assignments for this teacher
    to_remove = [
        aid
        for aid, assignment in store.teacher_assignments.items()
        if assignment["teacher_id"] == teacher_id
    ]
    for aid in to_remove:
        del store.teacher_assignments[aid]

    # Add new assignments
    for assignment in data.assignments:
        # Validate class
        if assignment.class_id not in store.classes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Class {assignment.class_id} not found",
            )

        # Validate section
        section = store.sections.get(assignment.section_id)
        if not section or section["class_id"] != assignment.class_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Section {assignment.section_id} not found or doesn't belong to the class",
            )

        # Validate subject
        if assignment.subject_id not in store.subjects:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Subject {assignment.subject_id} not found",
            )

        assignment_id = store.generate_id()
        store.teacher_assignments[assignment_id] = {
            "id": assignment_id,
            "teacher_id": teacher_id,
            "class_id": assignment.class_id,
            "section_id": assignment.section_id,
            "subject_id": assignment.subject_id,
            "academic_year_id": academic_year["id"],
            "created_at": now,
        }

    teacher["updated_at"] = now

    return get_teacher_response(teacher)
