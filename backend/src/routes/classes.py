from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.class_ import ClassCreate, ClassUpdate, ClassResponse, ClassStatus
from src.schemas.student import StudentResponse
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


def get_class_response(class_obj: dict) -> ClassResponse:
    """Helper to build ClassResponse with computed fields."""
    student_count = len([
        s for s in store["students"].values()
        if s["class_id"] == class_obj["id"] and s["status"] == "ACTIVE"
    ])
    
    return ClassResponse(
        id=class_obj["id"],
        name=class_obj["name"],
        academic_year=class_obj["academic_year"],
        status=class_obj["status"],
        student_count=student_count,
        created_at=class_obj["created_at"],
        updated_at=class_obj["updated_at"]
    )


@router.get("/", response_model=List[ClassResponse])
async def list_classes(
    status: Optional[ClassStatus] = None,
    academic_year: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List all classes."""
    classes = list(store["classes"].values())
    
    if status:
        classes = [c for c in classes if c["status"] == status.value]
    if academic_year:
        classes = [c for c in classes if c["academic_year"] == academic_year]
    
    # Sort by name
    classes.sort(key=lambda x: x["name"])
    
    return [get_class_response(c) for c in classes]


@router.post("/", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
async def create_class(
    class_data: ClassCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new class."""
    # Check for duplicate name in same academic year
    for c in store["classes"].values():
        if c["name"] == class_data.name and c["academic_year"] == class_data.academic_year:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Class with this name already exists for the academic year"
            )
    
    now = datetime.utcnow().isoformat()
    class_id = generate_id()
    
    class_obj = {
        "id": class_id,
        "name": class_data.name,
        "academic_year": class_data.academic_year,
        "status": "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    
    store["classes"][class_id] = class_obj
    
    return get_class_response(class_obj)


@router.get("/{class_id}", response_model=ClassResponse)
async def get_class(
    class_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a class by ID."""
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    return get_class_response(class_obj)


@router.put("/{class_id}", response_model=ClassResponse)
async def update_class(
    class_id: str,
    class_data: ClassUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a class."""
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Update fields
    if class_data.name is not None:
        class_obj["name"] = class_data.name
    if class_data.academic_year is not None:
        class_obj["academic_year"] = class_data.academic_year
    if class_data.status is not None:
        class_obj["status"] = class_data.status.value
    
    class_obj["updated_at"] = datetime.utcnow().isoformat()
    
    return get_class_response(class_obj)


@router.delete("/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_class(
    class_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete (archive) a class."""
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Check if class has active students
    active_students = [
        s for s in store["students"].values()
        if s["class_id"] == class_id and s["status"] == "ACTIVE"
    ]
    if active_students:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete class with active students"
        )
    
    # Archive instead of hard delete
    class_obj["status"] = "ARCHIVED"
    class_obj["updated_at"] = datetime.utcnow().isoformat()
    
    return None


@router.get("/{class_id}/students")
async def get_class_students(
    class_id: str,
    section_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get students in a class."""
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    students = [
        s for s in store["students"].values()
        if s["class_id"] == class_id and s["status"] == "ACTIVE"
    ]
    
    if section_id:
        students = [s for s in students if s["section_id"] == section_id]
    
    # Sort by roll number
    students.sort(key=lambda x: int(x["roll_number"]) if x["roll_number"].isdigit() else 0)
    
    result = []
    for s in students:
        section = store["sections"].get(s["section_id"], {})
        result.append({
            "id": s["id"],
            "student_id": s["student_id"],
            "admission_number": s["admission_number"],
            "roll_number": s["roll_number"],
            "first_name": s["first_name"],
            "last_name": s["last_name"],
            "gender": s["gender"],
            "section_id": s["section_id"],
            "section_name": section.get("name"),
        })
    
    return result


@router.post("/{class_id}/teacher")
async def assign_class_teacher(
    class_id: str,
    teacher_id: str = Query(...),
    section_id: str = Query(...),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Assign a class teacher to a section."""
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    section = store["sections"].get(section_id)
    if not section or section["class_id"] != class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section for this class"
        )
    
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    section["class_teacher_id"] = teacher_id
    section["updated_at"] = datetime.utcnow().isoformat()
    
    return {
        "message": "Class teacher assigned successfully",
        "section_id": section_id,
        "teacher_id": teacher_id
    }


@router.post("/{class_id}/subjects")
async def assign_subjects_to_class(
    class_id: str,
    subject_ids: List[str] = Query(...),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Assign subjects to a class."""
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    assigned = []
    for subject_id in subject_ids:
        if subject_id not in store["subjects"]:
            continue
        
        # Create class-subject association
        assoc_id = generate_id()
        store["class_subjects"][assoc_id] = {
            "id": assoc_id,
            "class_id": class_id,
            "subject_id": subject_id,
            "created_at": datetime.utcnow().isoformat(),
        }
        assigned.append(subject_id)
    
    return {
        "message": f"Assigned {len(assigned)} subjects to class",
        "assigned_subject_ids": assigned
    }
