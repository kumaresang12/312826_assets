from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    DashboardStats,
    EmployeeOnLeave,
    HealthResponse,
    Holiday,
    HolidayCreate,
    HolidayUpdate,
    LeaveBalance,
    LeaveRequest,
    LeaveRequestCreate,
    LeaveRequestUpdate,
    LeaveStatus,
    LeaveType,
    LeaveTypeCreate,
    LeaveTypeUpdate,
    LoginRequest,
    LoginResponse,
    Notification,
    User,
    UserRole,
)
from src.services.core import (
    cancel_leave_request,
    create_holiday,
    create_leave_request,
    delete_holiday,
    delete_leave_type,
    get_all_holidays,
    get_all_leave_types,
    get_all_users,
    get_dashboard_stats,
    get_employees_on_leave_today,
    get_holiday_by_id,
    get_leave_balances,
    get_leave_request_by_id,
    get_leave_requests,
    get_leave_type_by_id,
    get_team_leave_requests,
    get_user_by_email,
    get_user_by_id,
    get_user_notifications,
    get_users_by_manager,
    mark_notification_read,
    update_holiday,
    update_leave_request,
    update_leave_type,
    create_leave_type,
)

router = APIRouter()


# Health check
@router.get("/api/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(status="healthy", timestamp=datetime.now())


# Authentication
@router.post("/api/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    user = get_user_by_email(request.email)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials. User not found.")
    
    # For demo purposes, accept any password with 8+ chars
    # In production, this would verify against a hashed password
    if len(request.password) < 8:
        raise HTTPException(status_code=401, detail="Invalid credentials. Password too short.")
    
    # Verify role matches
    if user.role != request.role:
        raise HTTPException(status_code=401, detail=f"Invalid role. User is registered as {user.role.value}.")
    
    # Generate a simple token (in production, use JWT)
    token = f"token-{user.id}-{datetime.now().timestamp()}"
    
    return LoginResponse(user=user, token=token)


# Users
@router.get("/api/users", response_model=list[User])
async def list_users(
    manager_id: Optional[str] = Query(None, description="Filter by manager ID"),
):
    if manager_id:
        return get_users_by_manager(manager_id)
    return get_all_users()


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Leave Types
@router.get("/api/leave-types", response_model=list[LeaveType])
async def list_leave_types(
    active_only: bool = Query(False, description="Only return active leave types"),
):
    return get_all_leave_types(active_only=active_only)


@router.get("/api/leave-types/{leave_type_id}", response_model=LeaveType)
async def get_leave_type(leave_type_id: str):
    leave_type = get_leave_type_by_id(leave_type_id)
    if not leave_type:
        raise HTTPException(status_code=404, detail="Leave type not found")
    return leave_type


@router.post("/api/leave-types", response_model=LeaveType, status_code=201)
async def create_leave_type_endpoint(data: LeaveTypeCreate):
    return create_leave_type(data)


@router.patch("/api/leave-types/{leave_type_id}", response_model=LeaveType)
async def update_leave_type_endpoint(leave_type_id: str, data: LeaveTypeUpdate):
    leave_type = update_leave_type(leave_type_id, data)
    if not leave_type:
        raise HTTPException(status_code=404, detail="Leave type not found")
    return leave_type


@router.delete("/api/leave-types/{leave_type_id}", status_code=204)
async def delete_leave_type_endpoint(leave_type_id: str):
    if not delete_leave_type(leave_type_id):
        raise HTTPException(status_code=404, detail="Leave type not found")
    return None


# Leave Balances
@router.get("/api/users/{user_id}/leave-balances", response_model=list[LeaveBalance])
async def get_user_leave_balances(
    user_id: str,
    year: int = Query(..., description="Year to get balances for"),
):
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return get_leave_balances(user_id, year)


# Leave Requests
@router.get("/api/leave-requests", response_model=list[LeaveRequest])
async def list_leave_requests(
    user_id: Optional[str] = Query(None, description="Filter by user ID"),
    status: Optional[LeaveStatus] = Query(None, description="Filter by status"),
    year: Optional[int] = Query(None, description="Filter by year"),
    leave_type_id: Optional[str] = Query(None, description="Filter by leave type"),
):
    return get_leave_requests(
        user_id=user_id,
        status=status,
        year=year,
        leave_type_id=leave_type_id,
    )


@router.get("/api/leave-requests/{request_id}", response_model=LeaveRequest)
async def get_leave_request(request_id: str):
    request = get_leave_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request


@router.post("/api/users/{user_id}/leave-requests", response_model=LeaveRequest, status_code=201)
async def create_user_leave_request(user_id: str, data: LeaveRequestCreate):
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    leave_type = get_leave_type_by_id(data.leave_type_id)
    if not leave_type:
        raise HTTPException(status_code=400, detail="Invalid leave type")
    
    if not leave_type.is_active:
        raise HTTPException(status_code=400, detail="Leave type is not active")
    
    return create_leave_request(user_id, data)


@router.patch("/api/leave-requests/{request_id}", response_model=LeaveRequest)
async def update_leave_request_endpoint(
    request_id: str,
    data: LeaveRequestUpdate,
    approver_id: str = Query(..., description="ID of the user approving/rejecting"),
):
    request = get_leave_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    if data.status and data.status not in [LeaveStatus.APPROVED, LeaveStatus.REJECTED]:
        raise HTTPException(status_code=400, detail="Invalid status update")
    
    updated = update_leave_request(
        request_id,
        data.status,
        approver_id,
        data.approver_comment,
    )
    return updated


@router.post("/api/leave-requests/{request_id}/cancel", response_model=LeaveRequest)
async def cancel_leave_request_endpoint(
    request_id: str,
    user_id: str = Query(..., description="ID of the user cancelling"),
):
    request = get_leave_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    if request.user_id != user_id:
        raise HTTPException(status_code=403, detail="You can only cancel your own requests")
    
    if request.status != LeaveStatus.PENDING:
        raise HTTPException(status_code=400, detail="Only pending requests can be cancelled")
    
    cancelled = cancel_leave_request(request_id, user_id)
    return cancelled


# Team Leave Requests (for managers)
@router.get("/api/managers/{manager_id}/team-requests", response_model=list[LeaveRequest])
async def get_manager_team_requests(
    manager_id: str,
    status: Optional[LeaveStatus] = Query(None, description="Filter by status"),
):
    manager = get_user_by_id(manager_id)
    if not manager:
        raise HTTPException(status_code=404, detail="Manager not found")
    
    if manager.role not in [UserRole.MANAGER, UserRole.HR_ADMIN]:
        raise HTTPException(status_code=403, detail="User is not a manager")
    
    return get_team_leave_requests(manager_id, status)


# Holidays
@router.get("/api/holidays", response_model=list[Holiday])
async def list_holidays(
    year: Optional[int] = Query(None, description="Filter by year"),
):
    return get_all_holidays(year)


@router.get("/api/holidays/{holiday_id}", response_model=Holiday)
async def get_holiday(holiday_id: str):
    holiday = get_holiday_by_id(holiday_id)
    if not holiday:
        raise HTTPException(status_code=404, detail="Holiday not found")
    return holiday


@router.post("/api/holidays", response_model=Holiday, status_code=201)
async def create_holiday_endpoint(data: HolidayCreate):
    return create_holiday(data)


@router.patch("/api/holidays/{holiday_id}", response_model=Holiday)
async def update_holiday_endpoint(holiday_id: str, data: HolidayUpdate):
    holiday = update_holiday(holiday_id, data)
    if not holiday:
        raise HTTPException(status_code=404, detail="Holiday not found")
    return holiday


@router.delete("/api/holidays/{holiday_id}", status_code=204)
async def delete_holiday_endpoint(holiday_id: str):
    if not delete_holiday(holiday_id):
        raise HTTPException(status_code=404, detail="Holiday not found")
    return None


# Dashboard
@router.get("/api/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats_endpoint(
    user_id: str = Query(..., description="Current user ID"),
    role: UserRole = Query(..., description="Current user role"),
):
    return get_dashboard_stats(user_id, role)


@router.get("/api/dashboard/on-leave-today", response_model=list[EmployeeOnLeave])
async def get_on_leave_today():
    return get_employees_on_leave_today()


# Notifications
@router.get("/api/users/{user_id}/notifications", response_model=list[Notification])
async def get_notifications(
    user_id: str,
    unread_only: bool = Query(False, description="Only return unread notifications"),
):
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return get_user_notifications(user_id, unread_only)


@router.patch("/api/notifications/{notification_id}/read", response_model=Notification)
async def mark_as_read(notification_id: str):
    notification = mark_notification_read(notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification
