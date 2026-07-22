import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    DashboardStats,
    EmployeeOnLeave,
    GenderApplicability,
    HalfDayPeriod,
    Holiday,
    HolidayCreate,
    HolidayUpdate,
    LeaveBalance,
    LeaveRequest,
    LeaveRequestCreate,
    LeaveStatus,
    LeaveType,
    LeaveTypeCreate,
    LeaveTypeUpdate,
    Notification,
    User,
    UserRole,
)

# In-memory storage
_store: dict = {
    "users": {},
    "leave_types": {},
    "leave_requests": {},
    "leave_balances": {},
    "holidays": {},
    "notifications": {},
}


def _generate_id() -> str:
    return str(uuid.uuid4())


def _generate_request_id() -> str:
    count = len(_store["leave_requests"]) + 1
    return f"LR-2024-{count:05d}"


# User operations
def get_user_by_id(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def get_all_users() -> list[User]:
    return list(_store["users"].values())


def get_users_by_manager(manager_id: str) -> list[User]:
    return [u for u in _store["users"].values() if u.manager_id == manager_id]


def get_users_by_department(department: str) -> list[User]:
    return [u for u in _store["users"].values() if u.department == department]


# Leave Type operations
def create_leave_type(data: LeaveTypeCreate) -> LeaveType:
    leave_type = LeaveType(
        id=_generate_id(),
        created_at=datetime.now(),
        **data.model_dump(),
    )
    _store["leave_types"][leave_type.id] = leave_type
    return leave_type


def get_leave_type_by_id(leave_type_id: str) -> Optional[LeaveType]:
    return _store["leave_types"].get(leave_type_id)


def get_all_leave_types(active_only: bool = False) -> list[LeaveType]:
    types = list(_store["leave_types"].values())
    if active_only:
        types = [t for t in types if t.is_active]
    return types


def update_leave_type(leave_type_id: str, data: LeaveTypeUpdate) -> Optional[LeaveType]:
    leave_type = _store["leave_types"].get(leave_type_id)
    if not leave_type:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(leave_type, key, value)
    
    _store["leave_types"][leave_type_id] = leave_type
    return leave_type


def delete_leave_type(leave_type_id: str) -> bool:
    if leave_type_id in _store["leave_types"]:
        del _store["leave_types"][leave_type_id]
        return True
    return False


# Leave Balance operations
def get_leave_balances(user_id: str, year: int) -> list[LeaveBalance]:
    return [
        b for b in _store["leave_balances"].values()
        if b.user_id == user_id and b.year == year
    ]


def get_leave_balance(user_id: str, leave_type_id: str, year: int) -> Optional[LeaveBalance]:
    for balance in _store["leave_balances"].values():
        if (balance.user_id == user_id and 
            balance.leave_type_id == leave_type_id and 
            balance.year == year):
            return balance
    return None


def update_leave_balance(user_id: str, leave_type_id: str, year: int, used_delta: float) -> Optional[LeaveBalance]:
    balance = get_leave_balance(user_id, leave_type_id, year)
    if balance:
        balance.used += used_delta
        balance.remaining = balance.total_entitlement - balance.used
        _store["leave_balances"][balance.id] = balance
    return balance


# Leave Request operations
def create_leave_request(user_id: str, data: LeaveRequestCreate) -> LeaveRequest:
    user = get_user_by_id(user_id)
    leave_type = get_leave_type_by_id(data.leave_type_id)
    
    days = calculate_leave_days(
        data.start_date,
        data.end_date,
        data.is_half_day,
        data.half_day_period,
        get_holiday_dates(data.start_date.year),
    )
    
    now = datetime.now()
    request = LeaveRequest(
        id=_generate_request_id(),
        user_id=user_id,
        user_name=user.name if user else "Unknown",
        user_department=user.department if user else "Unknown",
        leave_type_name=leave_type.name if leave_type else "Unknown",
        status=LeaveStatus.PENDING,
        days=days,
        attachment_urls=[],
        created_at=now,
        updated_at=now,
        **data.model_dump(),
    )
    _store["leave_requests"][request.id] = request
    
    # Create notification for manager
    if user and user.manager_id:
        create_notification(
            user.manager_id,
            "New Leave Request",
            f"{user.name} has requested {days} days of {request.leave_type_name}",
        )
    
    return request


def get_leave_request_by_id(request_id: str) -> Optional[LeaveRequest]:
    return _store["leave_requests"].get(request_id)


def get_leave_requests(
    user_id: Optional[str] = None,
    status: Optional[LeaveStatus] = None,
    year: Optional[int] = None,
    leave_type_id: Optional[str] = None,
    approver_id: Optional[str] = None,
) -> list[LeaveRequest]:
    requests = list(_store["leave_requests"].values())
    
    if user_id:
        requests = [r for r in requests if r.user_id == user_id]
    if status:
        requests = [r for r in requests if r.status == status]
    if year:
        requests = [r for r in requests if r.start_date.year == year]
    if leave_type_id:
        requests = [r for r in requests if r.leave_type_id == leave_type_id]
    
    # Sort by created_at descending
    requests.sort(key=lambda x: x.created_at, reverse=True)
    return requests


def get_team_leave_requests(manager_id: str, status: Optional[LeaveStatus] = None) -> list[LeaveRequest]:
    team_members = get_users_by_manager(manager_id)
    team_user_ids = {u.id for u in team_members}
    
    requests = [r for r in _store["leave_requests"].values() if r.user_id in team_user_ids]
    
    if status:
        requests = [r for r in requests if r.status == status]
    
    requests.sort(key=lambda x: x.created_at, reverse=True)
    return requests


def update_leave_request(
    request_id: str,
    status: LeaveStatus,
    approver_id: str,
    comment: Optional[str] = None,
) -> Optional[LeaveRequest]:
    request = _store["leave_requests"].get(request_id)
    if not request:
        return None
    
    old_status = request.status
    request.status = status
    request.approver_id = approver_id
    request.approver_comment = comment
    request.updated_at = datetime.now()
    
    _store["leave_requests"][request_id] = request
    
    # Update balance if approved
    if status == LeaveStatus.APPROVED and old_status != LeaveStatus.APPROVED:
        update_leave_balance(
            request.user_id,
            request.leave_type_id,
            request.start_date.year,
            request.days,
        )
    
    # Reverse balance if previously approved but now changed
    if old_status == LeaveStatus.APPROVED and status != LeaveStatus.APPROVED:
        update_leave_balance(
            request.user_id,
            request.leave_type_id,
            request.start_date.year,
            -request.days,
        )
    
    # Create notification for user
    approver = get_user_by_id(approver_id)
    status_text = "approved" if status == LeaveStatus.APPROVED else "rejected" if status == LeaveStatus.REJECTED else "updated"
    create_notification(
        request.user_id,
        f"Leave Request {status_text.title()}",
        f"Your leave request {request.id} has been {status_text} by {approver.name if approver else 'Admin'}",
    )
    
    return request


def cancel_leave_request(request_id: str, user_id: str) -> Optional[LeaveRequest]:
    request = _store["leave_requests"].get(request_id)
    if not request or request.user_id != user_id:
        return None
    
    if request.status != LeaveStatus.PENDING:
        return None
    
    request.status = LeaveStatus.CANCELLED
    request.updated_at = datetime.now()
    _store["leave_requests"][request_id] = request
    return request


# Holiday operations
def create_holiday(data: HolidayCreate) -> Holiday:
    holiday = Holiday(
        id=_generate_id(),
        created_at=datetime.now(),
        **data.model_dump(),
    )
    _store["holidays"][holiday.id] = holiday
    return holiday


def get_holiday_by_id(holiday_id: str) -> Optional[Holiday]:
    return _store["holidays"].get(holiday_id)


def get_all_holidays(year: Optional[int] = None) -> list[Holiday]:
    holidays = list(_store["holidays"].values())
    if year:
        holidays = [h for h in holidays if h.date.year == year]
    holidays.sort(key=lambda x: x.date)
    return holidays


def get_holiday_dates(year: int) -> list[str]:
    holidays = get_all_holidays(year)
    return [h.date.isoformat() for h in holidays]


def update_holiday(holiday_id: str, data: HolidayUpdate) -> Optional[Holiday]:
    holiday = _store["holidays"].get(holiday_id)
    if not holiday:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(holiday, key, value)
    
    _store["holidays"][holiday_id] = holiday
    return holiday


def delete_holiday(holiday_id: str) -> bool:
    if holiday_id in _store["holidays"]:
        del _store["holidays"][holiday_id]
        return True
    return False


# Notification operations
def create_notification(user_id: str, title: str, message: str) -> Notification:
    notification = Notification(
        id=_generate_id(),
        user_id=user_id,
        title=title,
        message=message,
        is_read=False,
        created_at=datetime.now(),
    )
    _store["notifications"][notification.id] = notification
    return notification


def get_user_notifications(user_id: str, unread_only: bool = False) -> list[Notification]:
    notifications = [n for n in _store["notifications"].values() if n.user_id == user_id]
    if unread_only:
        notifications = [n for n in notifications if not n.is_read]
    notifications.sort(key=lambda x: x.created_at, reverse=True)
    return notifications


def mark_notification_read(notification_id: str) -> Optional[Notification]:
    notification = _store["notifications"].get(notification_id)
    if notification:
        notification.is_read = True
        _store["notifications"][notification_id] = notification
    return notification


# Dashboard operations
def get_dashboard_stats(user_id: str, role: UserRole) -> DashboardStats:
    today = date.today()
    first_of_month = today.replace(day=1)
    seven_days_later = today + timedelta(days=7)
    
    all_requests = list(_store["leave_requests"].values())
    
    # Total leaves this month
    if role == UserRole.HR_ADMIN:
        month_requests = [r for r in all_requests 
                         if r.start_date >= first_of_month and r.status == LeaveStatus.APPROVED]
    elif role == UserRole.MANAGER:
        team_ids = {u.id for u in get_users_by_manager(user_id)}
        month_requests = [r for r in all_requests 
                         if r.user_id in team_ids and r.start_date >= first_of_month and r.status == LeaveStatus.APPROVED]
    else:
        month_requests = [r for r in all_requests 
                         if r.user_id == user_id and r.start_date >= first_of_month and r.status == LeaveStatus.APPROVED]
    
    # Pending approvals (manager/HR only)
    if role == UserRole.MANAGER:
        team_ids = {u.id for u in get_users_by_manager(user_id)}
        pending = [r for r in all_requests if r.user_id in team_ids and r.status == LeaveStatus.PENDING]
    elif role == UserRole.HR_ADMIN:
        pending = [r for r in all_requests if r.status == LeaveStatus.PENDING]
    else:
        pending = []
    
    # On leave today
    on_leave = [r for r in all_requests 
                if r.status == LeaveStatus.APPROVED and r.start_date <= today <= r.end_date]
    
    # Upcoming leaves (next 7 days)
    upcoming = [r for r in all_requests 
                if r.status == LeaveStatus.APPROVED and today < r.start_date <= seven_days_later]
    
    return DashboardStats(
        total_leaves_this_month=len(month_requests),
        pending_approvals=len(pending),
        on_leave_today=len(on_leave),
        upcoming_leaves=len(upcoming),
    )


def get_employees_on_leave_today() -> list[EmployeeOnLeave]:
    today = date.today()
    all_requests = list(_store["leave_requests"].values())
    
    on_leave_requests = [r for r in all_requests 
                         if r.status == LeaveStatus.APPROVED and r.start_date <= today <= r.end_date]
    
    result = []
    for request in on_leave_requests:
        user = get_user_by_id(request.user_id)
        if user:
            result.append(EmployeeOnLeave(
                id=user.id,
                name=user.name,
                avatar_url=user.avatar_url,
                leave_type=request.leave_type_name,
                department=user.department,
            ))
    
    return result


# Day calculation
def calculate_leave_days(
    start_date: date,
    end_date: date,
    is_half_day: bool,
    half_day_period: Optional[HalfDayPeriod],
    holidays: list[str],
    weekend_days: list[int] = [5, 6],  # Saturday=5, Sunday=6
) -> float:
    if is_half_day:
        return 0.5
    
    count = 0.0
    current = start_date
    
    while current <= end_date:
        day_of_week = current.weekday()
        date_string = current.isoformat()
        
        # Exclude weekends and holidays
        if day_of_week not in weekend_days and date_string not in holidays:
            count += 1
        
        current += timedelta(days=1)
    
    return count


# Seed data
def _seed():
    if _store["users"]:
        return  # Already seeded
    
    # Create users
    users_data = [
        {"id": "user-001", "email": "john.doe@company.com", "name": "John Doe", "role": UserRole.EMPLOYEE, "department": "Engineering", "manager_id": "user-003", "avatar_url": None},
        {"id": "user-002", "email": "sarah.miller@company.com", "name": "Sarah Miller", "role": UserRole.EMPLOYEE, "department": "Engineering", "manager_id": "user-003", "avatar_url": None},
        {"id": "user-003", "email": "mike.wilson@company.com", "name": "Mike Wilson", "role": UserRole.MANAGER, "department": "Engineering", "manager_id": None, "avatar_url": None},
        {"id": "user-004", "email": "lisa.kumar@company.com", "name": "Lisa Kumar", "role": UserRole.EMPLOYEE, "department": "Marketing", "manager_id": "user-006", "avatar_url": None},
        {"id": "user-005", "email": "tom.brown@company.com", "name": "Tom Brown", "role": UserRole.EMPLOYEE, "department": "Marketing", "manager_id": "user-006", "avatar_url": None},
        {"id": "user-006", "email": "amy.lee@company.com", "name": "Amy Lee", "role": UserRole.MANAGER, "department": "Marketing", "manager_id": None, "avatar_url": None},
        {"id": "user-007", "email": "admin@company.com", "name": "HR Administrator", "role": UserRole.HR_ADMIN, "department": "Human Resources", "manager_id": None, "avatar_url": None},
        {"id": "user-008", "email": "david.chen@company.com", "name": "David Chen", "role": UserRole.EMPLOYEE, "department": "Engineering", "manager_id": "user-003", "avatar_url": None},
    ]
    
    for user_data in users_data:
        user = User(created_at=datetime.now(), **user_data)
        _store["users"][user.id] = user
    
    # Create leave types
    leave_types_data = [
        {"name": "Annual Leave", "description": "Paid annual vacation leave", "default_entitlement": 20, "is_active": True, "is_paid": True, "requires_attachment": False, "max_consecutive_days": 15, "min_notice_days": 7, "gender_applicability": GenderApplicability.ALL, "carry_forward_max": 5, "carry_forward_expiry_months": 3},
        {"name": "Sick Leave", "description": "Leave for medical reasons", "default_entitlement": 10, "is_active": True, "is_paid": True, "requires_attachment": True, "max_consecutive_days": 5, "min_notice_days": 0, "gender_applicability": GenderApplicability.ALL, "carry_forward_max": 0, "carry_forward_expiry_months": 0},
        {"name": "Casual Leave", "description": "Short notice personal leave", "default_entitlement": 10, "is_active": True, "is_paid": True, "requires_attachment": False, "max_consecutive_days": 3, "min_notice_days": 1, "gender_applicability": GenderApplicability.ALL, "carry_forward_max": 0, "carry_forward_expiry_months": 0},
        {"name": "Unpaid Leave", "description": "Leave without pay", "default_entitlement": 999, "is_active": True, "is_paid": False, "requires_attachment": False, "max_consecutive_days": 30, "min_notice_days": 14, "gender_applicability": GenderApplicability.ALL, "carry_forward_max": 0, "carry_forward_expiry_months": 0},
        {"name": "Maternity Leave", "description": "Leave for new mothers", "default_entitlement": 90, "is_active": True, "is_paid": True, "requires_attachment": True, "max_consecutive_days": 90, "min_notice_days": 30, "gender_applicability": GenderApplicability.FEMALE, "carry_forward_max": 0, "carry_forward_expiry_months": 0},
        {"name": "Paternity Leave", "description": "Leave for new fathers", "default_entitlement": 14, "is_active": True, "is_paid": True, "requires_attachment": True, "max_consecutive_days": 14, "min_notice_days": 14, "gender_applicability": GenderApplicability.MALE, "carry_forward_max": 0, "carry_forward_expiry_months": 0},
    ]
    
    leave_type_ids = {}
    for lt_data in leave_types_data:
        lt = create_leave_type(LeaveTypeCreate(**lt_data))
        leave_type_ids[lt.name] = lt.id
    
    # Create leave balances for all users
    current_year = date.today().year
    for user in _store["users"].values():
        for lt_name, lt_id in leave_type_ids.items():
            lt = get_leave_type_by_id(lt_id)
            if lt:
                # Skip gender-specific leaves for non-matching users
                if lt.gender_applicability == GenderApplicability.FEMALE and user.role != UserRole.HR_ADMIN:
                    continue
                if lt.gender_applicability == GenderApplicability.MALE and user.role != UserRole.HR_ADMIN:
                    continue
                
                # Assign some used days for demo
                used = 0.0
                if lt_name == "Annual Leave" and user.id == "user-001":
                    used = 12.0
                elif lt_name == "Sick Leave" and user.id == "user-001":
                    used = 2.0
                elif lt_name == "Casual Leave" and user.id == "user-001":
                    used = 4.0
                elif lt_name == "Annual Leave" and user.id in ["user-002", "user-004"]:
                    used = 8.0
                elif lt_name == "Sick Leave" and user.id in ["user-002", "user-005"]:
                    used = 3.0
                
                balance = LeaveBalance(
                    id=_generate_id(),
                    user_id=user.id,
                    leave_type_id=lt_id,
                    leave_type_name=lt_name,
                    year=current_year,
                    total_entitlement=lt.default_entitlement,
                    used=used,
                    remaining=lt.default_entitlement - used,
                    carried_forward=0,
                )
                _store["leave_balances"][balance.id] = balance
    
    # Create holidays
    holidays_data = [
        {"name": "New Year's Day", "date": date(current_year, 1, 1), "description": "New Year celebration", "is_recurring": True},
        {"name": "Independence Day", "date": date(current_year, 7, 4), "description": "National holiday", "is_recurring": True},
        {"name": "Labor Day", "date": date(current_year, 9, 2), "description": "Workers' day", "is_recurring": True},
        {"name": "Thanksgiving", "date": date(current_year, 11, 28), "description": "Thanksgiving day", "is_recurring": True},
        {"name": "Christmas Day", "date": date(current_year, 12, 25), "description": "Christmas celebration", "is_recurring": True},
        {"name": "Christmas Eve", "date": date(current_year, 12, 24), "description": "Day before Christmas", "is_recurring": True},
    ]
    
    for h_data in holidays_data:
        create_holiday(HolidayCreate(**h_data))
    
    # Create sample leave requests
    today = date.today()
    
    requests_data = [
        # John's requests
        {"user_id": "user-001", "leave_type_id": leave_type_ids["Annual Leave"], "start_date": today - timedelta(days=60), "end_date": today - timedelta(days=58), "is_half_day": False, "half_day_period": None, "reason": "Family vacation planned for the long weekend. Need some time off to relax.", "status": LeaveStatus.APPROVED},
        {"user_id": "user-001", "leave_type_id": leave_type_ids["Sick Leave"], "start_date": today - timedelta(days=30), "end_date": today - timedelta(days=30), "is_half_day": False, "half_day_period": None, "reason": "Feeling unwell, need to rest and recover from a cold.", "status": LeaveStatus.APPROVED},
        {"user_id": "user-001", "leave_type_id": leave_type_ids["Annual Leave"], "start_date": today + timedelta(days=7), "end_date": today + timedelta(days=11), "is_half_day": False, "half_day_period": None, "reason": "Planning a trip with family to visit relatives out of state.", "status": LeaveStatus.PENDING},
        {"user_id": "user-001", "leave_type_id": leave_type_ids["Casual Leave"], "start_date": today - timedelta(days=15), "end_date": today - timedelta(days=15), "is_half_day": False, "half_day_period": None, "reason": "Personal appointment that cannot be rescheduled.", "status": LeaveStatus.REJECTED},
        
        # Sarah's requests - on leave today
        {"user_id": "user-002", "leave_type_id": leave_type_ids["Annual Leave"], "start_date": today - timedelta(days=1), "end_date": today + timedelta(days=1), "is_half_day": False, "half_day_period": None, "reason": "Short vacation to attend a wedding ceremony of a close friend.", "status": LeaveStatus.APPROVED},
        
        # Mike (manager) request
        {"user_id": "user-003", "leave_type_id": leave_type_ids["Sick Leave"], "start_date": today - timedelta(days=5), "end_date": today - timedelta(days=4), "is_half_day": False, "half_day_period": None, "reason": "Recovering from a minor surgery, doctor advised rest.", "status": LeaveStatus.APPROVED},
        
        # Lisa on leave today
        {"user_id": "user-004", "leave_type_id": leave_type_ids["Annual Leave"], "start_date": today, "end_date": today + timedelta(days=2), "is_half_day": False, "half_day_period": None, "reason": "Family reunion scheduled this week, traveling to hometown.", "status": LeaveStatus.APPROVED},
        
        # Tom on leave today
        {"user_id": "user-005", "leave_type_id": leave_type_ids["Casual Leave"], "start_date": today, "end_date": today, "is_half_day": False, "half_day_period": None, "reason": "Moving to a new apartment, need the day for logistics.", "status": LeaveStatus.APPROVED},
        
        # Amy (manager) on leave today
        {"user_id": "user-006", "leave_type_id": leave_type_ids["Sick Leave"], "start_date": today, "end_date": today, "is_half_day": False, "half_day_period": None, "reason": "Doctor's appointment for annual health checkup.", "status": LeaveStatus.APPROVED},
        
        # David pending request
        {"user_id": "user-008", "leave_type_id": leave_type_ids["Annual Leave"], "start_date": today + timedelta(days=14), "end_date": today + timedelta(days=18), "is_half_day": False, "half_day_period": None, "reason": "Planning international travel for a family event.", "status": LeaveStatus.PENDING},
        {"user_id": "user-008", "leave_type_id": leave_type_ids["Casual Leave"], "start_date": today + timedelta(days=3), "end_date": today + timedelta(days=3), "is_half_day": True, "half_day_period": HalfDayPeriod.MORNING, "reason": "Need morning off for a personal errand that requires attention.", "status": LeaveStatus.PENDING},
    ]
    
    for req_data in requests_data:
        status = req_data.pop("status")
        user_id = req_data.pop("user_id")
        
        request = create_leave_request(user_id, LeaveRequestCreate(**req_data))
        
        if status != LeaveStatus.PENDING:
            # Get the manager to approve
            user = get_user_by_id(user_id)
            approver_id = user.manager_id if user and user.manager_id else "user-007"
            comment = "Approved. Enjoy your time off!" if status == LeaveStatus.APPROVED else "Request denied due to team workload during this period."
            update_leave_request(request.id, status, approver_id, comment)
    
    # Create some notifications
    create_notification("user-001", "Leave Approved", "Your annual leave request for Jan 15-17 has been approved.")
    create_notification("user-001", "New Policy", "Company has updated the carry-forward policy for 2024.")
    create_notification("user-003", "New Leave Request", "John Doe has requested 5 days of Annual Leave.")
    create_notification("user-003", "New Leave Request", "David Chen has requested 5 days of Annual Leave.")


# Call seed on module load
_seed()
