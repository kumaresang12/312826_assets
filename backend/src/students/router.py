"""Students router with CRUD, bulk-import, promote, transfer endpoints."""

from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.students.schemas import (
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentListResponse,
    StudentPromoteRequest,
    StudentTransferRequest,
    BulkImportRequest,
    BulkImportResponse,
)
from src.auth.utils import hash_password
from src.store import store
from src.dependencies import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/students", tags=["Students"])


def get_student_response(student: dict) -> StudentResponse:
    """Convert student dict to StudentResponse."""
    user = store.users.get(student["user_id"], {})
    cls = store.classes.get(student["class_id"], {})
    section = store.sections.get(student["section_id"], {})

    return StudentResponse(
        id=student["id"],
        user_id=student["user_id"],
        email=user.get("email", ""),
        first_name=user.get("first_name", ""),
        last_name=user.get("last_name", ""),
        roll_number=student["roll_number"],
        class_id=student["class_id"],
        class_name=cls.get("name", "Unknown"),
        section_id=student["section_id"],
        section_name=section.get("name", "Unknown"),
        admission_date=date.fromisoformat(student["admission_date"]),
        date_of_birth=date.fromisoformat(student["date_of_birth"]) if student.get("date_of_birth") else None,
        gender=student.get("gender"),
        phone=user.get("phone"),
        address=student.get("address"),
        is_active=not student.get("is_archived", False),
        created_at=datetime.fromisoformat(student["created_at"]),
    )


