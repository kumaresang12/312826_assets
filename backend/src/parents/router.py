"""Parents router with CRUD and student linking endpoints."""

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.parents.schemas import (
    ParentCreate,
    ParentUpdate,
    ParentResponse,
    ParentListResponse,
    LinkStudentRequest,
    LinkedStudent,
)
from src.auth.utils import hash_password
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/parents", tags=["Parents"])


def get_linked_students(parent_id: str) -> list:
    """Get all students linked to a parent."""
    linked = []
    for link in store.parent_students.values():
        if link["parent_id"] == parent_id:
            student = store.students.get(link["student_id"])
            if student and not student.get("is_archived"):
                user = store.users.get(student["user_id"], {})
                linked.append(
                    LinkedStudent(
                        student_id=link["student_id"],
                        student_name=f"{user.get('first_name', '')} {user.get('last_name', '')}",
                        is_primary=link.get("is_primary", False),
                    )
                )
    return linked


def get_parent_response(parent: dict) -> ParentResponse:
    """Convert parent dict to ParentResponse."""
    user = store.users.get(parent["user_id"], {})

    return ParentResponse(
        id=parent["id"],
        user_id=parent["user_id"],
        email=user.get("email", ""),
        first_name=user.get("first_name", ""),
        last_name=user.get("last_name", ""),
        relationship=parent["relationship"],
        phone=user.get("phone"),
        occupation=parent.get("occupation"),
        linked_students=get_linked_students(parent["id"]),
        is_active=parent.get("is_active", True),
        created_at=datetime.fromisoformat(parent["created_at"]),
    )


@router.get("", response_model=ParentListResponse)
async def list_parents(
    search: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """List all parents."""
    parents = []
    for parent in store.parents.values():
        if not parent.get("is_active", True):
            continue

        user = store.users.get(parent["user_id"], {})
        if search:
            search_lower = search.lower()
            full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".lower()
            if search_lower not in full_name and search_lower not in user.get("email", "").lower():
                continue

        parents.append(parent)

    # Sort by name
    parents.sort(
        key=lambda p: f"{store.users.get(p['user_id'], {}).get('first_name', '')} {store.users.get(p['user_id'], {}).get('last_name', '')}"
    )

    return ParentListResponse(
        items=[get_parent_response(p) for p in parents],
        total=len(parents),
    )


@router.get("/{parent_id}", response_model=ParentResponse)
async def get_parent(
    parent_id: str,
    current_user: dict = Depends(require_admin),
):
    """Get parent by ID."""
    parent = store.parents.get(parent_id)
    if not parent or not parent.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found",
        )
    return get_parent_response(parent)


@router.post("", response_model=ParentResponse, status_code=status.HTTP_201_CREATED)
async def create_parent(
    data: ParentCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new parent."""
    # Check if email exists
    for user in store.users.values():
        if user["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

    now = datetime.utcnow().isoformat()

    # Create user
    user_id = store.generate_id()
    store.users[user_id] = {
        "id": user_id,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "role": "parent",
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

    # Create parent
    parent_id = store.generate_id()
    store.parents[parent_id] = {
        "id": parent_id,
        "user_id": user_id,
        "relationship": data.relationship.value,
        "occupation": data.occupation,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    return get_parent_response(store.parents[parent_id])


@router.put("/{parent_id}", response_model=ParentResponse)
async def update_parent(
    parent_id: str,
    data: ParentUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a parent."""
    parent = store.parents.get(parent_id)
    if not parent or not parent.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found",
        )

    user = store.users.get(parent["user_id"])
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

    # Update parent fields
    if data.relationship is not None:
        parent["relationship"] = data.relationship.value
    if data.occupation is not None:
        parent["occupation"] = data.occupation

    parent["updated_at"] = now

    return get_parent_response(parent)


@router.delete("/{parent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_parent(
    parent_id: str,
    current_user: dict = Depends(require_admin),
):
    """Soft-delete a parent."""
    parent = store.parents.get(parent_id)
    if not parent or not parent.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found",
        )

    parent["is_active"] = False
    parent["updated_at"] = datetime.utcnow().isoformat()

    # Deactivate user
    user = store.users.get(parent["user_id"])
    if user:
        user["is_active"] = False
        user["updated_at"] = datetime.utcnow().isoformat()

    return None


@router.post("/{parent_id}/link-student", response_model=ParentResponse)
async def link_student(
    parent_id: str,
    data: LinkStudentRequest,
    current_user: dict = Depends(require_admin),
):
    """Link a parent to a student."""
    parent = store.parents.get(parent_id)
    if not parent or not parent.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found",
        )

    student = store.students.get(data.student_id)
    if not student or student.get("is_archived"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Check if link already exists
    for link in store.parent_students.values():
        if link["parent_id"] == parent_id and link["student_id"] == data.student_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student already linked to this parent",
            )

    now = datetime.utcnow().isoformat()

    # If setting as primary, unset other primary links for this parent
    if data.is_primary:
        for link in store.parent_students.values():
            if link["parent_id"] == parent_id:
                link["is_primary"] = False

    link_id = store.generate_id()
    store.parent_students[link_id] = {
        "id": link_id,
        "parent_id": parent_id,
        "student_id": data.student_id,
        "is_primary": data.is_primary,
        "created_at": now,
    }

    return get_parent_response(parent)


@router.delete("/{parent_id}/unlink-student/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unlink_student(
    parent_id: str,
    student_id: str,
    current_user: dict = Depends(require_admin),
):
    """Unlink a parent from a student."""
    parent = store.parents.get(parent_id)
    if not parent or not parent.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found",
        )

    # Find and remove the link
    link_to_remove = None
    for link_id, link in store.parent_students.items():
        if link["parent_id"] == parent_id and link["student_id"] == student_id:
            link_to_remove = link_id
            break

    if not link_to_remove:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Link not found",
        )

    del store.parent_students[link_to_remove]

    return None
