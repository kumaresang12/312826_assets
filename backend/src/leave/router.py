"""Leave router with applications and balance management endpoints."""

from datetime import datetime, date as date_type, timedelta
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.leave.schemas import (
    LeaveApplicationCreate,
    LeaveApplicationUpdate,
    LeaveApplicationResponse,
    LeaveApplicationListResponse,
    LeaveApprovalRequest,
    LeaveRejectionRequest,
    LeaveBalanceResponse,
    LeaveBalanceItem,
)
from src.store import store
from src.dependencies import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/leave", tags=["Leave"])


def get_leave_response(leave: dict) -> LeaveApplicationResponse:
    """Convert leave dict to LeaveApplicationResponse."""
    applicant = store.users.get(leave["applicant_id"], {})
    reviewer = store.users.get(leave.get("reviewed_by"), {}) if leave.get("reviewed_by") else {}

    start = date_type.fromisoformat(leave["start_date"])
    end = date_type.fromisoformat(leave["end_date"])
    days_count = (end - start).days + 1

    return LeaveApplicationResponse(
        id=leave["id"],
        applicant_id=leave["applicant_id"],
        applicant_name=f"{applicant.get('first_name', '')} {applicant.get('last_name', '')}",
        applicant_role=applicant.get("role", ""),
        leave_type=leave["leave_type"],
        start_date=start,
        end_date=end,
        days_count=days_count,
        reason=leave["reason"],
        status=leave["status"],
        reviewed_by=leave.get("reviewed_by"),
        reviewed_by_name=f"{reviewer.get('first_name', '')} {reviewer.get('last_name', '')}" if reviewer else None,
        review_remarks=leave.get("review_remarks"),
        reviewed_at=datetime.fromisoformat(leave["reviewed_at"]) if leave.get("reviewed_at") else None,
        created_at=datetime.fromisoformat(leave["created_at"]),
    )


