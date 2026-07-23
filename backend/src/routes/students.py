"""Student routes."""

from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import get_current_user, require_admin, require_admin_or_teacher
from src.schemas.student import (
    StudentCreate,
    StudentUpdate,
    StudentOut,
    StudentTransfer,
    StudentBulkImport,
    StudentBulkImportResult,
)

router = APIRouter()


def get_class_name(class_id: str) -> str:
    """Get class name by ID."""
    cls = DB["classes"].get(class_id)
    return cls["name"] if cls else "Unknown"


def calculate_attendance_percentage(student_id: str) -> float:
    """Calculate attendance percentage for a student."""
    present_count = 0
    total_count = 0

    for attendance in DB["attendance"].values():
        if attendance.get("is_draft"):
            continue
        for entry in attendance.get("entries", []):
            if entry["student_id"] == student_id:
                total_count += 1
                if entry["status"] in ["present", "late", "half_day"]:
                    present_count += 1

    if total_count == 0:
        return 100.0
    return round((present_count / total_count) * 100, 1)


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
        date_of_birth=student.get("date_of_birth"),
        parent_phone=student.get("parent_phone"),
        address=student.get("address"),
    )


@router.get("", response_model=list[StudentOut])
async def list_students(
    class_id: str | None = Query(None),
    section: str | None = Query(None),
    status: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    """List all students with optional filters."""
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
            s
            for s in students
            if search_lower in s["name"].lower()
            or search_lower in s["admission_number"].lower()
        ]

    # Role-based filtering
    if current_user["role"] == "parent":
        # Parents can only see their children
        children_ids = current_user.get("children_ids", [])
        students = [s for s in students if s["id"] in children_ids]
    elif current_user["role"] == "student":
        # Students can only see themselves
        student_profile_id = current_user.get("student_profile_id")
        students = [s for s in students if s["id"] == student_profile_id]

    # Sort by name
    students.sort(key=lambda s: s["name"])

    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = students[start:end]

    return [student_to_out(s) for s in paginated]


