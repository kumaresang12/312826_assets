"""Parent management routes."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    MessageResponse,
    PaginatedResponse,
    ParentCreate,
    ParentResponse,
    ParentUpdate,
    StudentResponse,
)
from src.routes.auth import get_current_user, require_roles, _hash_password
from src.services.core import _store, _indexes, _add_to_index

router = APIRouter()


def _get_parent_response(parent: dict) -> ParentResponse:
    """Convert parent dict to response model."""
    children = []
    for child_id in parent.get("children_ids", []):
        student = _store["students"].get(child_id)
        if student:
            children.append({
                "id": child_id,
                "name": student["name"],
                "class_id": student["class_id"],
                "section_id": student["section_id"],
            })
    
    return ParentResponse(
        id=parent["id"],
        user_id=parent["user_id"],
        name=parent["name"],
        email=parent["email"],
        phone=parent.get("phone"),
        relationship=parent.get("relationship"),
        children=children,
        status=parent["status"],
    )


@router.get("", response_model=PaginatedResponse)
async def list_parents(
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin")),
):
    """List all parents."""
    parents = list(_store["parents"].values())
    
    if search:
        search_lower = search.lower()
        parents = [p for p in parents if search_lower in p["name"].lower() or search_lower in p["email"].lower()]
    
    parents.sort(key=lambda x: x["name"])
    
    total = len(parents)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = parents[start:end]
    
    items = [_get_parent_response(p) for p in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=ParentResponse, status_code=status.HTTP_201_CREATED)
async def create_parent(
    data: ParentCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new parent."""
    # Check for duplicate email
    for u in _store["users"].values():
        if u["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists"
            )
    
    # Validate children IDs
    if data.children_ids:
        for child_id in data.children_ids:
            if child_id not in _store["students"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid student ID: {child_id}"
                )
    
    now = datetime.utcnow()
    parent_id = f"par_{uuid.uuid4().hex[:12]}"
    user_id = f"usr_{uuid.uuid4().hex[:12]}"
    
    # Create user account
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "name": data.name,
        "role": "parent",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    
    # Create parent record
    parent = {
        "id": parent_id,
        "user_id": user_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "relationship": data.relationship,
        "status": "active",
        "children_ids": data.children_ids or [],
    }
    _store["parents"][parent_id] = parent
    
    # Update indexes
    for child_id in parent["children_ids"]:
        _add_to_index("children_by_parent", parent_id, child_id)
    
    return _get_parent_response(parent)


@router.get("/{parent_id}", response_model=ParentResponse)
async def get_parent(
    parent_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific parent."""
    parent = _store["parents"].get(parent_id)
    if not parent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found"
        )
    
    # Parents can only view themselves unless admin
    if current_user["role"] == "parent" and parent["user_id"] != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot view other parents"
        )
    
    return _get_parent_response(parent)


@router.put("/{parent_id}", response_model=ParentResponse)
async def update_parent(
    parent_id: str,
    data: ParentUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a parent."""
    parent = _store["parents"].get(parent_id)
    if not parent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found"
        )
    
    # Check for duplicate email
    if data.email and data.email != parent["email"]:
        for u in _store["users"].values():
            if u["email"] == data.email:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already exists"
                )
    
    if data.name:
        parent["name"] = data.name
        user = _store["users"].get(parent["user_id"])
        if user:
            user["name"] = data.name
            user["updated_at"] = datetime.utcnow()
    if data.email:
        parent["email"] = data.email
        user = _store["users"].get(parent["user_id"])
        if user:
            user["email"] = data.email
            user["updated_at"] = datetime.utcnow()
    if data.phone is not None:
        parent["phone"] = data.phone
    if data.relationship is not None:
        parent["relationship"] = data.relationship
    
    return _get_parent_response(parent)


@router.get("/{parent_id}/children", response_model=list)
async def get_parent_children(
    parent_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a parent's children."""
    parent = _store["parents"].get(parent_id)
    if not parent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent not found"
        )
    
    # Parents can only view their own children unless admin
    if current_user["role"] == "parent" and parent["user_id"] != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot view other parent's children"
        )
    
    children = []
    for child_id in parent.get("children_ids", []):
        student = _store["students"].get(child_id)
        if student:
            class_obj = _store["classes"].get(student["class_id"], {})
            section_obj = _store["sections"].get(student["section_id"], {})
            children.append({
                "id": student["id"],
                "name": student["name"],
                "class_id": student["class_id"],
                "class_name": class_obj.get("name"),
                "section_id": student["section_id"],
                "section_name": section_obj.get("name"),
                "admission_number": student["admission_number"],
                "roll_number": student.get("roll_number"),
            })
    
    return children
