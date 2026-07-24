"""Classes router with CRUD and section management endpoints."""

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.classes.schemas import (
    ClassCreate,
    ClassUpdate,
    ClassResponse,
    ClassListResponse,
    SectionCreate,
    SectionUpdate,
    SectionResponse,
)
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/classes", tags=["Classes"])


def get_section_response(section: dict) -> SectionResponse:
    """Convert section dict to SectionResponse."""
    teacher_name = None
    if section.get("class_teacher_id"):
        teacher = store.teachers.get(section["class_teacher_id"])
        if teacher:
            user = store.users.get(teacher["user_id"], {})
            teacher_name = f"{user.get('first_name', '')} {user.get('last_name', '')}"

    # Count students in this section
    student_count = sum(
        1
        for s in store.students.values()
        if s["section_id"] == section["id"] and not s.get("is_archived")
    )

    return SectionResponse(
        id=section["id"],
        name=section["name"],
        class_teacher_id=section.get("class_teacher_id"),
        class_teacher_name=teacher_name,
        capacity=section.get("capacity"),
        student_count=student_count,
    )


def get_class_sections(class_id: str) -> list:
    """Get all sections for a class."""
    sections = []
    for section in store.sections.values():
        if section["class_id"] == class_id:
            sections.append(get_section_response(section))
    # Sort by name
    sections.sort(key=lambda s: s.name)
    return sections


def get_class_response(cls: dict) -> ClassResponse:
    """Convert class dict to ClassResponse."""
    return ClassResponse(
        id=cls["id"],
        name=cls["name"],
        grade_level=cls["grade_level"],
        academic_year_id=cls["academic_year_id"],
        sections=get_class_sections(cls["id"]),
        is_active=cls.get("is_active", True),
        created_at=datetime.fromisoformat(cls["created_at"]),
    )


@router.get("", response_model=ClassListResponse)
async def list_classes(
    search: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """List all classes with sections."""
    classes = []
    for cls in store.classes.values():
        if not cls.get("is_active", True):
            continue

        if search:
            search_lower = search.lower()
            if search_lower not in cls.get("name", "").lower():
                continue

        classes.append(cls)

    # Sort by grade level
    classes.sort(key=lambda c: c.get("grade_level", 0))

    return ClassListResponse(
        items=[get_class_response(c) for c in classes],
        total=len(classes),
    )


@router.get("/{class_id}", response_model=ClassResponse)
async def get_class(
    class_id: str,
    current_user: dict = Depends(require_admin),
):
    """Get class by ID."""
    cls = store.classes.get(class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )
    return get_class_response(cls)


@router.post("", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
async def create_class(
    data: ClassCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new class."""
    # Get current academic year
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active academic year",
        )

    # Check for duplicate grade level in same academic year
    for cls in store.classes.values():
        if (
            cls["academic_year_id"] == academic_year["id"]
            and cls["grade_level"] == data.grade_level
            and cls.get("is_active", True)
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A class with this grade level already exists for the current academic year",
            )

    now = datetime.utcnow().isoformat()

    # Create class
    class_id = store.generate_id()
    store.classes[class_id] = {
        "id": class_id,
        "name": data.name,
        "grade_level": data.grade_level,
        "academic_year_id": academic_year["id"],
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Create sections
    for section_data in data.sections:
        section_id = store.generate_id()
        store.sections[section_id] = {
            "id": section_id,
            "class_id": class_id,
            "name": section_data.name,
            "class_teacher_id": section_data.class_teacher_id,
            "capacity": section_data.capacity,
            "created_at": now,
            "updated_at": now,
        }

    return get_class_response(store.classes[class_id])


@router.put("/{class_id}", response_model=ClassResponse)
async def update_class(
    class_id: str,
    data: ClassUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a class."""
    cls = store.classes.get(class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    now = datetime.utcnow().isoformat()

    if data.name is not None:
        cls["name"] = data.name

    if data.grade_level is not None:
        # Check for duplicate
        for c in store.classes.values():
            if (
                c["id"] != class_id
                and c["academic_year_id"] == cls["academic_year_id"]
                and c["grade_level"] == data.grade_level
                and c.get("is_active", True)
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="A class with this grade level already exists for the current academic year",
                )
        cls["grade_level"] = data.grade_level

    cls["updated_at"] = now

    return get_class_response(cls)


@router.delete("/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_class(
    class_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete a class."""
    cls = store.classes.get(class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    # Check if class has students
    has_students = any(
        s["class_id"] == class_id and not s.get("is_archived")
        for s in store.students.values()
    )
    if has_students:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete class with enrolled students",
        )

    cls["is_active"] = False
    cls["updated_at"] = datetime.utcnow().isoformat()

    return None


@router.post("/{class_id}/sections", response_model=ClassResponse)
async def add_section(
    class_id: str,
    data: SectionCreate,
    current_user: dict = Depends(require_admin),
):
    """Add a section to a class."""
    cls = store.classes.get(class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    # Check for duplicate section name in class
    for section in store.sections.values():
        if section["class_id"] == class_id and section["name"] == data.name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Section name already exists in this class",
            )

    # Validate class teacher if provided
    if data.class_teacher_id:
        teacher = store.teachers.get(data.class_teacher_id)
        if not teacher or not teacher.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found",
            )

    now = datetime.utcnow().isoformat()

    section_id = store.generate_id()
    store.sections[section_id] = {
        "id": section_id,
        "class_id": class_id,
        "name": data.name,
        "class_teacher_id": data.class_teacher_id,
        "capacity": data.capacity,
        "created_at": now,
        "updated_at": now,
    }

    return get_class_response(cls)


@router.put("/{class_id}/sections/{section_id}", response_model=ClassResponse)
async def update_section(
    class_id: str,
    section_id: str,
    data: SectionUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a section."""
    cls = store.classes.get(class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    section = store.sections.get(section_id)
    if not section or section["class_id"] != class_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found",
        )

    now = datetime.utcnow().isoformat()

    if data.name is not None:
        # Check for duplicate
        for s in store.sections.values():
            if (
                s["id"] != section_id
                and s["class_id"] == class_id
                and s["name"] == data.name
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Section name already exists in this class",
                )
        section["name"] = data.name

    if data.class_teacher_id is not None:
        if data.class_teacher_id:
            teacher = store.teachers.get(data.class_teacher_id)
            if not teacher or not teacher.get("is_active", True):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Teacher not found",
                )
        section["class_teacher_id"] = data.class_teacher_id or None

    if data.capacity is not None:
        section["capacity"] = data.capacity

    section["updated_at"] = now

    return get_class_response(cls)


@router.delete("/{class_id}/sections/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_section(
    class_id: str,
    section_id: str,
    current_user: dict = Depends(require_admin),
):
    """Remove a section from a class."""
    cls = store.classes.get(class_id)
    if not cls or not cls.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    section = store.sections.get(section_id)
    if not section or section["class_id"] != class_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found",
        )

    # Check if section has students
    has_students = any(
        s["section_id"] == section_id and not s.get("is_archived")
        for s in store.students.values()
    )
    if has_students:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete section with enrolled students",
        )

    del store.sections[section_id]

    return None
