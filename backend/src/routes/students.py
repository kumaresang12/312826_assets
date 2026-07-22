"""Student routes."""

from uuid import uuid4
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.student import StudentCreate, StudentUpdate, StudentOut, StudentTransfer
from src.schemas.common import PaginatedResponse
from src.services.core import DB
from src.deps import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter()


def calculate_attendance_percentage(student_id: str) -> float:
    """Calculate attendance percentage for a student."""
    present_count = 0
    total_count = 0
    
    for attendance in DB["attendance"].values():
        for entry in attendance.get("entries", []):
            if entry["student_id"] == student_id:
                total_count += 1
                if entry["status"] in ["present", "late"]:
                    present_count += 1
    
    if total_count == 0:
        return 100.0
    
    return round((present_count / total_count) * 100, 1)


def get_class_name(class_id: str) -> str:
    """Get class name from class ID."""
    cls = DB["classes"].get(class_id)
    return cls["name"] if cls else "Unknown"


def student_to_out(student: dict) -> StudentOut:
    """Convert student dict to StudentOut schema."""
    return StudentOut(
        id=student["id"],
        name=student["name"],
        admission_number=student["admission_number"],
        class_id=student["class_id"],
        class_name=get_class_name(student["class_id"]),
        section=student["section"],
        gender=student["gender"],
        status=student["status"],
        attendance_percentage=calculate_attendance_percentage(student["id"]),
        parent_name=student["parent_name"],
        parent_email=student["parent_email"],
        date_of_birth=student["date_of_birth"],
        parent_phone=student["parent_phone"],
        address=student.get("address")
    )


