from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query, UploadFile, File

from src.schemas.student import (
    StudentCreate, StudentUpdate, StudentResponse, StudentStatus,
    StudentTransferRequest, BulkPromoteRequest
)
from src.schemas.common import PaginatedResponse
from src.schemas.attendance import AttendanceResponse, AttendanceStatus
from src.schemas.leave import LeaveResponse
from src.store import store, generate_id, generate_student_id
from src.auth import get_current_user, require_roles, get_password_hash

router = APIRouter()


def get_student_response(student: dict) -> StudentResponse:
    """Helper to build StudentResponse with computed fields."""
    class_obj = store["classes"].get(student["class_id"], {})
    section_obj = store["sections"].get(student["section_id"], {})
    
    # Calculate attendance percentage
    attendance_records = [
        a for a in store["attendance"].values()
        if a["student_id"] == student["id"] and not a.get("is_draft", False)
    ]
    total = len(attendance_records)
    present = len([a for a in attendance_records if a["status"] in ["PRESENT", "LATE"]])
    half_days = len([a for a in attendance_records if a["status"] == "HALF_DAY"])
    attendance_pct = ((present + half_days * 0.5) / total * 100) if total > 0 else 0.0
    
    return StudentResponse(
        id=student["id"],
        student_id=student["student_id"],
        admission_number=student["admission_number"],
        roll_number=student["roll_number"],
        first_name=student["first_name"],
        last_name=student["last_name"],
        photograph=student.get("photograph"),
        gender=student["gender"],
        date_of_birth=student["date_of_birth"],
        class_id=student["class_id"],
        section_id=student["section_id"],
        class_name=class_obj.get("name"),
        section_name=section_obj.get("name"),
        father_name=student["father_name"],
        mother_name=student.get("mother_name"),
        parent_contact=student["parent_contact"],
        parent_email=student.get("parent_email"),
        address=student["address"],
        city=student["city"],
        state=student["state"],
        pincode=student["pincode"],
        emergency_contact=student.get("emergency_contact"),
        academic_year=student["academic_year"],
        admission_date=student["admission_date"],
        previous_school=student.get("previous_school"),
        status=student["status"],
        attendance_percentage=round(attendance_pct, 2),
        created_at=student["created_at"],
        updated_at=student["updated_at"]
    )