@router.get("/applications", response_model=LeaveApplicationListResponse)
async def list_applications(
    status_filter: Optional[str] = Query(None, alias="status"),
    user_id: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """List leave applications."""
    applications = []

    for app in store.leave_applications.values():
        # Filter by user_id
        if user_id and app["applicant_id"] != user_id:
            continue

        # For students/parents, only show their own
        if current_user["role"] in ["student", "parent"]:
            if app["applicant_id"] != current_user["id"]:
                continue

        # Filter by status
        if status_filter and app["status"] != status_filter:
            continue

        applications.append(app)

    # Sort by created_at descending
    applications.sort(key=lambda a: a["created_at"], reverse=True)

    pending_count = sum(1 for a in applications if a["status"] == "pending")

    return LeaveApplicationListResponse(
        items=[get_leave_response(a) for a in applications],
        total=len(applications),
        pending_count=pending_count,
    )


@router.get("/applications/{application_id}", response_model=LeaveApplicationResponse)
async def get_application(
    application_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get leave application by ID."""
    app = store.leave_applications.get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    # Check permission
    if current_user["role"] in ["student", "parent"]:
        if app["applicant_id"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="Access denied")

    return get_leave_response(app)


@router.post("/applications", response_model=LeaveApplicationResponse, status_code=status.HTTP_201_CREATED)
async def create_application(
    data: LeaveApplicationCreate,
    current_user: dict = Depends(get_current_user),
):
    """Submit leave application."""
    now = datetime.utcnow().isoformat()

    # Check if date range is valid
    if data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="End date must be after start date")

    app_id = store.generate_id()
    store.leave_applications[app_id] = {
        "id": app_id,
        "applicant_id": current_user["id"],
        "leave_type": data.leave_type.value,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "reason": data.reason,
        "status": "pending",
        "reviewed_by": None,
        "review_remarks": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }

    return get_leave_response(store.leave_applications[app_id])


@router.put("/applications/{application_id}", response_model=LeaveApplicationResponse)
async def update_application(
    application_id: str,
    data: LeaveApplicationUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update leave application (only if pending)."""
    app = store.leave_applications.get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    if app["applicant_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Can only update your own applications")

    if app["status"] != "pending":
        raise HTTPException(status_code=400, detail="Can only update pending applications")

    now = datetime.utcnow().isoformat()

    if data.leave_type is not None:
        app["leave_type"] = data.leave_type.value
    if data.start_date is not None:
        app["start_date"] = data.start_date.isoformat()
    if data.end_date is not None:
        app["end_date"] = data.end_date.isoformat()
    if data.reason is not None:
        app["reason"] = data.reason

    app["updated_at"] = now

    return get_leave_response(app)


@router.delete("/applications/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_application(
    application_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Delete/cancel leave application."""
    app = store.leave_applications.get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    if app["applicant_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Access denied")

    if app["status"] not in ["pending", "approved"]:
        raise HTTPException(status_code=400, detail="Can only delete pending or approved applications")

    app["status"] = "cancelled"
    app["updated_at"] = datetime.utcnow().isoformat()

    return None


@router.post("/applications/{application_id}/approve", response_model=LeaveApplicationResponse)
async def approve_application(
    application_id: str,
    data: LeaveApprovalRequest,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Approve leave application."""
    app = store.leave_applications.get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    if app["status"] != "pending":
        raise HTTPException(status_code=400, detail="Application is not pending")

    now = datetime.utcnow().isoformat()

    app["status"] = "approved"
    app["reviewed_by"] = current_user["id"]
    app["review_remarks"] = data.remarks
    app["reviewed_at"] = now
    app["updated_at"] = now

    # Update leave balance
    days = (date_type.fromisoformat(app["end_date"]) - date_type.fromisoformat(app["start_date"])).days + 1
    for balance in store.leave_balances.values():
        if balance["user_id"] == app["applicant_id"] and balance["leave_type"] == app["leave_type"]:
            balance["used_days"] += days
            balance["updated_at"] = now
            break

    # Create notification for applicant
    notif_id = store.generate_id()
    store.notifications[notif_id] = {
        "id": notif_id,
        "user_id": app["applicant_id"],
        "title": "Leave Approved",
        "message": f"Your {app['leave_type']} leave has been approved.",
        "type": "success",
        "category": "leave",
        "reference_type": "leave_application",
        "reference_id": application_id,
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }

    return get_leave_response(app)


@router.post("/applications/{application_id}/reject", response_model=LeaveApplicationResponse)
async def reject_application(
    application_id: str,
    data: LeaveRejectionRequest,
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Reject leave application."""
    app = store.leave_applications.get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    if app["status"] != "pending":
        raise HTTPException(status_code=400, detail="Application is not pending")

    now = datetime.utcnow().isoformat()

    app["status"] = "rejected"
    app["reviewed_by"] = current_user["id"]
    app["review_remarks"] = data.remarks
    app["reviewed_at"] = now
    app["updated_at"] = now

    # Create notification for applicant
    notif_id = store.generate_id()
    store.notifications[notif_id] = {
        "id": notif_id,
        "user_id": app["applicant_id"],
        "title": "Leave Rejected",
        "message": f"Your {app['leave_type']} leave has been rejected. Reason: {data.remarks}",
        "type": "warning",
        "category": "leave",
        "reference_type": "leave_application",
        "reference_id": application_id,
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }

    return get_leave_response(app)


@router.get("/balance/{user_id}", response_model=LeaveBalanceResponse)
async def get_balance(
    user_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get leave balance for a user."""
    # Check permission
    if current_user["role"] in ["student", "parent"] and current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(status_code=404, detail="No active academic year")

    balances = []
    for balance in store.leave_balances.values():
        if balance["user_id"] == user_id and balance["academic_year_id"] == academic_year["id"]:
            balances.append(
                LeaveBalanceItem(
                    leave_type=balance["leave_type"],
                    total_days=balance["total_days"],
                    used_days=balance["used_days"],
                    remaining_days=balance["total_days"] - balance["used_days"],
                )
            )

    return LeaveBalanceResponse(
        user_id=user_id,
        balances=balances,
        academic_year=academic_year["name"],
    )


@router.put("/balance/{user_id}", response_model=LeaveBalanceResponse)
async def update_balance(
    user_id: str,
    data: LeaveBalanceResponse,
    current_user: dict = Depends(require_admin),
):
    """Update leave balance (admin only)."""
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(status_code=404, detail="No active academic year")

    now = datetime.utcnow().isoformat()

    for item in data.balances:
        # Find existing balance
        existing = None
        for balance in store.leave_balances.values():
            if (
                balance["user_id"] == user_id
                and balance["leave_type"] == item.leave_type.value
                and balance["academic_year_id"] == academic_year["id"]
            ):
                existing = balance
                break

        if existing:
            existing["total_days"] = item.total_days
            existing["used_days"] = item.used_days
            existing["updated_at"] = now
        else:
            balance_id = store.generate_id()
            store.leave_balances[balance_id] = {
                "id": balance_id,
                "user_id": user_id,
                "leave_type": item.leave_type.value,
                "total_days": item.total_days,
                "used_days": item.used_days,
                "academic_year_id": academic_year["id"],
                "created_at": now,
                "updated_at": now,
            }

    return await get_balance(user_id, current_user)
