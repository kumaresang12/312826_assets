from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.section import SectionCreate, SectionUpdate, SectionResponse
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


def get_section_response(section: dict) -> SectionResponse:
    """Helper to build SectionResponse with computed fields."""
    student_count = len([
        s for s in store["students"].values()
        if s["section_id"] == section["id"] and s["status"] == "ACTIVE"
    ])
    
    teacher_name = None
    if section.get("class_teacher_id"):
        teacher = store["teachers"].get(section["class_teacher_id"])
        if teacher:
            teacher_name = f"{teacher['first_name']} {teacher['last_name']}"
    
    return SectionResponse(
        id=section["id"],
        class_id=section["class_id"],
        name=section["name"],
        class_teacher_id=section.get("class_teacher_id"),
        class_teacher_name=teacher_name,
        student_count=student_count,
        created_at=section["created_at"],
        updated_at=section["updated_at"]
    )


@router.get("/", response_model=List[SectionResponse])
async def list_sections(
    class_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List all sections, optionally filtered by class."""
    sections = list(store["sections"].values())
    
    if class_id:
        sections = [s for s in sections if s["class_id"] == class_id]
    
    # Sort by class and section name
    sections.sort(key=lambda x: (x["class_id"], x["name"]))
    
    return [get_section_response(s) for s in sections]


@router.post("/", response_model=SectionResponse, status_code=status.HTTP_201_CREATED)
async def create_section(
    section_data: SectionCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new section."""
    # Validate class exists
    if section_data.class_id not in store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found"
        )
    
    # Check for duplicate section name in same class
    for s in store["sections"].values():
        if s["class_id"] == section_data.class_id and s["name"] == section_data.name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Section with this name already exists in the class"
            )
    
    # Validate class teacher if provided
    if section_data.class_teacher_id:
        if section_data.class_teacher_id not in store["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found"
            )
    
    now = datetime.utcnow().isoformat()
    section_id = generate_id()
    
    section = {
        "id": section_id,
        "class_id": section_data.class_id,
        "name": section_data.name,
        "class_teacher_id": section_data.class_teacher_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["sections"][section_id] = section
    
    return get_section_response(section)


@router.get("/{section_id}", response_model=SectionResponse)
async def get_section(
    section_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a section by ID."""
    section = store["sections"].get(section_id)
    if not section:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found"
        )
    
    return get_section_response(section)


@router.put("/{section_id}", response_model=SectionResponse)
async def update_section(
    section_id: str,
    section_data: SectionUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a section."""
    section = store["sections"].get(section_id)
    if not section:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found"
        )
    
    # Check name uniqueness if being updated
    if section_data.name:
        for s in store["sections"].values():
            if s["id"] != section_id and s["class_id"] == section["class_id"] and s["name"] == section_data.name:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Section with this name already exists in the class"
                )
        section["name"] = section_data.name
    
    # Validate and update class teacher
    if section_data.class_teacher_id is not None:
        if section_data.class_teacher_id and section_data.class_teacher_id not in store["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found"
            )
        section["class_teacher_id"] = section_data.class_teacher_id
    
    section["updated_at"] = datetime.utcnow().isoformat()
    
    return get_section_response(section)


@router.delete("/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_section(
    section_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete a section."""
    section = store["sections"].get(section_id)
    if not section:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found"
        )
    
    # Check if section has active students
    active_students = [
        s for s in store["students"].values()
        if s["section_id"] == section_id and s["status"] == "ACTIVE"
    ]
    if active_students:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete section with active students"
        )
    
    del store["sections"][section_id]
    return None
