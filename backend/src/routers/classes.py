"""Class routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.class_ import ClassCreate, ClassUpdate, ClassOut
from src.schemas.student import StudentOut
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/classes", tags=["classes"])


def _get_class_out(class_data: dict) -> ClassOut:
    """Convert class dict to ClassOut."""
    # Get class teacher name
    class_teacher_name = None
    if class_data.get("class_teacher_id"):
        teacher = DB["teachers"].get(class_data["class_teacher_id"])
        if teacher:
            class_teacher_name = teacher["name"]
    
    # Count students
    student_count = sum(
        1 for s in DB["students"].values()
        if s["class_id"] == class_data["id"] and s["status"] == "active"
    )
    
    return ClassOut(
        id=class_data["id"],
        name=class_data["name"],
        sections=class_data["sections"],
        class_teacher_id=class_data.get("class_teacher_id"),
        class_teacher_name=class_teacher_name,
        student_count=student_count,
        academic_year=class_data["academic_year"],
    )


@router.get("", response_model=list[ClassOut])
def list_classes(
    current_user: dict = Depends(require_admin_or_teacher),
) -> list[ClassOut]:
    """List all classes."""
    return [_get_class_out(c) for c in DB["classes"].values()]


@router.post("", response_model=ClassOut, status_code=status.HTTP_201_CREATED)
def create_class(
    data: ClassCreate,
    current_user: dict = Depends(require_admin),
) -> ClassOut:
    """Create a new class."""
    class_id = str(uuid4())
    
    class_data = {
        "id": class_id,
        "name": data.name,
        "sections": data.sections,
        "class_teacher_id": data.class_teacher_id,
        "academic_year": data.academic_year,
    }
    DB["classes"][class_id] = class_data
    
    # Update teacher if assigned as class teacher
    if data.class_teacher_id:
        teacher = DB["teachers"].get(data.class_teacher_id)
        if teacher:
            teacher["is_class_teacher"] = True
            teacher["class_teacher_of"] = class_id
    
    return _get_class_out(class_data)


@router.get("/{class_id}", response_model=ClassOut)
def get_class(
    class_id: str,
    current_user: dict = Depends(require_admin_or_teacher),
) -> ClassOut:
    """Get a specific class by ID."""
    class_data = DB["classes"].get(class_id)
    if not class_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )
    return _get_class_out(class_data)


@router.put("/{class_id}", response_model=ClassOut)
def update_class(
    class_id: str,
    data: ClassUpdate,
    current_user: dict = Depends(require_admin),
) -> ClassOut:
    """Update a class."""
    class_data = DB["classes"].get(class_id)
    if not class_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )
    
    if data.name is not None:
        class_data["name"] = data.name
    
    if data.sections is not None:
        class_data["sections"] = data.sections
    
    if data.academic_year is not None:
        class_data["academic_year"] = data.academic_year
    
    if data.class_teacher_id is not None:
        # Remove old class teacher assignment
        old_teacher_id = class_data.get("class_teacher_id")
        if old_teacher_id:
            old_teacher = DB["teachers"].get(old_teacher_id)
            if old_teacher:
                old_teacher["is_class_teacher"] = False
                old_teacher["class_teacher_of"] = None
        
        # Set new class teacher
        class_data["class_teacher_id"] = data.class_teacher_id
        if data.class_teacher_id:
            new_teacher = DB["teachers"].get(data.class_teacher_id)
            if new_teacher:
                new_teacher["is_class_teacher"] = True
                new_teacher["class_teacher_of"] = class_id
    
    return _get_class_out(class_data)


@router.delete("/{class_id}", response_model=MessageResponse)
def delete_class(
    class_id: str,
    current_user: dict = Depends(require_admin),
) -> MessageResponse:
    """Delete a class."""
    class_data = DB["classes"].get(class_id)
    if not class_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )
    
    # Check if there are students in this class
    student_count = sum(
        1 for s in DB["students"].values()
        if s["class_id"] == class_id and s["status"] == "active"
    )
    if student_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete class with {student_count} active students",
        )
    
    # Remove class teacher assignment
    if class_data.get("class_teacher_id"):
        teacher = DB["teachers"].get(class_data["class_teacher_id"])
        if teacher:
            teacher["is_class_teacher"] = False
            teacher["class_teacher_of"] = None
    
    del DB["classes"][class_id]
    
    return MessageResponse(message="Class deleted successfully")


@router.get("/{class_id}/students", response_model=list[StudentOut])
def get_class_students(
    class_id: str,
    section: str | None = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
) -> list[StudentOut]:
    """Get all students in a class."""
    class_data = DB["classes"].get(class_id)
    if not class_data:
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
    
    # Convert to StudentOut
    result = []
    for student in students:
        # Calculate attendance percentage
        total_records = 0
        present_count = 0
        for att in DB["attendance"].values():
            if att.get("is_draft"):
                continue
            for entry in att.get("entries", []):
                if entry["student_id"] == student["id"]:
                    total_records += 1
                    if entry["status"] in ["present", "late"]:
                        present_count += 1
        
        attendance_percentage = (present_count / total_records * 100) if total_records > 0 else 100.0
        
        result.append(StudentOut(
            id=student["id"],
            name=student["name"],
            admission_number=student["admission_number"],
            class_id=student["class_id"],
            class_name=class_data["name"],
            section=student["section"],
            gender=student["gender"],
            status=student["status"],
            attendance_percentage=round(attendance_percentage, 1),
            parent_name=student["parent_name"],
            parent_email=student["parent_email"],
            parent_phone=student["parent_phone"],
            date_of_birth=student["date_of_birth"],
            address=student.get("address"),
        ))
    
    return result