@router.post("", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
async def create_student(
    data: StudentCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new student."""
    # Check for duplicate admission number
    for s in DB["students"].values():
        if s["admission_number"] == data.admission_number:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admission number already exists",
            )

    # Validate class exists
    if data.class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class not found",
        )

    # Validate section exists in class
    cls = DB["classes"][data.class_id]
    if data.section not in cls["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Section {data.section} not found in class {cls['name']}",
        )

    student_id = str(uuid4())

    # Create user account for student
    DB["users"][student_id] = {
        "id": student_id,
        "email": f"student_{data.admission_number}@school.com",
        "password": "student123",
        "name": data.name,
        "role": "student",
        "status": "active",
        "student_profile_id": student_id,
        "created_at": datetime.now().isoformat(),
    }

    # Create student record
    student = {
        "id": student_id,
        "user_id": student_id,
        "name": data.name,
        "admission_number": data.admission_number,
        "class_id": data.class_id,
        "section": data.section,
        "date_of_birth": data.date_of_birth.isoformat(),
        "gender": data.gender,
        "parent_name": data.parent_name,
        "parent_email": data.parent_email,
        "parent_phone": data.parent_phone,
        "parent_id": None,
        "address": data.address,
        "status": "active",
        "enrollment_date": datetime.now().isoformat()[:10],
    }
    DB["students"][student_id] = student

    return student_to_out(student)


@router.get("/{student_id}", response_model=StudentOut)
async def get_student(
    student_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Role-based access control
    if current_user["role"] == "parent":
        children_ids = current_user.get("children_ids", [])
        if student_id not in children_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )
    elif current_user["role"] == "student":
        student_profile_id = current_user.get("student_profile_id")
        if student_id != student_profile_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )

    return student_to_out(student)


@router.put("/{student_id}", response_model=StudentOut)
async def update_student(
    student_id: str,
    data: StudentUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Update fields
    if data.name is not None:
        student["name"] = data.name
        # Also update user name
        if student["user_id"] in DB["users"]:
            DB["users"][student["user_id"]]["name"] = data.name

    if data.class_id is not None:
        if data.class_id not in DB["classes"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Class not found",
            )
        student["class_id"] = data.class_id

    if data.section is not None:
        cls = DB["classes"].get(student["class_id"])
        if cls and data.section not in cls["sections"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Section {data.section} not found in class",
            )
        student["section"] = data.section

    if data.parent_phone is not None:
        student["parent_phone"] = data.parent_phone

    if data.parent_name is not None:
        student["parent_name"] = data.parent_name

    if data.parent_email is not None:
        student["parent_email"] = data.parent_email

    if data.address is not None:
        student["address"] = data.address

    if data.status is not None:
        student["status"] = data.status
        # Also update user status
        if student["user_id"] in DB["users"]:
            DB["users"][student["user_id"]]["status"] = data.status

    return student_to_out(student)


@router.delete("/{student_id}")
async def delete_student(
    student_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete (archive) a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Soft delete - set status to inactive
    student["status"] = "inactive"
    if student["user_id"] in DB["users"]:
        DB["users"][student["user_id"]]["status"] = "inactive"

    return {"message": "Student archived successfully"}


@router.post("/bulk-import", response_model=StudentBulkImportResult)
async def bulk_import_students(
    data: StudentBulkImport,
    current_user: dict = Depends(require_admin),
):
    """Bulk import students."""
    success_count = 0
    error_count = 0
    errors = []

    for idx, student_data in enumerate(data.students):
        try:
            # Check for duplicate admission number
            duplicate = False
            for s in DB["students"].values():
                if s["admission_number"] == student_data.admission_number:
                    duplicate = True
                    break

            if duplicate:
                errors.append({
                    "row": idx + 1,
                    "admission_number": student_data.admission_number,
                    "error": "Admission number already exists",
                })
                error_count += 1
                continue

            # Validate class
            if student_data.class_id not in DB["classes"]:
                errors.append({
                    "row": idx + 1,
                    "admission_number": student_data.admission_number,
                    "error": "Class not found",
                })
                error_count += 1
                continue

            student_id = str(uuid4())

            # Create user account
            DB["users"][student_id] = {
                "id": student_id,
                "email": f"student_{student_data.admission_number}@school.com",
                "password": "student123",
                "name": student_data.name,
                "role": "student",
                "status": "active",
                "student_profile_id": student_id,
                "created_at": datetime.now().isoformat(),
            }

            # Create student record
            DB["students"][student_id] = {
                "id": student_id,
                "user_id": student_id,
                "name": student_data.name,
                "admission_number": student_data.admission_number,
                "class_id": student_data.class_id,
                "section": student_data.section,
                "date_of_birth": student_data.date_of_birth.isoformat(),
                "gender": student_data.gender,
                "parent_name": student_data.parent_name,
                "parent_email": student_data.parent_email,
                "parent_phone": student_data.parent_phone,
                "parent_id": None,
                "address": student_data.address,
                "status": "active",
                "enrollment_date": datetime.now().isoformat()[:10],
            }
            success_count += 1

        except Exception as e:
            errors.append({
                "row": idx + 1,
                "admission_number": student_data.admission_number,
                "error": str(e),
            })
            error_count += 1

    return StudentBulkImportResult(
        success_count=success_count,
        error_count=error_count,
        errors=errors,
    )


@router.post("/{student_id}/transfer", response_model=StudentOut)
async def transfer_student(
    student_id: str,
    data: StudentTransfer,
    current_user: dict = Depends(require_admin),
):
    """Transfer a student to a different class/section."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Validate target class
    if data.target_class_id not in DB["classes"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target class not found",
        )

    target_class = DB["classes"][data.target_class_id]
    if data.target_section not in target_class["sections"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Section {data.target_section} not found in target class",
        )

    # Update student
    student["class_id"] = data.target_class_id
    student["section"] = data.target_section

    return student_to_out(student)
