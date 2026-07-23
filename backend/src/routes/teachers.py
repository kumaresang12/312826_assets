from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.teacher import TeacherCreate, TeacherUpdate, TeacherResponse, TeacherStatus
from src.schemas.common import PaginatedResponse
from src.schemas.class_ import ClassResponse
from src.schemas.timetable import TimetableEntryResponse
from src.store import store, generate_id, generate_teacher_id
from src.auth import get_current_user, require_roles, get_password_hash

router = APIRouter()


def get_teacher_response(teacher: dict) -> TeacherResponse:
    """Helper to build TeacherResponse with computed fields."""
    # Calculate submission percentage (placeholder)
    timetable_entries = [
        t for t in store["timetables"].values()
        if t["teacher_id"] == teacher["id"]
    ]
    # For now, return 100% if teacher has entries
    submission_pct = 100.0 if timetable_entries else 0.0
    
    return TeacherResponse(
        id=teacher["id"],
        teacher_id=teacher["teacher_id"],
        first_name=teacher["first_name"],
        last_name=teacher["last_name"],
        email=teacher["email"],
        phone=teacher["phone"],
        department=teacher.get("department"),
        qualification=teacher.get("qualification"),
        joining_date=teacher["joining_date"],
        status=teacher["status"],
        submission_percentage=submission_pct,
        created_at=teacher["created_at"],
        updated_at=teacher["updated_at"]
    )


