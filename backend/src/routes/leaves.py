"""Leave routes."""

from uuid import uuid4
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.leave import LeaveCreate, LeaveOut
from src.services.core import DB
from src.deps import get_current_user, require_admin_or_teacher, require_student_or_parent

router = APIRouter()


def get_student_name(student_id: str) -> str:
    """Get student name from student ID."""
    student = DB["students"].get(student_id)
    return student["name"] if student else "Unknown"


def get_user_name(user_id: str | None) -> str | None:
    """Get user name from user ID."""
    if not user_id:
        return None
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
        reviewed_by_name=get_user_name(leave.get("reviewed_by")),
        review_remarks=leave.get("review_remarks"),
        created_at=leave["created_at"]
    )


@router.get("", response_model=list[LeaveOut])
async def list_leaves(
    student_id: str | None = Query(None),
    status_filter: str | None = Query(None, alias="status"),
    user: dict = Depends(get_current_user)
):
    """List leaves with optional filtering."""
    leaves = list(DB["leaves"].values())
    
    # Role-based filtering
    if user["role"] == "student":
        # Students can only see their own leaves
        student_profile_id = user.get("student_profile_id")
        leaves = [l for l in leaves if l["student_id"] == student_profile_id]
    elif user["role"] == "parent":
        # Parents can only see their children's leaves
        children_ids = user.get("children_ids", [])
        leaves = [l for l in leaves if l["student_id"] in children_ids]
    elif user["role"] == "teacher":
        # Teachers can see leaves for students in their classes
        teacher_id = user.get("teacher_profile_id")
        teacher = DB["teachers"].get(teacher_id)
        if teacher:
            assigned_class_ids = teacher.get("assigned_classes", [])
            leaves = [
                l for l in leaves 
                if DB["students"].get(l["student_id"], {}).get("class_id") in assigned_class_ids
            ]
    # Admin can see all leaves
    
    # Filter by student
    if student_id:
        leaves = [l for l in leaves if l["student_id"] == student_id]
    
    # Filter by status
    if status_filter:
        leaves = [l for l in leaves if l["status"] == status_filter]
    
    # Sort by created date descending
    leaves.sort(key=lambda l: l["created_at"], reverse=True)
    
    return [leave_to_out(l) for l in leaves]


@router.post("", response_model=LeaveOut, status_code=status.HTTP_201_CREATED)
async def apply_for_leave(
    data: LeaveCreate,
    user: dict = Depends(require_student_or_parent)
):
    """Apply for leave."""
    # Validate date range
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date must be after start date"
        )
    
    # Determine student ID
    if user["role"] == "student":
        student_id = user.get("student_profile_id")
    else:
        # Parent - need to specify which child
        # For simplicity, use first child
        children_ids = user.get("children_ids", [])
        if not children_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No children associated with this parent account"
            )
        student_id = children_ids[0]
    
    if not student_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student profile not found"
        )
    
    leave_id = str(uuid4())
    
    leave = {
        "id": leave_id,
        "student_id": student_id,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "reason": data.reason,
        "type": data.type,
        "status": "pending",
        "reviewed_by": None,
        "review_remarks": None,
        "created_at": date.today()
    }
    
    DB["leaves"][leave_id] = leave
    
    return leave_to_out(leave)


@router.get("/{leave_id}", response_model=LeaveOut)
async def get_leave(
    leave_id: str,
    user: dict = Depends(get_current_user)
):
    """Get a specific leave application."""
    leave = DB["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found"
        )
    
    # Check access
    if user["role"] == "student" and leave["student_id"] != user.get("student_profile_id"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if user["role"] == "parent" and leave["student_id"] not in user.get("children_ids", []):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    return leave_to_out(leave)


@router.put("/{leave_id}/approve", response_model=LeaveOut)
async def approve_leave(
    leave_id: str,
    remarks: str | None = Query(None),
    user: dict = Depends(require_admin_or_teacher)
):
    """Approve a leave application."""
    leave = DB["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found"
        )
    
    if leave["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Leave application is not pending"
        )
    
    leave["status"] = "approved"
    leave["reviewed_by"] = user["id"]
    leave["review_remarks"] = remarks
    
    return leave_to_out(leave)


@router.put("/{leave_id}/reject", response_model=LeaveOut)
async def reject_leave(
    leave_id: str,
    remarks: str | None = Query(None),
    user: dict = Depends(require_admin_or_teacher)
):
    """Reject a leave application."""
    leave = DB["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found"
        )
    
    if leave["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Leave application is not pending"
        )
    
    leave["status"] = "rejected"
    leave["reviewed_by"] = user["id"]
    leave["review_remarks"] = remarks
    
    return leave_to_out(leave)
