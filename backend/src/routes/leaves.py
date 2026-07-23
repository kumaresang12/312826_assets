"""Leave routes."""

from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import get_current_user, require_admin_or_teacher, require_student_or_parent
from src.schemas.leave import LeaveCreate, LeaveUpdate, LeaveApproval, LeaveOut

router = APIRouter()


def get_student_name(student_id: str) -> str:
    """Get student name by ID."""
    student = DB["students"].get(student_id)
    return student["name"] if student else "Unknown"


def get_user_name(user_id: str) -> str:
    """Get user name by ID."""
    user = DB["users"].get(user_id)
    return user["name"] if user else None


def leave_to_out(leave: dict) -> LeaveOut:
    """Convert leave dict to LeaveOut schema."""
    return LeaveOut(
        id=leave["id"],
        student_id=leave["student_id"],
        student_name=get_student_name(leave["student_id"]),
        start_date=leave["start_date"],
        end_date=leave["end_date"],
        reason=leave["reason"],
        type=leave["type"],
        status=leave["status"],
        reviewed_by=leave.get("reviewed_by"),
        reviewed_by_name=get_user_name(leave.get("reviewed_by")) if leave.get("reviewed_by") else None,
        review_remarks=leave.get("review_remarks"),
        applied_at=leave["applied_at"],
        reviewed_at=leave.get("reviewed_at"),
    )


@router.get("", response_model=list[LeaveOut])
async def list_leaves(
    student_id: str | None = Query(None),
    status_filter: str | None = Query(None, alias="status"),
    current_user: dict = Depends(get_current_user),
):
    """List leave applications."""
    leaves = list(DB["leaves"].values())

    # Role-based filtering
    if current_user["role"] == "student":
        student_profile_id = current_user.get("student_profile_id")
        if student_profile_id:
            leaves = [l for l in leaves if l["student_id"] == student_profile_id]
    elif current_user["role"] == "parent":
        children_ids = current_user.get("children_ids", [])
        leaves = [l for l in leaves if l["student_id"] in children_ids]
    elif current_user["role"] == "teacher":
        # Teachers see leaves for students in their classes
        teacher = DB["teachers"].get(current_user.get("teacher_profile_id"))
        if teacher:
            assigned_classes = teacher.get("assigned_classes", [])
            student_ids = [
                s["id"] for s in DB["students"].values()
                if s["class_id"] in assigned_classes
            ]
            leaves = [l for l in leaves if l["student_id"] in student_ids]

    if student_id:
        leaves = [l for l in leaves if l["student_id"] == student_id]

    if status_filter:
        leaves = [l for l in leaves if l["status"] == status_filter]

    # Sort by applied_at descending
    leaves.sort(key=lambda l: l["applied_at"], reverse=True)

    return [leave_to_out(l) for l in leaves]


@router.post("", response_model=LeaveOut, status_code=status.HTTP_201_CREATED)
async def apply_leave(
    data: LeaveCreate,
    current_user: dict = Depends(get_current_user),
):
    """Apply for leave (student or parent)."""
    # Determine student ID
    student_id = None
    if current_user["role"] == "student":
        student_id = current_user.get("student_profile_id")
    elif current_user["role"] == "parent":
        # Parent must specify which child
        children_ids = current_user.get("children_ids", [])
        if not children_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No children linked to this account",
            )
        # For simplicity, use first child if not specified
        student_id = children_ids[0]
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only students and parents can apply for leave",
        )

    if not student_id or student_id not in DB["students"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student not found",
        )

    # Validate dates
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date must be after start date",
        )

    leave_id = str(uuid4())
    leave = {
        "id": leave_id,
        "student_id": student_id,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "reason": data.reason,
        "type": data.type,
        "status": "pending",
        "applied_at": datetime.now().isoformat(),
        "reviewed_by": None,
        "review_remarks": None,
        "reviewed_at": None,
    }
    DB["leaves"][leave_id] = leave

    # Create notification for class teacher
    student = DB["students"][student_id]
    cls = DB["classes"].get(student["class_id"])
    if cls and cls.get("class_teacher_id"):
        notif_id = str(uuid4())
        DB["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": cls["class_teacher_id"],
            "title": "New Leave Application",
            "message": f"{student['name']} has applied for leave from {data.start_date} to {data.end_date}",
            "type": "info",
            "is_read": False,
            "created_at": datetime.now().isoformat(),
        }

    return leave_to_out(leave)


@router.get("/{leave_id}", response_model=LeaveOut)
async def get_leave(
    leave_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific leave application."""
    leave = DB["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found",
        )

    # Check access
    if current_user["role"] == "student":
        student_profile_id = current_user.get("student_profile_id")
        if leave["student_id"] != student_profile_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )
    elif current_user["role"] == "parent":
        children_ids = current_user.get("children_ids", [])
        if leave["student_id"] not in children_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )

    return leave_to_out(leave)


@router.put("/{leave_id}/approve", response_model=LeaveOut)
async def approve_leave(
    leave_id: str,
    data: LeaveApproval,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Approve a leave application."""
    leave = DB["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found",
        )

    if leave["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Leave application is not pending",
        )

    leave["status"] = "approved"
    leave["reviewed_by"] = current_user["id"]
    leave["review_remarks"] = data.remarks
    leave["reviewed_at"] = datetime.now().isoformat()

    # Notify student
    student = DB["students"].get(leave["student_id"])
    if student and student.get("user_id"):
        notif_id = str(uuid4())
        DB["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": student["user_id"],
            "title": "Leave Approved",
            "message": f"Your leave from {leave['start_date']} to {leave['end_date']} has been approved.",
            "type": "info",
            "is_read": False,
            "created_at": datetime.now().isoformat(),
        }

    return leave_to_out(leave)


@router.put("/{leave_id}/reject", response_model=LeaveOut)
async def reject_leave(
    leave_id: str,
    data: LeaveApproval,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Reject a leave application."""
    leave = DB["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found",
        )

    if leave["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Leave application is not pending",
        )

    leave["status"] = "rejected"
    leave["reviewed_by"] = current_user["id"]
    leave["review_remarks"] = data.remarks
    leave["reviewed_at"] = datetime.now().isoformat()

    # Notify student
    student = DB["students"].get(leave["student_id"])
    if student and student.get("user_id"):
        notif_id = str(uuid4())
        DB["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": student["user_id"],
            "title": "Leave Rejected",
            "message": f"Your leave from {leave['start_date']} to {leave['end_date']} has been rejected.",
            "type": "warning",
            "is_read": False,
            "created_at": datetime.now().isoformat(),
        }

    return leave_to_out(leave)
