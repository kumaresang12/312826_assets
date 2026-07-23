from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.leave import (
    LeaveCreate, LeaveUpdate, LeaveResponse, LeaveApproveRequest,
    LeaveRejectRequest, LeaveStatus, ApplicantType
)
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


def get_leave_response(leave: dict) -> LeaveResponse:
    """Helper to build LeaveResponse."""
    # Get applicant name
    if leave["applicant_type"] == "STUDENT":
        applicant = store["students"].get(leave["applicant_id"], {})
    else:
        applicant = store["teachers"].get(leave["applicant_id"], {})
    
    applicant_name = f"{applicant.get('first_name', '')} {applicant.get('last_name', '')}".strip() or "Unknown"
    
    return LeaveResponse(
        id=leave["id"],
        applicant_type=leave["applicant_type"],
        applicant_id=leave["applicant_id"],
        applicant_name=applicant_name,
        start_date=leave["start_date"],
        end_date=leave["end_date"],
        reason=leave["reason"],
        leave_type=leave["leave_type"],
        status=leave["status"],
        applied_at=leave["applied_at"],
        approved_by=leave.get("approved_by"),
        approved_at=leave.get("approved_at"),
        rejection_reason=leave.get("rejection_reason"),
        created_at=leave["created_at"],
        updated_at=leave["updated_at"]
    )


