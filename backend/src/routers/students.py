"""Student routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query
from datetime import date

from src.schemas.student import StudentCreate, StudentUpdate, StudentOut, StudentTransfer, StudentBulkImport
from src.schemas.common import PaginatedResponse, MessageResponse
from src.store import DB
from src.deps import require_admin, require_admin_or_teacher, get_current_user

router = APIRouter(prefix="/api/students", tags=["students"])


def _get_student_out(student: dict) -> StudentOut:
    """Convert student dict to StudentOut."""
    class_data = DB["classes"].get(student["class_id"], {})
    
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
    
    return StudentOut(
        id=student["id"],
        name=student["name"],
        admission_number=student["admission_number"],
        class_id=student["class_id"],
        class_name=class_data.get("name", "Unknown"),
        section=student["section"],
        gender=student["gender"],
        status=student["status"],
        attendance_percentage=round(attendance_percentage, 1),
        parent_name=student["parent_name"],
        parent_email=student["parent_email"],
        parent_phone=student["parent_phone"],
        date_of_birth=student["date_of_birth"],
        address=student.get("address"),
    )


@router.get("", response_model=PaginatedResponse[StudentOut])
def list_students(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    search: str | None = Query(None),
    status: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_admin_or_teacher),
) -> PaginatedResponse[StudentOut]:
    """List students with filtering and pagination."""
    students = list(DB["students"].values())
    
    # Filter by class
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    # Filter by section
    if section:
        students = [s for s in students if s["section"] == section]
    
    # Filter by status
    if status:
        students = [s for s in students if s["status"] == status]
    
    # Search by name or admission number
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s["name"].lower() or search_lower in s["admission_number"].lower()
        ]
    
    total = len(students)
    total_pages = (total + page_size - 1) // page_size
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    students = students[start:end]
    
    return PaginatedResponse(
        items=[_get_student_out(s) for s in students],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
def create_student(
    data: StudentCreate,
    current_user: dict = Depends(require_admin),
) -> StudentOut:
    """Create a new student."""
    # Check if class exists
    if data.class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found",
        )
    
    # Check if admission number is unique
    for s in DB["students"].values():
        if s["admission_number"] == data.admission_number:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admission number already exists",
            )
    
    student_id = str(uuid4())
    user_id = str(uuid4())
    parent_id = str(uuid4())
    
    # Create user for student
    DB["users"][user_id] = {
        "id": user_id,
        "email": f"{data.admission_number}@student.school.com",
        "password": "student123",
        "name": data.name,
        "role": "student",
        "status": "active",
        "student_profile_id": student_id,
    }
    
    # Create user for parent
    DB["users"][parent_id] = {
        "id": parent_id,
        "email": data.parent_email,
        "password": "parent123",
        "name": data.parent_name,
        "role": "parent",
        "status": "active",
        "children_ids": [student_id],
    }
    
    # Create student
    student = {
        "id": student_id,
        "user_id": user_id,
        "name": data.name,
        "admission_number": data.admission_number,
        "class_id": data.class_id,
        "section": data.section,
        "date_of_birth": data.date_of_birth,
        "gender": data.gender,
        "parent_name": data.parent_name,
        "parent_email": data.parent_email,
        "parent_phone": data.parent_phone,
        "parent_id": parent_id,
        "address": data.address,
        "status": "active",
    }
    DB["students"][student_id] = student
    
    return _get_student_out(student)


@router.get("/{student_id}", response_model=StudentOut)
def get_student(
    student_id: str,
    current_user: dict = Depends(require_admin_or_teacher),
) -> StudentOut:
    """Get a specific student by ID."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )
    return _get_student_out(student)


