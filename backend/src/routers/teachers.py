"""Teacher routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.teacher import TeacherCreate, TeacherUpdate, TeacherOut
from src.schemas.common import PaginatedResponse, MessageResponse
from src.store import DB
from src.deps import require_admin

router = APIRouter(prefix="/api/teachers", tags=["teachers"])


def _get_teacher_out(teacher: dict) -> TeacherOut:
    """Convert teacher dict to TeacherOut."""
    # Calculate submission percentage
    # Count expected submissions vs actual submissions
    total_expected = 0
    total_submitted = 0
    
    for att in DB["attendance"].values():
        if att.get("is_draft"):
            continue
        if att.get("submitted_by") == teacher["id"]:
            total_submitted += 1
    
    # For simplicity, assume expected = assigned_classes * 5 days * 2 subjects (simplified)
    total_expected = max(len(teacher.get("assigned_classes", [])) * 10, total_submitted)
    submission_percentage = (total_submitted / total_expected * 100) if total_expected > 0 else 100.0
    
    return TeacherOut(
        id=teacher["id"],
        name=teacher["name"],
        email=teacher["email"],
        phone=teacher["phone"],
        department=teacher["department"],
        assigned_classes=teacher.get("assigned_classes", []),
        assigned_subjects=teacher.get("assigned_subjects", []),
        submission_percentage=round(submission_percentage, 1),
        is_class_teacher=teacher.get("is_class_teacher", False),
        class_teacher_of=teacher.get("class_teacher_of"),
    )


@router.get("", response_model=PaginatedResponse[TeacherOut])
def list_teachers(
    department: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_admin),
) -> PaginatedResponse[TeacherOut]:
    """List teachers with filtering and pagination."""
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
    
    total = len(teachers)
    total_pages = (total + page_size - 1) // page_size
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    teachers = teachers[start:end]
    
    return PaginatedResponse(
        items=[_get_teacher_out(t) for t in teachers],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=TeacherOut, status_code=status.HTTP_201_CREATED)
def create_teacher(
    data: TeacherCreate,
    current_user: dict = Depends(require_admin),
) -> TeacherOut:
    """Create a new teacher."""
    # Check if email is unique
    for u in DB["users"].values():
        if u["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists",
            )
    
    teacher_id = str(uuid4())
    
    # Create user for teacher
    DB["users"][teacher_id] = {
        "id": teacher_id,
        "email": data.email,
        "password": "teacher123",
        "name": data.name,
        "role": "teacher",
        "status": "active",
        "teacher_profile_id": teacher_id,
    }
    
    # Create teacher
    teacher = {
        "id": teacher_id,
        "user_id": teacher_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "department": data.department,
        "assigned_classes": data.assigned_classes,
        "assigned_subjects": data.assigned_subjects,
        "is_class_teacher": False,
        "class_teacher_of": None,
    }
    DB["teachers"][teacher_id] = teacher
    
    return _get_teacher_out(teacher)


@router.get("/{teacher_id}", response_model=TeacherOut)
def get_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_admin),
) -> TeacherOut:
    """Get a specific teacher by ID."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )
    return _get_teacher_out(teacher)


@router.put("/{teacher_id}", response_model=TeacherOut)
def update_teacher(
    teacher_id: str,
    data: TeacherUpdate,
    current_user: dict = Depends(require_admin),
) -> TeacherOut:
    """Update a teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )
    
    if data.name is not None:
        teacher["name"] = data.name
        user = DB["users"].get(teacher.get("user_id", teacher_id))
        if user:
            user["name"] = data.name
    
    if data.email is not None:
        # Check if email is already taken
        for u in DB["users"].values():
            if u["email"] == data.email and u["id"] != teacher.get("user_id", teacher_id):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already in use",
                )
        teacher["email"] = data.email
        user = DB["users"].get(teacher.get("user_id", teacher_id))
        if user:
            user["email"] = data.email
    
    if data.phone is not None:
        teacher["phone"] = data.phone
    
    if data.department is not None:
        teacher["department"] = data.department
    
    if data.assigned_classes is not None:
        teacher["assigned_classes"] = data.assigned_classes
    
    if data.assigned_subjects is not None:
        teacher["assigned_subjects"] = data.assigned_subjects
    
    return _get_teacher_out(teacher)


@router.delete("/{teacher_id}", response_model=MessageResponse)
def delete_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_admin),
) -> MessageResponse:
    """Delete a teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )
    
    # Deactivate user
    user = DB["users"].get(teacher.get("user_id", teacher_id))
    if user:
        user["status"] = "inactive"
    
    # Remove from teachers
    del DB["teachers"][teacher_id]
    
    # Remove class teacher assignment
    for class_data in DB["classes"].values():
        if class_data.get("class_teacher_id") == teacher_id:
            class_data["class_teacher_id"] = None
    
    return MessageResponse(message="Teacher deleted successfully")