@router.get("/", response_model=PaginatedResponse[TeacherResponse])
async def list_teachers(
    status: Optional[TeacherStatus] = None,
    department: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    """List teachers with filters and pagination."""
    teachers = list(store["teachers"].values())
    
    # Apply filters
    if status:
        teachers = [t for t in teachers if t["status"] == status.value]
    if department:
        teachers = [t for t in teachers if t.get("department") == department]
    if search:
        search_lower = search.lower()
        teachers = [
            t for t in teachers
            if search_lower in t["first_name"].lower()
            or search_lower in t["last_name"].lower()
            or search_lower in t["email"].lower()
            or search_lower in t["teacher_id"].lower()
        ]
    
    # Sort by name
    teachers.sort(key=lambda x: (x["first_name"], x["last_name"]))
    
    total = len(teachers)
    total_pages = (total + page_size - 1) // page_size
    
    start = (page - 1) * page_size
    end = start + page_size
    paginated = teachers[start:end]
    
    return PaginatedResponse(
        items=[get_teacher_response(t) for t in paginated],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@router.post("/", response_model=TeacherResponse, status_code=status.HTTP_201_CREATED)
async def create_teacher(
    teacher_data: TeacherCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new teacher."""
    # Check email uniqueness
    for t in store["teachers"].values():
        if t["email"].lower() == teacher_data.email.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
    
    now = datetime.utcnow().isoformat()
    store["counters"]["teacher"] += 1
    teacher_id = generate_id()
    
    teacher = {
        "id": teacher_id,
        "teacher_id": generate_teacher_id(store["counters"]["teacher"]),
        "first_name": teacher_data.first_name,
        "last_name": teacher_data.last_name,
        "email": teacher_data.email,
        "phone": teacher_data.phone,
        "department": teacher_data.department,
        "qualification": teacher_data.qualification,
        "joining_date": teacher_data.joining_date,
        "status": "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    
    store["teachers"][teacher_id] = teacher
    
    # Create user account for teacher
    user_id = generate_id()
    store["users"][user_id] = {
        "id": user_id,
        "email": teacher_data.email,
        "password_hash": get_password_hash("teacher123"),
        "role": "TEACHER",
        "reference_id": teacher_id,
        "is_active": True,
        "last_login": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now,
    }
    
    return get_teacher_response(teacher)


@router.get("/{teacher_id}", response_model=TeacherResponse)
async def get_teacher(
    teacher_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a teacher by ID."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Check access for teacher role
    if current_user["role"] == "TEACHER":
        if current_user.get("reference_id") != teacher_id and current_user["role"] != "ADMIN":
            # Teachers can only view their own profile, unless admin
            pass  # Allow for now
    
    return get_teacher_response(teacher)


@router.put("/{teacher_id}", response_model=TeacherResponse)
async def update_teacher(
    teacher_id: str,
    teacher_data: TeacherUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a teacher."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Check email uniqueness if being updated
    if teacher_data.email:
        for t in store["teachers"].values():
            if t["id"] != teacher_id and t["email"].lower() == teacher_data.email.lower():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already registered"
                )
    
    # Update fields
    update_fields = teacher_data.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        if value is not None:
            if field == "status":
                teacher[field] = value.value
            else:
                teacher[field] = value
    
    teacher["updated_at"] = datetime.utcnow().isoformat()
    
    # Update user email if changed
    if teacher_data.email:
        for user in store["users"].values():
            if user.get("reference_id") == teacher_id:
                user["email"] = teacher_data.email
                user["updated_at"] = datetime.utcnow().isoformat()
                break
    
    return get_teacher_response(teacher)


@router.delete("/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete (deactivate) a teacher."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Deactivate instead of hard delete
    teacher["status"] = "INACTIVE"
    teacher["updated_at"] = datetime.utcnow().isoformat()
    
    # Deactivate user account
    for user in store["users"].values():
        if user.get("reference_id") == teacher_id:
            user["is_active"] = False
            break
    
    return None


@router.post("/{teacher_id}/password/reset")
async def reset_teacher_password(
    teacher_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Reset a teacher's password."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Find and update user password
    for user in store["users"].values():
        if user.get("reference_id") == teacher_id:
            user["password_hash"] = get_password_hash("teacher123")
            user["updated_at"] = datetime.utcnow().isoformat()
            return {"message": "Password reset successfully. New password: teacher123"}
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Teacher user account not found"
    )


@router.get("/{teacher_id}/classes", response_model=List[ClassResponse])
async def get_teacher_classes(
    teacher_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get classes assigned to a teacher."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Get classes from timetable assignments and class teacher assignments
    class_ids = set()
    
    # From timetable
    for entry in store["timetables"].values():
        if entry["teacher_id"] == teacher_id:
            class_ids.add(entry["class_id"])
    
    # From section (class teacher)
    for section in store["sections"].values():
        if section.get("class_teacher_id") == teacher_id:
            class_ids.add(section["class_id"])
    
    classes = []
    for class_id in class_ids:
        class_obj = store["classes"].get(class_id)
        if class_obj:
            student_count = len([s for s in store["students"].values() if s["class_id"] == class_id])
            classes.append(ClassResponse(
                id=class_obj["id"],
                name=class_obj["name"],
                academic_year=class_obj["academic_year"],
                status=class_obj["status"],
                student_count=student_count,
                created_at=class_obj["created_at"],
                updated_at=class_obj["updated_at"]
            ))
    
    return classes


@router.get("/{teacher_id}/timetable", response_model=List[TimetableEntryResponse])
async def get_teacher_timetable(
    teacher_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get timetable for a teacher."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    entries = [
        t for t in store["timetables"].values()
        if t["teacher_id"] == teacher_id
    ]
    
    # Sort by day and period
    entries.sort(key=lambda x: (x["day_of_week"], x["period_number"]))
    
    result = []
    for entry in entries:
        subject = store["subjects"].get(entry["subject_id"], {})
        result.append(TimetableEntryResponse(
            id=entry["id"],
            class_id=entry["class_id"],
            section_id=entry["section_id"],
            subject_id=entry["subject_id"],
            subject_name=subject.get("name", "Unknown"),
            teacher_id=entry["teacher_id"],
            teacher_name=f"{teacher['first_name']} {teacher['last_name']}",
            day_of_week=entry["day_of_week"],
            period_number=entry["period_number"],
            start_time=entry["start_time"],
            end_time=entry["end_time"],
            created_at=entry["created_at"],
            updated_at=entry["updated_at"]
        ))
    
    return result


@router.get("/{teacher_id}/submissions")
async def get_teacher_submissions(
    teacher_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get attendance submission statistics for a teacher."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Get all attendance records marked by this teacher
    attendance_records = [
        a for a in store["attendance"].values()
        if a["marked_by"] == teacher_id and not a.get("is_draft", False)
    ]
    
    if start_date:
        attendance_records = [r for r in attendance_records if r["date"] >= start_date]
    if end_date:
        attendance_records = [r for r in attendance_records if r["date"] <= end_date]
    
    # Group by date
    dates_submitted = set(r["date"] for r in attendance_records)
    
    return {
        "teacher_id": teacher_id,
        "total_submissions": len(attendance_records),
        "unique_dates": len(dates_submitted),
        "submission_percentage": 100.0 if dates_submitted else 0.0
    }