@router.get("/", response_model=List[LeaveResponse])
async def list_leaves(
    status: Optional[LeaveStatus] = None,
    applicant_type: Optional[ApplicantType] = None,
    applicant_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    """List leave requests with filters."""
    leaves = list(store["leaves"].values())
    
    # Filter based on user role
    if current_user["role"] == "STUDENT":
        ref_id = current_user.get("reference_id")
        leaves = [l for l in leaves if l["applicant_id"] == ref_id]
    elif current_user["role"] == "TEACHER":
        ref_id = current_user.get("reference_id")
        # Teachers can see their own leaves and student leaves from their classes
        teacher_leaves = [l for l in leaves if l["applicant_id"] == ref_id and l["applicant_type"] == "TEACHER"]
        
        # Get students from teacher's classes
        teacher_sections = [
            s["id"] for s in store["sections"].values()
            if s.get("class_teacher_id") == ref_id
        ]
        student_ids = [
            s["id"] for s in store["students"].values()
            if s["section_id"] in teacher_sections
        ]
        student_leaves = [
            l for l in leaves
            if l["applicant_type"] == "STUDENT" and l["applicant_id"] in student_ids
        ]
        
        leaves = teacher_leaves + student_leaves
    elif current_user["role"] == "PARENT":
        ref_id = current_user.get("reference_id")
        # Get linked students
        student_ids = [
            sp["student_id"] for sp in store["student_parents"].values()
            if sp["parent_id"] == ref_id
        ]
        leaves = [
            l for l in leaves
            if l["applicant_type"] == "STUDENT" and l["applicant_id"] in student_ids
        ]
    
    # Apply filters
    if status:
        leaves = [l for l in leaves if l["status"] == status.value]
    if applicant_type:
        leaves = [l for l in leaves if l["applicant_type"] == applicant_type.value]
    if applicant_id:
        leaves = [l for l in leaves if l["applicant_id"] == applicant_id]
    if start_date:
        leaves = [l for l in leaves if l["end_date"] >= start_date]
    if end_date:
        leaves = [l for l in leaves if l["start_date"] <= end_date]
    
    # Sort by applied_at descending
    leaves.sort(key=lambda x: x["applied_at"], reverse=True)
    
    # Paginate
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated = leaves[start_idx:end_idx]
    
    return [get_leave_response(l) for l in paginated]


@router.post("/", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED)
async def create_leave(
    leave_data: LeaveCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new leave request."""
    # Validate applicant
    if leave_data.applicant_type == ApplicantType.STUDENT:
        if leave_data.applicant_id not in store["students"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student not found"
            )
        # Verify student can create leave for themselves
        if current_user["role"] == "STUDENT":
            if current_user.get("reference_id") != leave_data.applicant_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Cannot apply leave for another student"
                )
    else:
        if leave_data.applicant_id not in store["teachers"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Teacher not found"
            )
        # Verify teacher can create leave for themselves
        if current_user["role"] == "TEACHER":
            if current_user.get("reference_id") != leave_data.applicant_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Cannot apply leave for another teacher"
                )
    
    # Validate dates
    if leave_data.start_date > leave_data.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date must be before or equal to end date"
        )
    
    now = datetime.utcnow().isoformat()
    leave_id = generate_id()
    
    leave = {
        "id": leave_id,
        "applicant_type": leave_data.applicant_type.value,
        "applicant_id": leave_data.applicant_id,
        "start_date": leave_data.start_date,
        "end_date": leave_data.end_date,
        "reason": leave_data.reason,
        "leave_type": leave_data.leave_type.value,
        "status": "PENDING",
        "applied_at": now,
        "approved_by": None,
        "approved_at": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["leaves"][leave_id] = leave
    
    return get_leave_response(leave)


@router.get("/{leave_id}", response_model=LeaveResponse)
async def get_leave(
    leave_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a leave request by ID."""
    leave = store["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    
    # Check access
    if current_user["role"] == "STUDENT":
        if leave["applicant_id"] != current_user.get("reference_id"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    elif current_user["role"] == "PARENT":
        ref_id = current_user.get("reference_id")
        student_ids = [
            sp["student_id"] for sp in store["student_parents"].values()
            if sp["parent_id"] == ref_id
        ]
        if leave["applicant_id"] not in student_ids:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    return get_leave_response(leave)


@router.put("/{leave_id}", response_model=LeaveResponse)
async def update_leave(
    leave_id: str,
    leave_data: LeaveUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a leave request (only if pending)."""
    leave = store["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    
    if leave["status"] != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Can only update pending leave requests"
        )
    
    # Check if user owns this leave
    if current_user["role"] not in ["ADMIN"]:
        if leave["applicant_id"] != current_user.get("reference_id"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    # Update fields
    if leave_data.start_date is not None:
        leave["start_date"] = leave_data.start_date
    if leave_data.end_date is not None:
        leave["end_date"] = leave_data.end_date
    if leave_data.reason is not None:
        leave["reason"] = leave_data.reason
    if leave_data.leave_type is not None:
        leave["leave_type"] = leave_data.leave_type.value
    
    leave["updated_at"] = datetime.utcnow().isoformat()
    
    return get_leave_response(leave)


@router.delete("/{leave_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_leave(
    leave_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete (cancel) a leave request."""
    leave = store["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    
    if leave["status"] not in ["PENDING", "APPROVED"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel this leave request"
        )
    
    # Check access
    if current_user["role"] not in ["ADMIN"]:
        if leave["applicant_id"] != current_user.get("reference_id"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    leave["status"] = "CANCELLED"
    leave["updated_at"] = datetime.utcnow().isoformat()
    
    return None


@router.post("/{leave_id}/approve", response_model=LeaveResponse)
async def approve_leave(
    leave_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Approve a leave request."""
    leave = store["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    
    # Only admins and class teachers can approve
    if current_user["role"] == "TEACHER":
        # Check if teacher is class teacher of the student
        if leave["applicant_type"] == "STUDENT":
            student = store["students"].get(leave["applicant_id"])
            if student:
                section = store["sections"].get(student["section_id"])
                if not section or section.get("class_teacher_id") != current_user.get("reference_id"):
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Only class teacher or admin can approve"
                    )
            else:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Teachers cannot approve other teachers' leaves"
            )
    elif current_user["role"] not in ["ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    if leave["status"] != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Leave request is not pending"
        )
    
    now = datetime.utcnow().isoformat()
    leave["status"] = "APPROVED"
    leave["approved_by"] = current_user["id"]
    leave["approved_at"] = now
    leave["updated_at"] = now
    
    # Create LEAVE attendance records for approved dates
    if leave["applicant_type"] == "STUDENT":
        student = store["students"].get(leave["applicant_id"])
        if student:
            # Create attendance records for each day of leave
            from datetime import datetime as dt, timedelta
            start = dt.strptime(leave["start_date"], "%Y-%m-%d")
            end = dt.strptime(leave["end_date"], "%Y-%m-%d")
            current = start
            while current <= end:
                date_str = current.strftime("%Y-%m-%d")
                # Check if attendance doesn't exist
                existing = any(
                    a for a in store["attendance"].values()
                    if a["student_id"] == leave["applicant_id"] and a["date"] == date_str
                )
                if not existing:
                    att_id = generate_id()
                    store["attendance"][att_id] = {
                        "id": att_id,
                        "student_id": leave["applicant_id"],
                        "class_id": student["class_id"],
                        "section_id": student["section_id"],
                        "subject_id": None,
                        "date": date_str,
                        "status": "LEAVE",
                        "marked_by": current_user.get("reference_id") or current_user["id"],
                        "marked_at": now,
                        "remarks": f"Leave: {leave['reason']}",
                        "is_locked": False,
                        "is_draft": False,
                        "created_at": now,
                        "updated_at": now,
                    }
                current += timedelta(days=1)
    
    return get_leave_response(leave)


@router.post("/{leave_id}/reject", response_model=LeaveResponse)
async def reject_leave(
    leave_id: str,
    reject_data: LeaveRejectRequest,
    current_user: dict = Depends(get_current_user)
):
    """Reject a leave request."""
    leave = store["leaves"].get(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    
    # Similar access control as approve
    if current_user["role"] == "TEACHER":
        if leave["applicant_type"] == "STUDENT":
            student = store["students"].get(leave["applicant_id"])
            if student:
                section = store["sections"].get(student["section_id"])
                if not section or section.get("class_teacher_id") != current_user.get("reference_id"):
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Only class teacher or admin can reject"
                    )
            else:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Teachers cannot reject other teachers' leaves"
            )
    elif current_user["role"] not in ["ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    if leave["status"] != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Leave request is not pending"
        )
    
    now = datetime.utcnow().isoformat()
    leave["status"] = "REJECTED"
    leave["approved_by"] = current_user["id"]
    leave["approved_at"] = now
    leave["rejection_reason"] = reject_data.rejection_reason
    leave["updated_at"] = now
    
    return get_leave_response(leave)


@router.get("/pending", response_model=List[LeaveResponse])
async def get_pending_leaves(
    current_user: dict = Depends(get_current_user)
):
    """Get all pending leave requests."""
    leaves = [l for l in store["leaves"].values() if l["status"] == "PENDING"]
    
    # Filter based on user role
    if current_user["role"] == "TEACHER":
        ref_id = current_user.get("reference_id")
        # Get students from teacher's sections
        teacher_sections = [
            s["id"] for s in store["sections"].values()
            if s.get("class_teacher_id") == ref_id
        ]
        student_ids = [
            s["id"] for s in store["students"].values()
            if s["section_id"] in teacher_sections
        ]
        leaves = [
            l for l in leaves
            if l["applicant_type"] == "STUDENT" and l["applicant_id"] in student_ids
        ]
    elif current_user["role"] not in ["ADMIN"]:
        leaves = []
    
    leaves.sort(key=lambda x: x["applied_at"])
    
    return [get_leave_response(l) for l in leaves]
