"""Teacher routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.teacher import TeacherCreate, TeacherUpdate, TeacherOut
from src.schemas.common import PaginatedResponse
from src.services.core import DB
from src.deps import get_current_user, require_admin

router = APIRouter()


def calculate_submission_percentage(teacher_id: str) -> float:
    """Calculate attendance submission percentage for a teacher."""
    total_expected = 0
    total_submitted = 0
    
    # Get teacher's assigned classes and subjects
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        return 100.0
    
    # Count submitted attendance records by this teacher
    for attendance in DB["attendance"].values():
        if attendance["submitted_by"] == teacher_id:
            total_submitted += 1
    
    # Estimate expected submissions (simplified)
    total_expected = max(total_submitted, 1)
    
    return round((total_submitted / total_expected) * 100, 1) if total_expected > 0 else 100.0


def get_class_teacher_info(teacher_id: str) -> tuple[bool, str | None]:
    """Check if teacher is a class teacher and return class name."""
    for cls in DB["classes"].values():
        if cls.get("class_teacher_id") == teacher_id:
            return True, cls["name"]
    return False, None


def teacher_to_out(teacher: dict) -> TeacherOut:
    """Convert teacher dict to TeacherOut schema."""
    is_class_teacher, class_teacher_of = get_class_teacher_info(teacher["id"])
    
    return TeacherOut(
        id=teacher["id"],
        name=teacher["name"],
        email=teacher["email"],
        phone=teacher["phone"],
        department=teacher["department"],
        assigned_classes=teacher["assigned_classes"],
        assigned_subjects=teacher["assigned_subjects"],
        submission_percentage=calculate_submission_percentage(teacher["id"]),
        is_class_teacher=is_class_teacher,
        class_teacher_of=class_teacher_of
    )


@router.get("", response_model=PaginatedResponse[TeacherOut])
async def list_teachers(
    department: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: dict = Depends(require_admin)
):
    """List teachers with optional filtering."""
    teachers = list(DB["teachers"].values())
    
    # Filter by department
    if department:
        teachers = [t for t in teachers if t["department"] == department]
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        teachers = [
            t for t in teachers 
            if search_lower in t["name"].lower() or search_lower in t["email"].lower()
        ]
    
    # Sort by name
    teachers.sort(key=lambda t: t["name"])
    
    # Pagination
    total = len(teachers)
    total_pages = (total + page_size - 1) // page_size
    start = (page - 1) * page_size
    end = start + page_size
    paginated_teachers = teachers[start:end]
    
    return PaginatedResponse(
        items=[teacher_to_out(t) for t in paginated_teachers],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@router.post("", response_model=TeacherOut, status_code=status.HTTP_201_CREATED)
async def create_teacher(
    data: TeacherCreate,
    user: dict = Depends(require_admin)
):
    """Create a new teacher."""
    # Check email uniqueness
    for u in DB["users"].values():
        if u["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already in use"
            )
    
    teacher_id = str(uuid4())
    
    # Create teacher user account
    DB["users"][teacher_id] = {
        "id": teacher_id,
        "email": data.email,
        "password": "teacher123",
        "name": data.name,
        "role": "teacher",
        "status": "active",
        "teacher_profile_id": teacher_id,
    }
    
    # Create teacher record
    teacher = {
        "id": teacher_id,
        "user_id": teacher_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "department": data.department,
        "assigned_classes": data.assigned_classes,
        "assigned_subjects": data.assigned_subjects,
    }
    
    DB["teachers"][teacher_id] = teacher
    
    return teacher_to_out(teacher)


@router.get("/{teacher_id}", response_model=TeacherOut)
async def get_teacher(
    teacher_id: str,
    user: dict = Depends(get_current_user)
):
    """Get a specific teacher by ID."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Check access: admin can view any, teacher can view own
    if user["role"] == "teacher" and user.get("teacher_profile_id") != teacher_id:
        if user["role"] != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    return teacher_to_out(teacher)


@router.put("/{teacher_id}", response_model=TeacherOut)
async def update_teacher(
    teacher_id: str,
    data: TeacherUpdate,
    user: dict = Depends(require_admin)
):
    """Update a teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    if data.name is not None:
        teacher["name"] = data.name
        # Update user name
        user_record = DB["users"].get(teacher["user_id"])
        if user_record:
            user_record["name"] = data.name
    
    if data.phone is not None:
        teacher["phone"] = data.phone
    
    if data.department is not None:
        teacher["department"] = data.department
    
    if data.assigned_classes is not None:
        teacher["assigned_classes"] = data.assigned_classes
    
    if data.assigned_subjects is not None:
        teacher["assigned_subjects"] = data.assigned_subjects
    
    return teacher_to_out(teacher)


@router.delete("/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_teacher(
    teacher_id: str,
    user: dict = Depends(require_admin)
):
    """Delete a teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Remove teacher from class teacher assignments
    for cls in DB["classes"].values():
        if cls.get("class_teacher_id") == teacher_id:
            cls["class_teacher_id"] = None
    
    # Delete teacher and associated user
    del DB["teachers"][teacher_id]
    if teacher.get("user_id") in DB["users"]:
        del DB["users"][teacher["user_id"]]
