"""Class routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import require_admin, get_current_user
from src.schemas.class_ import ClassCreate, ClassUpdate, ClassOut
from src.schemas.student import StudentOut

router = APIRouter()


def get_teacher_name(teacher_id: str | None) -> str | None:
    """Get teacher name by ID."""
    if not teacher_id:
        return None
    teacher = DB["teachers"].get(teacher_id)
    return teacher["name"] if teacher else None


def count_students_in_class(class_id: str) -> int:
    """Count active students in a class."""
    return sum(
        1
        for s in DB["students"].values()
        if s["class_id"] == class_id and s["status"] == "active"
    )


def class_to_out(cls: dict) -> ClassOut:
    """Convert class dict to ClassOut schema."""
    return ClassOut(
        id=cls["id"],
        name=cls["name"],
        sections=cls["sections"],
        class_teacher_id=cls.get("class_teacher_id"),
        class_teacher_name=get_teacher_name(cls.get("class_teacher_id")),
        student_count=count_students_in_class(cls["id"]),
        academic_year=cls["academic_year"],
    )


@router.get("", response_model=list[ClassOut])
async def list_classes(
    academic_year: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """List all classes."""
    classes = list(DB["classes"].values())

    # Filter by academic year
    if academic_year:
        classes = [c for c in classes if c.get("academic_year") == academic_year]

    # Sort by name
    classes.sort(key=lambda c: c["name"])

    return [class_to_out(c) for c in classes]


@router.post("", response_model=ClassOut, status_code=status.HTTP_201_CREATED)
async def create_class(
    data: ClassCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new class."""
    # Check for duplicate class name in same academic year
    for c in DB["classes"].values():
        if c["name"] == data.name and c["academic_year"] == data.academic_year:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Class with this name already exists for this academic year",
            )

    # Validate class teacher if provided
    if data.class_teacher_id:
        if data.class_teacher_id not in DB["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found",
            )

    class_id = str(uuid4())
    cls = {
        "id": class_id,
        "name": data.name,
        "sections": data.sections,
        "class_teacher_id": data.class_teacher_id,
        "academic_year": data.academic_year,
        "status": "active",
    }
    DB["classes"][class_id] = cls

    return class_to_out(cls)


@router.get("/{class_id}", response_model=ClassOut)
async def get_class(
    class_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific class."""
    cls = DB["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    return class_to_out(cls)


@router.put("/{class_id}", response_model=ClassOut)
async def update_class(
    class_id: str,
    data: ClassUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a class."""
    cls = DB["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    if data.name is not None:
        # Check for duplicate name
        for c in DB["classes"].values():
            if (
                c["name"] == data.name
                and c["id"] != class_id
                and c["academic_year"] == cls["academic_year"]
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Class with this name already exists",
                )
        cls["name"] = data.name

    if data.sections is not None:
        cls["sections"] = data.sections

    if data.academic_year is not None:
        cls["academic_year"] = data.academic_year

    if data.class_teacher_id is not None:
        if data.class_teacher_id and data.class_teacher_id not in DB["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found",
            )
        cls["class_teacher_id"] = data.class_teacher_id

    return class_to_out(cls)


@router.delete("/{class_id}")
async def delete_class(
    class_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete a class."""
    cls = DB["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    # Check if class has students
    student_count = count_students_in_class(class_id)
    if student_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete class with {student_count} enrolled students",
        )

    del DB["classes"][class_id]
    return {"message": "Class deleted successfully"}


@router.get("/{class_id}/students", response_model=list[StudentOut])
async def get_class_students(
    class_id: str,
    section: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get all students in a class."""
    cls = DB["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    students = [
        s for s in DB["students"].values()
        if s["class_id"] == class_id and s["status"] == "active"
    ]

    if section:
        students = [s for s in students if s["section"] == section]

    # Sort by name
    students.sort(key=lambda s: s["name"])

    # Import here to avoid circular imports
    from src.routes.students import student_to_out
    return [student_to_out(s) for s in students]