@router.put("/{student_id}", response_model=StudentOut)
def update_student(
    student_id: str,
    data: StudentUpdate,
    current_user: dict = Depends(require_admin),
) -> StudentOut:
    """Update a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )
    
    if data.name is not None:
        student["name"] = data.name
        # Update user name too
        user = DB["users"].get(student.get("user_id"))
        if user:
            user["name"] = data.name
    
    if data.class_id is not None:
        if data.class_id not in DB["classes"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Class not found",
            )
        student["class_id"] = data.class_id
    
    if data.section is not None:
        student["section"] = data.section
    
    if data.parent_phone is not None:
        student["parent_phone"] = data.parent_phone
    
    if data.address is not None:
        student["address"] = data.address
    
    if data.status is not None:
        student["status"] = data.status
        # Update user status too
        user = DB["users"].get(student.get("user_id"))
        if user:
            user["status"] = data.status
    
    return _get_student_out(student)


@router.delete("/{student_id}", response_model=MessageResponse)
def delete_student(
    student_id: str,
    current_user: dict = Depends(require_admin),
) -> MessageResponse:
    """Delete (archive) a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )
    
    # Archive instead of hard delete
    student["status"] = "inactive"
    
    # Deactivate user too
    user = DB["users"].get(student.get("user_id"))
    if user:
        user["status"] = "inactive"
    
    return MessageResponse(message="Student archived successfully")


@router.post("/bulk-import", response_model=MessageResponse)
def bulk_import_students(
    data: StudentBulkImport,
    current_user: dict = Depends(require_admin),
) -> MessageResponse:
    """Import multiple students at once."""
    created_count = 0
    errors = []
    
    for idx, student_data in enumerate(data.students):
        try:
            # Check if class exists
            if student_data.class_id not in DB["classes"]:
                errors.append(f"Row {idx + 1}: Class not found")
                continue
            
            # Check if admission number is unique
            is_duplicate = any(
                s["admission_number"] == student_data.admission_number
                for s in DB["students"].values()
            )
            if is_duplicate:
                errors.append(f"Row {idx + 1}: Duplicate admission number")
                continue
            
            student_id = str(uuid4())
            user_id = str(uuid4())
            parent_id = str(uuid4())
            
            # Create user for student
            DB["users"][user_id] = {
                "id": user_id,
                "email": f"{student_data.admission_number}@student.school.com",
                "password": "student123",
                "name": student_data.name,
                "role": "student",
                "status": "active",
                "student_profile_id": student_id,
            }
            
            # Create user for parent
            DB["users"][parent_id] = {
                "id": parent_id,
                "email": student_data.parent_email,
                "password": "parent123",
                "name": student_data.parent_name,
                "role": "parent",
                "status": "active",
                "children_ids": [student_id],
            }
            
            # Create student
            DB["students"][student_id] = {
                "id": student_id,
                "user_id": user_id,
                "name": student_data.name,
                "admission_number": student_data.admission_number,
                "class_id": student_data.class_id,
                "section": student_data.section,
                "date_of_birth": student_data.date_of_birth,
                "gender": student_data.gender,
                "parent_name": student_data.parent_name,
                "parent_email": student_data.parent_email,
                "parent_phone": student_data.parent_phone,
                "parent_id": parent_id,
                "address": student_data.address,
                "status": "active",
            }
            created_count += 1
        except Exception as e:
            errors.append(f"Row {idx + 1}: {str(e)}")
    
    message = f"Imported {created_count} students."
    if errors:
        message += f" Errors: {'; '.join(errors[:5])}"
        if len(errors) > 5:
            message += f" and {len(errors) - 5} more..."
    
    return MessageResponse(message=message)


@router.post("/{student_id}/transfer", response_model=StudentOut)
def transfer_student(
    student_id: str,
    data: StudentTransfer,
    current_user: dict = Depends(require_admin),
) -> StudentOut:
    """Transfer a student to a different class/section."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )
    
    # Check if target class exists
    if data.target_class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target class not found",
        )
    
    # Check if target section exists in the class
    target_class = DB["classes"][data.target_class_id]
    if data.target_section not in target_class["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target section not found in class",
        )
    
    student["class_id"] = data.target_class_id
    student["section"] = data.target_section
    
    return _get_student_out(student)