@router.get("/", response_model=PaginatedResponse[StudentResponse])
async def list_students(
    class_id: Optional[str] = None,
    section_id: Optional[str] = None,
    status: Optional[StudentStatus] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    """List students with filters and pagination."""
    students = list(store["students"].values())
    
    # Apply filters
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    if section_id:
        students = [s for s in students if s["section_id"] == section_id]
    if status:
        students = [s for s in students if s["status"] == status.value]
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s["first_name"].lower()
            or search_lower in s["last_name"].lower()
            or search_lower in s["admission_number"].lower()
            or search_lower in s["student_id"].lower()
        ]
    
    # Sort by roll number within class
    students.sort(key=lambda x: (x["class_id"], x["section_id"], int(x["roll_number"]) if x["roll_number"].isdigit() else 0))
    
    total = len(students)
    total_pages = (total + page_size - 1) // page_size
    
    start = (page - 1) * page_size
    end = start + page_size
    paginated = students[start:end]
    
    return PaginatedResponse(
        items=[get_student_response(s) for s in paginated],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@router.post("/", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student(
    student_data: StudentCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new student."""
    # Validate class exists
    if student_data.class_id not in store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found"
        )
    
    # Validate section exists and belongs to class
    section = store["sections"].get(student_data.section_id)
    if not section or section["class_id"] != student_data.class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section for the selected class"
        )
    
    # Check admission number uniqueness
    for s in store["students"].values():
        if s["admission_number"] == student_data.admission_number:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admission number already exists"
            )
    
    now = datetime.utcnow().isoformat()
    store["counters"]["student"] += 1
    student_id = generate_id()
    
    student = {
        "id": student_id,
        "student_id": generate_student_id(store["counters"]["student"]),
        "admission_number": student_data.admission_number,
        "roll_number": student_data.roll_number,
        "first_name": student_data.first_name,
        "last_name": student_data.last_name,
        "photograph": student_data.photograph,
        "gender": student_data.gender.value,
        "date_of_birth": student_data.date_of_birth,
        "class_id": student_data.class_id,
        "section_id": student_data.section_id,
        "father_name": student_data.father_name,
        "mother_name": student_data.mother_name,
        "parent_contact": student_data.parent_contact,
        "parent_email": student_data.parent_email,
        "address": student_data.address,
        "city": student_data.city,
        "state": student_data.state,
        "pincode": student_data.pincode,
        "emergency_contact": student_data.emergency_contact,
        "academic_year": student_data.academic_year,
        "admission_date": student_data.admission_date,
        "previous_school": student_data.previous_school,
        "status": "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    
    store["students"][student_id] = student
    
    # Create user account for student
    user_id = generate_id()
    email = f"{student_data.first_name.lower()}.{student_data.last_name.lower()}@student.school.com"
    
    store["users"][user_id] = {
        "id": user_id,
        "email": email,
        "password_hash": get_password_hash("student123"),
        "role": "STUDENT",
        "reference_id": student_id,
        "is_active": True,
        "last_login": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now,
    }
    
    return get_student_response(student)


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(
    student_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a student by ID."""
    student = store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Check access for student/parent roles
    if current_user["role"] == "STUDENT":
        if current_user.get("reference_id") != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    elif current_user["role"] == "PARENT":
        # Check if this parent is linked to the student
        parent_links = [
            sp for sp in store["student_parents"].values()
            if sp["parent_id"] == current_user.get("reference_id") and sp["student_id"] == student_id
        ]
        if not parent_links:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    return get_student_response(student)


@router.put("/{student_id}", response_model=StudentResponse)
async def update_student(
    student_id: str,
    student_data: StudentUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a student."""
    student = store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Update fields if provided
    update_fields = student_data.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        if value is not None:
            if field == "gender":
                student[field] = value.value
            elif field == "status":
                student[field] = value.value
            else:
                student[field] = value
    
    student["updated_at"] = datetime.utcnow().isoformat()
    
    return get_student_response(student)


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(
    student_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete (archive) a student."""
    student = store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Archive instead of hard delete
    student["status"] = "ARCHIVED"
    student["updated_at"] = datetime.utcnow().isoformat()
    
    # Deactivate user account
    for user in store["users"].values():
        if user.get("reference_id") == student_id:
            user["is_active"] = False
            break
    
    return None


@router.post("/{student_id}/transfer", response_model=StudentResponse)
async def transfer_student(
    student_id: str,
    transfer_data: StudentTransferRequest,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Transfer a student to a different class/section."""
    student = store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Validate new class
    if transfer_data.new_class_id not in store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target class not found"
        )
    
    # Validate new section
    section = store["sections"].get(transfer_data.new_section_id)
    if not section or section["class_id"] != transfer_data.new_class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section for the target class"
        )
    
    # Update student
    student["class_id"] = transfer_data.new_class_id
    student["section_id"] = transfer_data.new_section_id
    if transfer_data.new_roll_number:
        student["roll_number"] = transfer_data.new_roll_number
    student["updated_at"] = datetime.utcnow().isoformat()
    
    return get_student_response(student)


@router.post("/bulk-import")
async def bulk_import_students(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Bulk import students from CSV file (simulated)."""
    # In a real app, parse CSV and create students
    return {
        "message": "Import initiated",
        "filename": file.filename,
        "status": "processing"
    }


@router.get("/export")
async def export_students(
    class_id: Optional[str] = None,
    format: str = Query("csv", enum=["csv", "xlsx"]),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Export students to file (returns data for download)."""
    students = list(store["students"].values())
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    return {
        "format": format,
        "count": len(students),
        "data": [get_student_response(s).model_dump() for s in students]
    }


@router.post("/promote")
async def promote_students(
    promote_data: BulkPromoteRequest,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Promote multiple students to a new class."""
    # Validate target class
    if promote_data.target_class_id not in store["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target class not found"
        )
    
    # Validate target section
    section = store["sections"].get(promote_data.target_section_id)
    if not section or section["class_id"] != promote_data.target_class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid section for the target class"
        )
    
    promoted = []
    for sid in promote_data.student_ids:
        student = store["students"].get(sid)
        if student:
            student["class_id"] = promote_data.target_class_id
            student["section_id"] = promote_data.target_section_id
            student["updated_at"] = datetime.utcnow().isoformat()
            promoted.append(sid)
    
    return {
        "message": f"Promoted {len(promoted)} students",
        "promoted_ids": promoted
    }


@router.get("/{student_id}/attendance", response_model=List[AttendanceResponse])
async def get_student_attendance(
    student_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get attendance records for a student."""
    student = store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Check access
    if current_user["role"] == "STUDENT":
        if current_user.get("reference_id") != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    elif current_user["role"] == "PARENT":
        parent_links = [
            sp for sp in store["student_parents"].values()
            if sp["parent_id"] == current_user.get("reference_id") and sp["student_id"] == student_id
        ]
        if not parent_links:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    records = [
        a for a in store["attendance"].values()
        if a["student_id"] == student_id and not a.get("is_draft", False)
    ]
    
    # Filter by date range
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    # Sort by date descending
    records.sort(key=lambda x: x["date"], reverse=True)
    
    result = []
    for r in records:
        teacher = store["teachers"].get(r["marked_by"], {})
        teacher_name = f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}".strip() or "Unknown"
        
        result.append(AttendanceResponse(
            id=r["id"],
            student_id=r["student_id"],
            student_name=f"{student['first_name']} {student['last_name']}",
            class_id=r["class_id"],
            section_id=r["section_id"],
            subject_id=r.get("subject_id"),
            date=r["date"],
            status=r["status"],
            marked_by=teacher_name,
            marked_at=r["marked_at"],
            remarks=r.get("remarks"),
            is_locked=r.get("is_locked", False),
            is_draft=r.get("is_draft", False),
            created_at=r["created_at"],
            updated_at=r["updated_at"]
        ))
    
    return result


@router.get("/{student_id}/leaves", response_model=List[LeaveResponse])
async def get_student_leaves(
    student_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get leave requests for a student."""
    student = store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Check access
    if current_user["role"] == "STUDENT":
        if current_user.get("reference_id") != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    elif current_user["role"] == "PARENT":
        parent_links = [
            sp for sp in store["student_parents"].values()
            if sp["parent_id"] == current_user.get("reference_id") and sp["student_id"] == student_id
        ]
        if not parent_links:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    leaves = [
        l for l in store["leaves"].values()
        if l["applicant_id"] == student_id and l["applicant_type"] == "STUDENT"
    ]
    
    # Sort by applied_at descending
    leaves.sort(key=lambda x: x["applied_at"], reverse=True)
    
    result = []
    for l in leaves:
        result.append(LeaveResponse(
            id=l["id"],
            applicant_type=l["applicant_type"],
            applicant_id=l["applicant_id"],
            applicant_name=f"{student['first_name']} {student['last_name']}",
            start_date=l["start_date"],
            end_date=l["end_date"],
            reason=l["reason"],
            leave_type=l["leave_type"],
            status=l["status"],
            applied_at=l["applied_at"],
            approved_by=l.get("approved_by"),
            approved_at=l.get("approved_at"),
            rejection_reason=l.get("rejection_reason"),
            created_at=l["created_at"],
            updated_at=l["updated_at"]
        ))
    
    return result
