"""Teacher routes."""

from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import require_admin, get_current_user
from src.schemas.teacher import TeacherCreate, TeacherUpdate, TeacherOut

router = APIRouter()


def calculate_submission_percentage(teacher_id: str) -> float:
    """Calculate attendance submission percentage for a teacher."""
    # Count submissions by this teacher
    submissions = sum(
        1
        for a in DB["attendance"].values()
        if a.get("submitted_by") == teacher_id and not a.get("is_draft")
    )
    # For demo, assume expected is submissions + 5 (to show some percentage)
    expected = submissions + 5 if submissions < 100 else submissions
    if expected == 0:
        return 100.0
    return min(100.0, round((submissions / expected) * 100, 1))


def get_class_teacher_of(teacher_id: str) -> str | None:
    """Get the class ID where this teacher is class teacher."""
    for cls in DB["classes"].values():
        if cls.get("class_teacher_id") == teacher_id:
            return cls["id"]
    return None


def teacher_to_out(teacher: dict) -> TeacherOut:
    """Convert teacher dict to TeacherOut schema."""
    class_teacher_of = get_class_teacher_of(teacher["id"])
    return TeacherOut(
        id=teacher["id"],
        name=teacher["name"],
        email=teacher["email"],
        phone=teacher.get("phone"),
        department=teacher["department"],
        assigned_classes=teacher.get("assigned_classes", []),
        assigned_subjects=teacher.get("assigned_subjects", []),
        submission_percentage=calculate_submission_percentage(teacher["id"]),
        is_class_teacher=class_teacher_of is not None,
        class_teacher_of=class_teacher_of,
        status=teacher.get("status", "active"),
    )


@router.get("", response_model=list[TeacherOut])
async def list_teachers(
    department: str | None = Query(None),
    search: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """List all teachers."""
    teachers = list(DB["teachers"].values())

    # Filter by department
    if department:
        teachers = [t for t in teachers if t.get("department") == department]

    # Search by name or email
    if search:
        search_lower = search.lower()
        teachers = [
            t
            for t in teachers
            if search_lower in t["name"].lower()
            or search_lower in t["email"].lower()
        ]

    # Sort by name
    teachers.sort(key=lambda t: t["name"])

    return [teacher_to_out(t) for t in teachers]


@router.post("", response_model=TeacherOut, status_code=status.HTTP_201_CREATED)
async def create_teacher(
    data: TeacherCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a new teacher."""
    # Check for duplicate email
    for u in DB["users"].values():
        if u["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists",
            )

    teacher_id = str(uuid4())

    # Create user account for teacher
    DB["users"][teacher_id] = {
        "id": teacher_id,
        "email": data.email,
        "password": "teacher123",
        "name": data.name,
        "role": "teacher",
        "status": "active",
        "teacher_profile_id": teacher_id,
        "created_at": datetime.now().isoformat(),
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
        "is_class_teacher": False,
        "class_teacher_of": None,
        "status": "active",
        "joining_date": datetime.now().isoformat()[:10],
    }
    DB["teachers"][teacher_id] = teacher

    return teacher_to_out(teacher)


@router.get("/{teacher_id}", response_model=TeacherOut)
async def get_teacher(
    teacher_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )

    return teacher_to_out(teacher)


@router.put("/{teacher_id}", response_model=TeacherOut)
async def update_teacher(
    teacher_id: str,
    data: TeacherUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )

    # Update fields
    if data.name is not None:
        teacher["name"] = data.name
        if teacher["user_id"] in DB["users"]:
            DB["users"][teacher["user_id"]]["name"] = data.name

    if data.email is not None:
        # Check for email uniqueness
        for u in DB["users"].values():
            if u["email"] == data.email and u["id"] != teacher["user_id"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already in use",
                )
        teacher["email"] = data.email
        if teacher["user_id"] in DB["users"]:
            DB["users"][teacher["user_id"]]["email"] = data.email

    if data.phone is not None:
        teacher["phone"] = data.phone

    if data.department is not None:
        teacher["department"] = data.department

    if data.assigned_classes is not None:
        teacher["assigned_classes"] = data.assigned_classes

    if data.assigned_subjects is not None:
        teacher["assigned_subjects"] = data.assigned_subjects

    if data.status is not None:
        teacher["status"] = data.status
        if teacher["user_id"] in DB["users"]:
            DB["users"][teacher["user_id"]]["status"] = data.status

    return teacher_to_out(teacher)


@router.delete("/{teacher_id}")
async def delete_teacher(
    teacher_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete (archive) a teacher."""
    teacher = DB["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found",
        )

    # Soft delete - set status to inactive
    teacher["status"] = "inactive"
    if teacher["user_id"] in DB["users"]:
        DB["users"][teacher["user_id"]]["status"] = "inactive"

    return {"message": "Teacher archived successfully"}
