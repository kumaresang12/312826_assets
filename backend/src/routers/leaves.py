"""Leave routes."""

from uuid import uuid4
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.schemas.leave import LeaveCreate, LeaveApprove, LeaveReject, LeaveOut
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import get_current_user, require_admin_or_teacher

router = APIRouter(prefix="/api/leaves", tags=["leaves"])


def _get_leave_out(leave: dict) -> LeaveOut:
    """Convert leave dict to LeaveOut."""
    student = DB["students"].get(leave["student_id"], {})
    class_data = DB["classes"].get(student.get("class_id", ""), {})
    reviewer = DB["users"].get(leave.get("reviewed_by", ""), {})
    
    return LeaveOut(
        id=leave["id"],
        student_id=leave["student_id"],
        student_name=student.get("name", "Unknown"),
        class_name=class_data.get("name", "Unknown"),
        section=student.get("section", "Unknown"),
        start_date=leave["start_date"],
        end_date=leave["end_date"],
        reason=leave["reason"],
        type=leave["type"],
        status=leave["status"],
        reviewed_by=leave.get("reviewed_by"),
        reviewed_by_name=reviewer.get("name") if leave.get("reviewed_by") else None,
        review_remarks=leave.get("review_remarks"),
        created_at=leave["created_at"],
    )


@router.get("", response_model=list[LeaveOut])
def list_leaves(
    status_filter: str | None = Query(None, alias="status"),
    student_id: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
) -> list[LeaveOut]:
    """List leave applications."""
    leaves = list(DB["leaves"].values())
    
    # Filter by status
    if status_filter:
        leaves = [l for l in leaves if l["status"] == status_filter]
    
    # Filter by student
    if student_id:
        leaves = [l for l in leaves if l["student_id"] == student_id]
    
    # For students, only show their own leaves
    if current_user["role"] == "student":
        student_profile_id = current_user.get("student_profile_id")
        if student_profile_id:
            leaves = [l for l in leaves if l["student_id"] == student_profile_id]
    
    # For parents, only show their children's leaves
    elif current_user["role"] == "parent":
        children_ids = current_user.get("children_ids", [])
        leaves = [l for l in leaves if l["student_id"] in children_ids]
    
    return [_get_leave_out(l) for l in leaves]


@router.post("", response_model=LeaveOut, status_code=status.HTTP_201_CREATED)
def create_leave(
    data: LeaveCreate,
    current_user: dict = Depends(get_current_user),
) -> LeaveOut:
    """Create a leave application."""
    # Determine which student the leave is for
    student_id = None
    
    if current_user["role"] == "student":
        student_id = current_user.get("student_profile_id")
    elif current_user["role"] == "parent":
        # For parents, use the first child (in real app, would specify)
        children_ids = current_user.get("children_ids", [])
        if children_ids:
            student_id = children_ids[0]
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only students and parents can apply for leave",
        )
    
    if not student_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student profile not found",
        )
    
    # Validate dates
    if data.start_date > data.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date must be before or equal to end date",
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
        "created_at": date.today(),
    }
    DB["leaves"][leave_id] = leave
    
    # Create notification for teachers/admin
    for user in DB["users"].values():
        if user["role"] in ["admin", "teacher"]:
            student = DB["students"].get(student_id, {})
            notif_id = str(uuid4())
            DB["notifications"][notif_id] = {
                "id": notif_id,
                "user_id": user["id"],
                "title": "New Leave Request",
                "message": f"{student.get('name', 'A student')} has submitted a leave request.",
                "type": "info",
                "is_read": False,
                "created_at": datetime.now(),
            }
    
    return _get_leave_out(leave)


@router.get("/{leave_id}", response_model=LeaveOut)
def get_leave(
    leave_id: str,
    current_user: dict = Depends(get_current_user),
) -> LeaveOut:
    """Get a specific leave application."""
    leave = DB["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found",
        )
    
    # Check access
    if current_user["role"] == "student":
        if leave["student_id"] != current_user.get("student_profile_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )
    elif current_user["role"] == "parent":
        if leave["student_id"] not in current_user.get("children_ids", []):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )
    
    return _get_leave_out(leave)


@router.put("/{leave_id}/approve", response_model=LeaveOut)
def approve_leave(
    leave_id: str,
    data: LeaveApprove,
    current_user: dict = Depends(require_admin_or_teacher),
) -> LeaveOut:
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
            detail="Leave application has already been processed",
        )
    
    leave["status"] = "approved"
    leave["reviewed_by"] = current_user["id"]
    leave["review_remarks"] = data.review_remarks
    
    # Create notification for student
    student = DB["students"].get(leave["student_id"], {})
    if student.get("user_id"):
        notif_id = str(uuid4())
        DB["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": student["user_id"],
            "title": "Leave Approved",
            "message": f"Your leave request has been approved.",
            "type": "info",
            "is_read": False,
            "created_at": datetime.now(),
        }
    
    return _get_leave_out(leave)


@router.put("/{leave_id}/reject", response_model=LeaveOut)
def reject_leave(
    leave_id: str,
    data: LeaveReject,
    current_user: dict = Depends(require_admin_or_teacher),
) -> LeaveOut:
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
            detail="Leave application has already been processed",
        )
    
    leave["status"] = "rejected"
    leave["reviewed_by"] = current_user["id"]
    leave["review_remarks"] = data.review_remarks
    
    # Create notification for student
    student = DB["students"].get(leave["student_id"], {})
    if student.get("user_id"):
        notif_id = str(uuid4())
        DB["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": student["user_id"],
            "title": "Leave Rejected",
            "message": f"Your leave request has been rejected.",
            "type": "alert",
            "is_read": False,
            "created_at": datetime.now(),
        }
    
    return _get_leave_out(leave)
