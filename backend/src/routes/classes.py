"""Class and Section management routes."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    ClassCreate,
    ClassResponse,
    ClassUpdate,
    MessageResponse,
    PaginatedResponse,
    SectionCreate,
    SectionResponse,
    SectionUpdate,
)
from src.routes.auth import require_roles
from src.services.core import _store, _indexes

router = APIRouter()


def _get_section_response(section: dict) -> SectionResponse:
    """Convert section dict to response model."""
    # Count students in section
    student_ids = _indexes.get("students_by_section", {}).get(section["id"], [])
    student_count = len(student_ids)
    
    # Get class teacher name
    teacher_name = None
    if section.get("class_teacher_id"):
        teacher = _store["teachers"].get(section["class_teacher_id"])
        if teacher:
            teacher_name = teacher["name"]
    
    return SectionResponse(
        id=section["id"],
        class_id=section["class_id"],
        name=section["name"],
        capacity=section.get("capacity"),
        class_teacher_id=section.get("class_teacher_id"),
        student_count=student_count,
        class_teacher_name=teacher_name,
    )


def _get_class_response(cls: dict) -> ClassResponse:
    """Convert class dict to response model."""
    # Get all sections for this class
    sections = [s for s in _store["sections"].values() if s["class_id"] == cls["id"]]
    section_responses = [_get_section_response(s) for s in sections]
    
    # Count total students
    total_students = sum(s.student_count for s in section_responses)
    
    return ClassResponse(
        id=cls["id"],
        name=cls["name"],
        academic_year=cls["academic_year"],
        status=cls["status"],
        sections=section_responses,
        total_students=total_students,
    )


@router.get("", response_model=PaginatedResponse)
async def list_classes(
    academic_year: str | None = Query(None),
    status: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """List all classes."""
    classes = list(_store["classes"].values())
    
    if academic_year:
        classes = [c for c in classes if c["academic_year"] == academic_year]
    if status:
        classes = [c for c in classes if c["status"] == status]
    if search:
        search_lower = search.lower()
        classes = [c for c in classes if search_lower in c["name"].lower()]
    
    classes.sort(key=lambda x: x["name"])
    
    total = len(classes)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = classes[start:end]
    
    items = [_get_class_response(c) for c in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
async def create_class(
    data: ClassCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new class."""
    class_id = f"cls_{uuid.uuid4().hex[:12]}"
    
    cls = {
        "id": class_id,
        "name": data.name,
        "academic_year": data.academic_year,
        "status": data.status.value,
    }
    _store["classes"][class_id] = cls
    
    # Create sections if provided
    if data.sections:
        for sec_data in data.sections:
            section_id = f"sec_{uuid.uuid4().hex[:12]}"
            section = {
                "id": section_id,
                "class_id": class_id,
                "name": sec_data.name,
                "capacity": sec_data.capacity,
                "class_teacher_id": sec_data.class_teacher_id,
            }
            _store["sections"][section_id] = section
    
    return _get_class_response(cls)


@router.get("/{class_id}", response_model=ClassResponse)
async def get_class(
    class_id: str,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Get a specific class."""
    cls = _store["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    return _get_class_response(cls)


@router.put("/{class_id}", response_model=ClassResponse)
async def update_class(
    class_id: str,
    data: ClassUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a class."""
    cls = _store["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    if data.name:
        cls["name"] = data.name
    if data.academic_year:
        cls["academic_year"] = data.academic_year
    if data.status:
        cls["status"] = data.status.value
    
    return _get_class_response(cls)


@router.delete("/{class_id}", response_model=MessageResponse)
async def delete_class(
    class_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a class and its sections."""
    cls = _store["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Check if class has students
    student_ids = _indexes.get("students_by_class", {}).get(class_id, [])
    if student_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete class with students"
        )
    
    # Delete sections
    sections_to_delete = [s_id for s_id, s in _store["sections"].items() if s["class_id"] == class_id]
    for section_id in sections_to_delete:
        del _store["sections"][section_id]
    
    del _store["classes"][class_id]
    
    return MessageResponse(message="Class deleted successfully")


@router.post("/{class_id}/sections", response_model=SectionResponse, status_code=status.HTTP_201_CREATED)
async def create_section(
    class_id: str,
    data: SectionCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Add a section to a class."""
    cls = _store["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Validate class teacher
    if data.class_teacher_id and data.class_teacher_id not in _store["teachers"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid class teacher ID"
        )
    
    section_id = f"sec_{uuid.uuid4().hex[:12]}"
    section = {
        "id": section_id,
        "class_id": class_id,
        "name": data.name,
        "capacity": data.capacity,
        "class_teacher_id": data.class_teacher_id,
    }
    _store["sections"][section_id] = section
    
    return _get_section_response(section)


@router.put("/{class_id}/sections/{section_id}", response_model=SectionResponse)
async def update_section(
    class_id: str,
    section_id: str,
    data: SectionUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a section."""
    section = _store["sections"].get(section_id)
    if not section or section["class_id"] != class_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found"
        )
    
    if data.name:
        section["name"] = data.name
    if data.capacity is not None:
        section["capacity"] = data.capacity
    if data.class_teacher_id is not None:
        if data.class_teacher_id and data.class_teacher_id not in _store["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid class teacher ID"
            )
        section["class_teacher_id"] = data.class_teacher_id
    
    return _get_section_response(section)


@router.delete("/{class_id}/sections/{section_id}", response_model=MessageResponse)
async def delete_section(
    class_id: str,
    section_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a section."""
    section = _store["sections"].get(section_id)
    if not section or section["class_id"] != class_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found"
        )
    
    # Check if section has students
    student_ids = _indexes.get("students_by_section", {}).get(section_id, [])
    if student_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete section with students"
        )
    
    del _store["sections"][section_id]
    
    return MessageResponse(message="Section deleted successfully")