@router.get("", response_model=StudentListResponse)
async def list_students(
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """List students with optional filters."""
    students = []
    for student in store.students.values():
        if student.get("is_archived"):
            continue
        if class_id and student["class_id"] != class_id:
            continue
        if section_id and student["section_id"] != section_id:
            continue
        
        user = store.users.get(student["user_id"], {})
        if search:
            search_lower = search.lower()
            full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".lower()
            if search_lower not in full_name and search_lower not in student.get("roll_number", "").lower():
                continue
        
        students.append(student)

    # Sort by roll number
    students.sort(key=lambda s: s.get("roll_number", ""))

    total = len(students)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = students[start:end]

    return StudentListResponse(
        items=[get_student_response(s) for s in paginated],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(
    student_id: str,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Get student by ID."""
    student = store.students.get(student_id)
    if not student or student.get("is_archived"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )
    return get_student_response(student)


@router.post("", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student(
    data: StudentCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new student."""
    # Check if email exists
    for user in store.users.values():
        if user["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

    # Validate class exists
    if data.class_id not in store.classes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found",
        )

    # Validate section exists
    section = store.sections.get(data.section_id)
    if not section or section["class_id"] != data.class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Section not found or doesn't belong to the class",
        )

    # Check roll number uniqueness within class/section
    for student in store.students.values():
        if (
            student["class_id"] == data.class_id
            and student["section_id"] == data.section_id
            and student["roll_number"] == data.roll_number
            and not student.get("is_archived")
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Roll number already exists in this class/section",
            )

    now = datetime.utcnow().isoformat()

    # Create user
    user_id = store.generate_id()
    store.users[user_id] = {
        "id": user_id,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "role": "student",
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create student
    student_id = store.generate_id()
    store.students[student_id] = {
        "id": student_id,
        "user_id": user_id,
        "roll_number": data.roll_number,
        "class_id": data.class_id,
        "section_id": data.section_id,
        "admission_date": data.admission_date.isoformat(),
        "date_of_birth": data.date_of_birth.isoformat() if data.date_of_birth else None,
        "gender": data.gender.value if data.gender else None,
        "address": data.address,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }

    # Create leave balances for student
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if academic_year:
        for leave_type in ["sick", "casual", "emergency"]:
            balance_id = store.generate_id()
            store.leave_balances[balance_id] = {
                "id": balance_id,
                "user_id": user_id,
                "leave_type": leave_type,
                "total_days": 10 if leave_type != "emergency" else 3,
                "used_days": 0,
                "academic_year_id": academic_year["id"],
                "created_at": now,
                "updated_at": now,
            }

    return get_student_response(store.students[student_id])


@router.put("/{student_id}", response_model=StudentResponse)
async def update_student(
    student_id: str,
    data: StudentUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a student."""
    student = store.students.get(student_id)
    if not student or student.get("is_archived"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    user = store.users.get(student["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    now = datetime.utcnow().isoformat()

    # Update user fields
    if data.first_name is not None:
        user["first_name"] = data.first_name
    if data.last_name is not None:
        user["last_name"] = data.last_name
    if data.phone is not None:
        user["phone"] = data.phone
    user["updated_at"] = now

    # Update student fields
    if data.roll_number is not None:
        # Check uniqueness
        target_class = data.class_id or student["class_id"]
        target_section = data.section_id or student["section_id"]
        for s in store.students.values():
            if (
                s["id"] != student_id
                and s["class_id"] == target_class
                and s["section_id"] == target_section
                and s["roll_number"] == data.roll_number
                and not s.get("is_archived")
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Roll number already exists in this class/section",
                )
        student["roll_number"] = data.roll_number

    if data.class_id is not None:
        if data.class_id not in store.classes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Class not found",
            )
        student["class_id"] = data.class_id

    if data.section_id is not None:
        section = store.sections.get(data.section_id)
        if not section or section["class_id"] != student["class_id"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Section not found or doesn't belong to the class",
            )
        student["section_id"] = data.section_id

    if data.date_of_birth is not None:
        student["date_of_birth"] = data.date_of_birth.isoformat()
    if data.gender is not None:
        student["gender"] = data.gender.value
    if data.address is not None:
        student["address"] = data.address

    student["updated_at"] = now

    return get_student_response(student)


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(
    student_id: str,
    current_user: dict = Depends(require_admin),
):
    """Soft-delete a student."""
    student = store.students.get(student_id)
    if not student or student.get("is_archived"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    student["is_archived"] = True
    student["updated_at"] = datetime.utcnow().isoformat()

    # Deactivate user
    user = store.users.get(student["user_id"])
    if user:
        user["is_active"] = False
        user["updated_at"] = datetime.utcnow().isoformat()

    return None


@router.post("/bulk-import", response_model=BulkImportResponse)
async def bulk_import_students(
    data: BulkImportRequest,
    current_user: dict = Depends(require_admin),
):
    """Import multiple students from CSV data."""
    success_count = 0
    error_count = 0
    errors = []

    for idx, student_data in enumerate(data.students):
        try:
            # Check if email exists
            email_exists = any(u["email"] == student_data.email for u in store.users.values())
            if email_exists:
                raise ValueError("Email already registered")

            # Validate class/section
            if student_data.class_id not in store.classes:
                raise ValueError("Class not found")

            section = store.sections.get(student_data.section_id)
            if not section or section["class_id"] != student_data.class_id:
                raise ValueError("Section not found or doesn't belong to the class")

            now = datetime.utcnow().isoformat()

            # Create user
            user_id = store.generate_id()
            store.users[user_id] = {
                "id": user_id,
                "email": student_data.email,
                "password_hash": hash_password(student_data.password),
                "role": "student",
                "first_name": student_data.first_name,
                "last_name": student_data.last_name,
                "phone": student_data.phone,
                "profile_photo_url": None,
                "is_verified": True,
                "is_active": True,
                "last_login": None,
                "created_at": now,
                "updated_at": now,
            }

            # Create student
            student_id = store.generate_id()
            store.students[student_id] = {
                "id": student_id,
                "user_id": user_id,
                "roll_number": student_data.roll_number,
                "class_id": student_data.class_id,
                "section_id": student_data.section_id,
                "admission_date": student_data.admission_date.isoformat(),
                "date_of_birth": student_data.date_of_birth.isoformat() if student_data.date_of_birth else None,
                "gender": student_data.gender.value if student_data.gender else None,
                "address": student_data.address,
                "is_archived": False,
                "created_at": now,
                "updated_at": now,
            }

            success_count += 1
        except Exception as e:
            error_count += 1
            errors.append({
                "row": idx + 1,
                "email": student_data.email,
                "error": str(e),
            })

    return BulkImportResponse(
        success_count=success_count,
        error_count=error_count,
        errors=errors,
    )


@router.get("/export", response_model=List[StudentResponse])
async def export_students(
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """Export students as list (CSV format would be handled by client)."""
    students = []
    for student in store.students.values():
        if student.get("is_archived"):
            continue
        if class_id and student["class_id"] != class_id:
            continue
        if section_id and student["section_id"] != section_id:
            continue
        students.append(get_student_response(student))

    return students


@router.post("/{student_id}/promote", response_model=StudentResponse)
async def promote_student(
    student_id: str,
    data: StudentPromoteRequest,
    current_user: dict = Depends(require_admin),
):
    """Promote student to next class."""
    student = store.students.get(student_id)
    if not student or student.get("is_archived"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Validate target class
    if data.target_class_id not in store.classes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target class not found",
        )

    # Validate target section
    section = store.sections.get(data.target_section_id)
    if not section or section["class_id"] != data.target_class_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target section not found or doesn't belong to the class",
        )

    now = datetime.utcnow().isoformat()
    student["class_id"] = data.target_class_id
    student["section_id"] = data.target_section_id
    student["updated_at"] = now

    return get_student_response(student)


@router.post("/{student_id}/transfer", response_model=StudentResponse)
async def transfer_student(
    student_id: str,
    data: StudentTransferRequest,
    current_user: dict = Depends(require_admin),
):
    """Transfer student to different section within same class."""
    student = store.students.get(student_id)
    if not student or student.get("is_archived"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Validate target section
    section = store.sections.get(data.target_section_id)
    if not section or section["class_id"] != student["class_id"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target section not found or doesn't belong to the student's class",
        )

    now = datetime.utcnow().isoformat()
    student["section_id"] = data.target_section_id
    student["updated_at"] = now

    return get_student_response(student)