@router.get("", response_model=PaginatedResponse[StudentOut])
async def list_students(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    search: str | None = Query(None),
    status_filter: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: dict = Depends(require_admin_or_teacher)
):
    """List students with optional filtering."""
    students = list(DB["students"].values())
    
    # Filter by class
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    # Filter by section
    if section:
        students = [s for s in students if s["section"] == section]
    
    # Filter by status
    if status_filter:
        students = [s for s in students if s["status"] == status_filter]
    
    # Search by name or admission number
    if search:
        search_lower = search.lower()
        students = [
            s for s in students 
            if search_lower in s["name"].lower() or search_lower in s["admission_number"].lower()
        ]
    
    # Sort by name
    students.sort(key=lambda s: s["name"])
    
    # Pagination
    total = len(students)
    total_pages = (total + page_size - 1) // page_size
    start = (page - 1) * page_size
    end = start + page_size
    paginated_students = students[start:end]
    
    return PaginatedResponse(
        items=[student_to_out(s) for s in paginated_students],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@router.post("", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
async def create_student(
    data: StudentCreate,
    user: dict = Depends(require_admin)
):
    """Create a new student."""
    # Validate class exists
    cls = DB["classes"].get(data.class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found"
        )
    
    # Validate section
    if data.section not in cls["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid section. Available sections: {', '.join(cls['sections'])}"
        )
    
    # Check admission number uniqueness
    for s in DB["students"].values():
        if s["admission_number"] == data.admission_number:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admission number already exists"
            )
    
    student_id = str(uuid4())
    
    # Create student user account
    DB["users"][student_id] = {
        "id": student_id,
        "email": f"{data.admission_number.lower()}@school.com",
        "password": "student123",
        "name": data.name,
        "role": "student",
        "status": "active",
        "student_profile_id": student_id,
    }
    
    # Create student record
    student = {
        "id": student_id,
        "user_id": student_id,
        "name": data.name,
        "admission_number": data.admission_number,
        "class_id": data.class_id,
        "section": data.section,
        "date_of_birth": data.date_of_birth,
        "gender": data.gender,
        "parent_name": data.parent_name,
        "parent_email": data.parent_email,
        "parent_phone": data.parent_phone,
        "parent_id": None,
        "address": data.address,
        "status": "active",
    }
    
    DB["students"][student_id] = student
    
    return student_to_out(student)


@router.get("/{student_id}", response_model=StudentOut)
async def get_student(
    student_id: str,
    user: dict = Depends(get_current_user)
):
    """Get a specific student by ID."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Check access: admin/teacher can view any, student/parent can view own
    if user["role"] not in ["admin", "teacher"]:
        if user["role"] == "student" and user.get("student_profile_id") != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        if user["role"] == "parent" and student_id not in user.get("children_ids", []):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    return student_to_out(student)


@router.put("/{student_id}", response_model=StudentOut)
async def update_student(
    student_id: str,
    data: StudentUpdate,
    user: dict = Depends(require_admin)
):
    """Update a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    if data.name is not None:
        student["name"] = data.name
        # Update user name
        user_record = DB["users"].get(student["user_id"])
        if user_record:
            user_record["name"] = data.name
    
    if data.class_id is not None:
        cls = DB["classes"].get(data.class_id)
        if not cls:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Class not found"
            )
        student["class_id"] = data.class_id
    
    if data.section is not None:
        cls = DB["classes"].get(student["class_id"])
        if cls and data.section not in cls["sections"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid section. Available sections: {', '.join(cls['sections'])}"
            )
        student["section"] = data.section
    
    if data.parent_phone is not None:
        student["parent_phone"] = data.parent_phone
    
    if data.address is not None:
        student["address"] = data.address
    
    if data.status is not None:
        student["status"] = data.status
        # Update user status
        user_record = DB["users"].get(student["user_id"])
        if user_record:
            user_record["status"] = data.status
    
    return student_to_out(student)


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(
    student_id: str,
    user: dict = Depends(require_admin)
):
    """Delete a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Delete student and associated user
    del DB["students"][student_id]
    if student.get("user_id") in DB["users"]:
        del DB["users"][student["user_id"]]


@router.post("/{student_id}/transfer", response_model=StudentOut)
async def transfer_student(
    student_id: str,
    data: StudentTransfer,
    user: dict = Depends(require_admin)
):
    """Transfer a student to another class/section."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Validate target class
    target_class = DB["classes"].get(data.target_class_id)
    if not target_class:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target class not found"
        )
    
    # Validate target section
    if data.target_section not in target_class["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid section. Available sections: {', '.join(target_class['sections'])}"
        )
    
    student["class_id"] = data.target_class_id
    student["section"] = data.target_section
    
    return student_to_out(student)


@router.post("/bulk-import", response_model=list[StudentOut])
async def bulk_import_students(
    students: list[StudentCreate],
    user: dict = Depends(require_admin)
):
    """Bulk import students."""
    created_students = []
    
    for data in students:
        # Validate class exists
        cls = DB["classes"].get(data.class_id)
        if not cls:
            continue
        
        # Validate section
        if data.section not in cls["sections"]:
            continue
        
        # Check admission number uniqueness
        if any(s["admission_number"] == data.admission_number for s in DB["students"].values()):
            continue
        
        student_id = str(uuid4())
        
        # Create student user account
        DB["users"][student_id] = {
            "id": student_id,
            "email": f"{data.admission_number.lower()}@school.com",
            "password": "student123",
            "name": data.name,
            "role": "student",
            "status": "active",
            "student_profile_id": student_id,
        }
        
        # Create student record
        student = {
            "id": student_id,
            "user_id": student_id,
            "name": data.name,
            "admission_number": data.admission_number,
            "class_id": data.class_id,
            "section": data.section,
            "date_of_birth": data.date_of_birth,
            "gender": data.gender,
            "parent_name": data.parent_name,
            "parent_email": data.parent_email,
            "parent_phone": data.parent_phone,
            "parent_id": None,
            "address": data.address,
            "status": "active",
        }
        
        DB["students"][student_id] = student
        created_students.append(student_to_out(student))
    
    return created_students
