"""Student management routes."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    BulkImportResponse,
    MessageResponse,
    PaginatedResponse,
    StudentCreate,
    StudentPromoteRequest,
    StudentResponse,
    StudentTransferRequest,
    StudentUpdate,
)
from src.routes.auth import get_current_user, require_roles, _hash_password
from src.services.core import _store, _indexes, _add_to_index, _remove_from_index

router = APIRouter()


def _get_student_response(student: dict) -> StudentResponse:
    """Convert student dict to response model with computed fields."""
    # Get class and section names
    class_obj = _store["classes"].get(student["class_id"], {})
    section_obj = _store["sections"].get(student["section_id"], {})
    
    # Calculate attendance percentage
    attendance_records = _indexes.get("attendance_by_student", {}).get(student["id"], [])
    total_records = len(attendance_records)
    present_records = 0
    for rec_id in attendance_records:
        rec = _store["attendance_records"].get(rec_id, {})
        if rec.get("status") in ["present", "late", "half_day"]:
            present_records += 1
    
    attendance_pct = (present_records / total_records * 100) if total_records > 0 else None
    
    return StudentResponse(
        id=student["id"],
        user_id=student["user_id"],
        admission_number=student["admission_number"],
        roll_number=student.get("roll_number"),
        name=student["name"],
        class_id=student["class_id"],
        section_id=student["section_id"],
        gender=student.get("gender"),
        dob=student.get("dob"),
        parent_name=student.get("parent_name"),
        parent_contact=student.get("parent_contact"),
        email=student.get("email"),
        address=student.get("address"),
        photograph_url=student.get("photograph_url"),
        status=student["status"],
        attendance_percentage=attendance_pct,
        created_at=student["created_at"],
        class_name=class_obj.get("name"),
        section_name=section_obj.get("name"),
    )


@router.get("", response_model=PaginatedResponse)
async def list_students(
    class_id: str | None = Query(None),
    section_id: str | None = Query(None),
    status: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """List students with optional filters."""
    students = list(_store["students"].values())
    
    # Apply filters
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    if section_id:
        students = [s for s in students if s["section_id"] == section_id]
    if status:
        students = [s for s in students if s["status"] == status]
    if search:
        search_lower = search.lower()
        students = [s for s in students if 
                   search_lower in s["name"].lower() or 
                   search_lower in s["admission_number"].lower() or
                   (s.get("roll_number") and search_lower in s["roll_number"].lower())]
    
    # Sort by name
    students.sort(key=lambda x: x["name"])
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = students[start:end]
    
    items = [_get_student_response(s) for s in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student(
    data: StudentCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new student."""
    # Validate class and section
    if data.class_id not in _store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid class ID"
        )
    if data.section_id not in _store["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section ID"
        )
    
    # Check admission number uniqueness
    for s in _store["students"].values():
        if s["admission_number"] == data.admission_number:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admission number already exists"
            )
    
    now = datetime.utcnow()
    student_id = f"stu_{uuid.uuid4().hex[:12]}"
    user_id = f"usr_{uuid.uuid4().hex[:12]}"
    
    # Create user account for student
    user = {
        "id": user_id,
        "email": data.email or f"{data.admission_number}@school.edu",
        "password_hash": _hash_password("student123"),  # Default password
        "name": data.name,
        "role": "student",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    
    # Create student record
    student = {
        "id": student_id,
        "user_id": user_id,
        "admission_number": data.admission_number,
        "roll_number": data.roll_number,
        "name": data.name,
        "class_id": data.class_id,
        "section_id": data.section_id,
        "gender": data.gender.value if data.gender else None,
        "dob": data.dob.isoformat() if data.dob else None,
        "parent_name": data.parent_name,
        "parent_contact": data.parent_contact,
        "email": data.email,
        "address": data.address,
        "photograph_url": data.photograph_url,
        "status": "active",
        "created_at": now,
    }
    _store["students"][student_id] = student
    
    # Update indexes
    _add_to_index("students_by_class", data.class_id, student_id)
    _add_to_index("students_by_section", data.section_id, student_id)
    
    return _get_student_response(student)


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(
    student_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific student."""
    student = _store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Check permissions - students can only view themselves
    if current_user["role"] == "student" and student["user_id"] != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot view other students"
        )
    
    # Parents can only view their children
    if current_user["role"] == "parent":
        parent = None
        for p in _store["parents"].values():
            if p["user_id"] == current_user["id"]:
                parent = p
                break
        if not parent or student_id not in parent.get("children_ids", []):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot view this student"
            )
    
    return _get_student_response(student)


@router.put("/{student_id}", response_model=StudentResponse)
async def update_student(
    student_id: str,
    data: StudentUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a student."""
    student = _store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Validate new class/section if provided
    if data.class_id and data.class_id not in _store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid class ID"
        )
    if data.section_id and data.section_id not in _store["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section ID"
        )
    
    # Update indexes if class/section changed
    old_class_id = student["class_id"]
    old_section_id = student["section_id"]
    
    # Update fields
    if data.admission_number:
        student["admission_number"] = data.admission_number
    if data.roll_number is not None:
        student["roll_number"] = data.roll_number
    if data.name:
        student["name"] = data.name
        # Also update user name
        user = _store["users"].get(student["user_id"])
        if user:
            user["name"] = data.name
            user["updated_at"] = datetime.utcnow()
    if data.class_id:
        student["class_id"] = data.class_id
        _remove_from_index("students_by_class", old_class_id, student_id)
        _add_to_index("students_by_class", data.class_id, student_id)
    if data.section_id:
        student["section_id"] = data.section_id
        _remove_from_index("students_by_section", old_section_id, student_id)
        _add_to_index("students_by_section", data.section_id, student_id)
    if data.gender is not None:
        student["gender"] = data.gender.value if data.gender else None
    if data.dob is not None:
        student["dob"] = data.dob.isoformat() if data.dob else None
    if data.parent_name is not None:
        student["parent_name"] = data.parent_name
    if data.parent_contact is not None:
        student["parent_contact"] = data.parent_contact
    if data.email is not None:
        student["email"] = data.email
    if data.address is not None:
        student["address"] = data.address
    if data.photograph_url is not None:
        student["photograph_url"] = data.photograph_url
    if data.status:
        student["status"] = data.status.value
    
    return _get_student_response(student)


@router.delete("/{student_id}", response_model=MessageResponse)
async def delete_student(
    student_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a student."""
    student = _store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Remove from indexes
    _remove_from_index("students_by_class", student["class_id"], student_id)
    _remove_from_index("students_by_section", student["section_id"], student_id)
    
    # Delete student and associated user
    del _store["students"][student_id]
    if student["user_id"] in _store["users"]:
        del _store["users"][student["user_id"]]
    
    return MessageResponse(message="Student deleted successfully")


@router.post("/{student_id}/transfer", response_model=StudentResponse)
async def transfer_student(
    student_id: str,
    data: StudentTransferRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    """Transfer a student to a different class/section."""
    student = _store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Validate new class and section
    if data.new_class_id not in _store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid class ID"
        )
    if data.new_section_id not in _store["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section ID"
        )
    
    # Update indexes
    old_class_id = student["class_id"]
    old_section_id = student["section_id"]
    
    _remove_from_index("students_by_class", old_class_id, student_id)
    _remove_from_index("students_by_section", old_section_id, student_id)
    
    student["class_id"] = data.new_class_id
    student["section_id"] = data.new_section_id
    
    _add_to_index("students_by_class", data.new_class_id, student_id)
    _add_to_index("students_by_section", data.new_section_id, student_id)
    
    return _get_student_response(student)


@router.post("/bulk-import", response_model=BulkImportResponse)
async def bulk_import_students(
    current_user: dict = Depends(require_roles("admin")),
):
    """Bulk import students from CSV. (Placeholder - would handle file upload)"""
    # In a real implementation, this would parse CSV file
    return BulkImportResponse(
        success_count=0,
        failed_count=0,
        errors=[{"message": "File upload not implemented in demo"}],
    )


@router.post("/promote", response_model=MessageResponse)
async def promote_students(
    data: StudentPromoteRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    """Promote students from one class to another."""
    # Validate classes
    if data.from_class_id not in _store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid source class ID"
        )
    if data.to_class_id not in _store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid target class ID"
        )
    
    # Get students to promote
    student_ids = data.student_ids or _indexes.get("students_by_class", {}).get(data.from_class_id, [])
    promoted_count = 0
    
    for student_id in student_ids:
        student = _store["students"].get(student_id)
        if student and student["class_id"] == data.from_class_id:
            # Update class
            _remove_from_index("students_by_class", data.from_class_id, student_id)
            student["class_id"] = data.to_class_id
            _add_to_index("students_by_class", data.to_class_id, student_id)
            promoted_count += 1
    
    return MessageResponse(message=f"Promoted {promoted_count} students successfully")
