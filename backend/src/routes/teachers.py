"""Teacher management routes."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    MessageResponse,
    PaginatedResponse,
    TeacherCreate,
    TeacherResponse,
    TeacherUpdate,
)
from src.routes.auth import get_current_user, require_roles, _hash_password
from src.services.core import _store

router = APIRouter()


def _get_teacher_response(teacher: dict) -> TeacherResponse:
    """Convert teacher dict to response model."""
    return TeacherResponse(
        id=teacher["id"],
        user_id=teacher["user_id"],
        name=teacher["name"],
        email=teacher["email"],
        phone=teacher.get("phone"),
        department=teacher.get("department"),
        assigned_classes=teacher.get("assigned_classes", []),
        assigned_subjects=teacher.get("assigned_subjects", []),
        submission_percentage=None,  # Would calculate from attendance records
        status=teacher["status"],
    )


@router.get("", response_model=PaginatedResponse)
async def list_teachers(
    department: str | None = Query(None),
    status: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin")),
):
    """List all teachers."""
    teachers = list(_store["teachers"].values())
    
    if department:
        teachers = [t for t in teachers if t.get("department") == department]
    if status:
        teachers = [t for t in teachers if t["status"] == status]
    if search:
        search_lower = search.lower()
        teachers = [t for t in teachers if search_lower in t["name"].lower() or search_lower in t["email"].lower()]
    
    teachers.sort(key=lambda x: x["name"])
    
    total = len(teachers)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = teachers[start:end]
    
    items = [_get_teacher_response(t) for t in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=TeacherResponse, status_code=status.HTTP_201_CREATED)
async def create_teacher(
    data: TeacherCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new teacher."""
    # Check for duplicate email
    for u in _store["users"].values():
        if u["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists"
            )
    
    now = datetime.utcnow()
    teacher_id = f"tch_{uuid.uuid4().hex[:12]}"
    user_id = f"usr_{uuid.uuid4().hex[:12]}"
    
    # Create user account
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.initial_password),
        "name": data.name,
        "role": "teacher",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    
    # Create teacher record
    teacher = {
        "id": teacher_id,
        "user_id": user_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "department": data.department,
        "status": "active",
        "assigned_classes": [],
        "assigned_subjects": [],
    }
    _store["teachers"][teacher_id] = teacher
    
    return _get_teacher_response(teacher)


@router.get("/{teacher_id}", response_model=TeacherResponse)
async def get_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Get a specific teacher."""
    teacher = _store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Teachers can only view themselves unless admin
    if current_user["role"] == "teacher" and teacher["user_id"] != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot view other teachers"
        )
    
    return _get_teacher_response(teacher)


@router.put("/{teacher_id}", response_model=TeacherResponse)
async def update_teacher(
    teacher_id: str,
    data: TeacherUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a teacher."""
    teacher = _store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Check for duplicate email
    if data.email and data.email != teacher["email"]:
        for u in _store["users"].values():
            if u["email"] == data.email:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already exists"
                )
    
    if data.name:
        teacher["name"] = data.name
        user = _store["users"].get(teacher["user_id"])
        if user:
            user["name"] = data.name
            user["updated_at"] = datetime.utcnow()
    if data.email:
        teacher["email"] = data.email
        user = _store["users"].get(teacher["user_id"])
        if user:
            user["email"] = data.email
            user["updated_at"] = datetime.utcnow()
    if data.phone is not None:
        teacher["phone"] = data.phone
    if data.department is not None:
        teacher["department"] = data.department
    if data.status:
        teacher["status"] = data.status.value
        user = _store["users"].get(teacher["user_id"])
        if user:
            user["status"] = data.status.value
            user["updated_at"] = datetime.utcnow()
    
    return _get_teacher_response(teacher)


@router.delete("/{teacher_id}", response_model=MessageResponse)
async def delete_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a teacher."""
    teacher = _store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    del _store["teachers"][teacher_id]
    if teacher["user_id"] in _store["users"]:
        del _store["users"][teacher["user_id"]]
    
    return MessageResponse(message="Teacher deleted successfully")


@router.post("/{teacher_id}/reset-password", response_model=MessageResponse)
async def reset_teacher_password(
    teacher_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Reset a teacher's password to default."""
    teacher = _store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    user = _store["users"].get(teacher["user_id"])
    if user:
        user["password_hash"] = _hash_password("teacher123")
        user["updated_at"] = datetime.utcnow()
    
    return MessageResponse(message="Password reset successfully")
