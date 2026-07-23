"""Leave management routes."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Header, Query, status

from src.schemas import (
    LeaveApprovalRequest,
    LeaveCreate,
    LeaveRejectionRequest,
    LeaveResponse,
    LeaveUpdate,
    MessageResponse,
    PaginatedResponse,
)
from src.routes.auth import get_current_user, require_roles
from src.services.core import _store, _indexes, _add_to_index

router = APIRouter()


def _get_leave_response(leave: dict) -> LeaveResponse:
    """Convert leave dict to response model."""
    student = _store["students"].get(leave["student_id"], {})
    
    return LeaveResponse(
        id=leave["id"],
        student_id=leave["student_id"],
        student_name=student.get("name", "Unknown"),
        applicant_id=leave["applicant_id"],
        leave_type=leave["leave_type"],
        start_date=leave["start_date"],
        end_date=leave["end_date"],
        reason=leave["reason"],
        supporting_document_url=leave.get("supporting_document_url"),
        status=leave["status"],
        reviewed_by=leave.get("reviewed_by"),
        reviewed_at=leave.get("reviewed_at"),
        rejection_reason=leave.get("rejection_reason"),
        created_at=leave["created_at"],
    )


@router.get("", response_model=PaginatedResponse)
async def list_leave_requests(
    status_filter: str | None = Query(None, alias="status"),
    student_id: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    authorization: str | None = Header(None),
):
    """List leave requests with filters."""
    from src.routes.auth import get_current_user as get_user
    
    current_user = None
    if authorization:
        try:
            current_user = get_user(authorization)
        except HTTPException:
            raise HTTPException(status_code=401, detail="Invalid token")
    
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    leave_list = list(_store["leave_requests"].values())
    
    # Filter based on role
    if current_user["role"] == "student":
        # Students can only see their own leave requests
        student = None
        for s in _store["students"].values():
            if s["user_id"] == current_user["id"]:
                student = s
                break
        if student:
            leave_list = [l for l in leave_list if l["student_id"] == student["id"]]
        else:
            leave_list = []
    elif current_user["role"] == "parent":
        # Parents can see leave requests for their children
        parent = None
        for p in _store["parents"].values():
            if p["user_id"] == current_user["id"]:
                parent = p
                break
        if parent:
            children_ids = parent.get("children_ids", [])
            leave_list = [l for l in leave_list if l["student_id"] in children_ids]
        else:
            leave_list = []
    
    # Apply filters
    if status_filter:
        leave_list = [l for l in leave_list if l["status"] == status_filter]
    if student_id:
        leave_list = [l for l in leave_list if l["student_id"] == student_id]
    
    # Sort by created_at descending
    leave_list.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(leave_list)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = leave_list[start:end]
    
    items = [_get_leave_response(l) for l in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED)
async def create_leave_request(
    data: LeaveCreate,
    authorization: str | None = Header(None),
):
    """Create a new leave request."""
    from src.routes.auth import get_current_user as get_user
    
    current_user = None
    if authorization:
        try:
            current_user = get_user(authorization)
        except HTTPException:
            raise HTTPException(status_code=401, detail="Invalid token")
    
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Determine student ID
    student_id = data.student_id
    
    if current_user["role"] == "student":
        # Students can only apply for themselves
        student = None
        for s in _store["students"].values():
            if s["user_id"] == current_user["id"]:
                student = s
                break
        if not student:
            raise HTTPException(status_code=400, detail="Student record not found")
        student_id = student["id"]
    elif current_user["role"] == "parent":
        # Parents must specify a child
        if not student_id:
            raise HTTPException(status_code=400, detail="Student ID required")
        
        # Verify parent owns this child
        parent = None
        for p in _store["parents"].values():
            if p["user_id"] == current_user["id"]:
                parent = p
                break
        if not parent or student_id not in parent.get("children_ids", []):
            raise HTTPException(status_code=403, detail="Cannot apply for this student")
    elif current_user["role"] in ["admin", "teacher"]:
        # Admin/teacher can apply on behalf of any student
        if not student_id:
            raise HTTPException(status_code=400, detail="Student ID required")
    
    # Validate student
    if student_id not in _store["students"]:
        raise HTTPException(status_code=400, detail="Invalid student ID")
    
    # Validate dates
    if data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="End date must be after start date")
    
    now = datetime.utcnow()
    leave_id = f"lv_{uuid.uuid4().hex[:12]}"
    
    leave = {
        "id": leave_id,
        "student_id": student_id,
        "applicant_id": current_user["id"],
        "leave_type": data.leave_type.value,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "reason": data.reason,
        "supporting_document_url": data.supporting_document_url,
        "status": "pending",
        "reviewed_by": None,
        "reviewed_at": None,
        "rejection_reason": None,
        "created_at": now,
    }
    _store["leave_requests"][leave_id] = leave
    _add_to_index("leave_by_student", student_id, leave_id)
    
    return _get_leave_response(leave)


@router.get("/pending", response_model=PaginatedResponse)
async def list_pending_leave_requests(
    class_id: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """List pending leave requests for approval."""
    leave_list = [l for l in _store["leave_requests"].values() if l["status"] == "pending"]
    
    # Filter by class if teacher
    if current_user["role"] == "teacher" or class_id:
        filtered = []
        for leave in leave_list:
            student = _store["students"].get(leave["student_id"])
            if student:
                if class_id and student["class_id"] != class_id:
                    continue
                # Teachers can only see their assigned classes
                if current_user["role"] == "teacher":
                    teacher = None
                    for t in _store["teachers"].values():
                        if t["user_id"] == current_user["id"]:
                            teacher = t
                            break
                    if teacher and student["class_id"] in teacher.get("assigned_classes", []):
                        filtered.append(leave)
                else:
                    filtered.append(leave)
        leave_list = filtered
    
    leave_list.sort(key=lambda x: x["created_at"])
    
    total = len(leave_list)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = leave_list[start:end]
    
    items = [_get_leave_response(l) for l in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/student/{student_id}", response_model=PaginatedResponse)
async def get_student_leave_requests(
    student_id: str,
    status_filter: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    authorization: str | None = Header(None),
):
    """Get leave requests for a specific student."""
    from src.routes.auth import get_current_user as get_user
    
    current_user = None
    if authorization:
        try:
            current_user = get_user(authorization)
        except HTTPException:
            raise HTTPException(status_code=401, detail="Invalid token")
    
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    student = _store["students"].get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check permissions
    if current_user["role"] == "student" and student["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Cannot view other students")
    
    if current_user["role"] == "parent":
        parent = None
        for p in _store["parents"].values():
            if p["user_id"] == current_user["id"]:
                parent = p
                break
        if not parent or student_id not in parent.get("children_ids", []):
            raise HTTPException(status_code=403, detail="Cannot view this student")
    
    leave_ids = _indexes.get("leave_by_student", {}).get(student_id, [])
    leave_list = [_store["leave_requests"][lid] for lid in leave_ids if lid in _store["leave_requests"]]
    
    if status_filter:
        leave_list = [l for l in leave_list if l["status"] == status_filter]
    
    leave_list.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(leave_list)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = leave_list[start:end]
    
    items = [_get_leave_response(l) for l in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/{leave_id}", response_model=LeaveResponse)
async def get_leave_request(
    leave_id: str,
    authorization: str | None = Header(None),
):
    """Get a specific leave request."""
    from src.routes.auth import get_current_user as get_user
    
    current_user = None
    if authorization:
        try:
            current_user = get_user(authorization)
        except HTTPException:
            raise HTTPException(status_code=401, detail="Invalid token")
    
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    leave = _store["leave_requests"].get(leave_id)
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    # Check permissions
    if current_user["role"] == "student":
        student = None
        for s in _store["students"].values():
            if s["user_id"] == current_user["id"]:
                student = s
                break
        if not student or leave["student_id"] != student["id"]:
            raise HTTPException(status_code=403, detail="Cannot view this leave request")
    elif current_user["role"] == "parent":
        parent = None
        for p in _store["parents"].values():
            if p["user_id"] == current_user["id"]:
                parent = p
                break
        if not parent or leave["student_id"] not in parent.get("children_ids", []):
            raise HTTPException(status_code=403, detail="Cannot view this leave request")
    
    return _get_leave_response(leave)


@router.put("/{leave_id}/approve", response_model=LeaveResponse)
async def approve_leave_request(
    leave_id: str,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Approve a leave request."""
    leave = _store["leave_requests"].get(leave_id)
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    if leave["status"] != "pending":
        raise HTTPException(status_code=400, detail="Leave request is not pending")
    
    leave["status"] = "approved"
    leave["reviewed_by"] = current_user["id"]
    leave["reviewed_at"] = datetime.utcnow()
    
    return _get_leave_response(leave)


@router.put("/{leave_id}/reject", response_model=LeaveResponse)
async def reject_leave_request(
    leave_id: str,
    data: LeaveRejectionRequest,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Reject a leave request."""
    leave = _store["leave_requests"].get(leave_id)
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    if leave["status"] != "pending":
        raise HTTPException(status_code=400, detail="Leave request is not pending")
    
    leave["status"] = "rejected"
    leave["reviewed_by"] = current_user["id"]
    leave["reviewed_at"] = datetime.utcnow()
    leave["rejection_reason"] = data.reason
    
    return _get_leave_response(leave)
