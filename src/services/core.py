import uuid
from datetime import datetime, date, time, timedelta
from typing import Any, Optional
from decimal import Decimal
from fastapi import HTTPException
from src.schemas import (
    EmployeeRequest, AttendanceRequest, AttendanceUpdateRequest,
    ScheduleRequest, OvertimeRequestRequest, OvertimeRequestUpdateRequest,
    AttendanceSummaryEmployee
)

# Collection names
EMPLOYEES_COLLECTION = "employees"
ATTENDANCE_COLLECTION = "attendance_records"
SCHEDULES_COLLECTION = "schedules"
OVERTIME_COLLECTION = "overtime_requests"

# Employee Functions
def create_employee(store: dict[str, Any], data: EmployeeRequest) -> dict:
    # Check for unique employee_number and email
    for emp in store[EMPLOYEES_COLLECTION].values():
        if emp["employee_number"] == data.employee_number:
            raise HTTPException(status_code=422, detail="Employee number already exists")
        if emp["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "full_name": f"{data.first_name} {data.last_name}",
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES_COLLECTION][record_id] = record
    return record

def get_employees(store: dict[str, Any], search: str = None, department: str = None,
                  employee_group: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EMPLOYEES_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("full_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("employee_number", "").lower()
        )]

    # Department filter
    if department:
        items = [i for i in items if i.get("department") == department]

    # Employee group filter
    if employee_group:
        items = [i for i in items if i.get("employee_group") == employee_group]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "employees": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    return store[EMPLOYEES_COLLECTION].get(employee_id)

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeRequest) -> Optional[dict]:
    record = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not record:
        return None
    
    # Check for unique employee_number and email (excluding current record)
    for emp_id, emp in store[EMPLOYEES_COLLECTION].items():
        if emp_id != employee_id:
            if emp["employee_number"] == data.employee_number:
                raise HTTPException(status_code=422, detail="Employee number already exists")
            if emp["email"] == data.email:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["full_name"] = f"{data.first_name} {data.last_name}"
    record["updated_at"] = datetime.utcnow()
    return record

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store[EMPLOYEES_COLLECTION]:
        return False
    # Soft delete by setting status to inactive
    store[EMPLOYEES_COLLECTION][employee_id]["status"] = "inactive"
    store[EMPLOYEES_COLLECTION][employee_id]["updated_at"] = datetime.utcnow()
    return True

# Attendance Functions
def create_attendance_record(store: dict[str, Any], data: AttendanceRequest) -> dict:
    # Validate employee exists
    employee = store[EMPLOYEES_COLLECTION].get(data.employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check for duplicate punches within 1 minute
    for record in store[ATTENDANCE_COLLECTION].values():
        if (record["employee_id"] == data.employee_id and
            abs((record["punch_time"] - data.punch_time).total_seconds()) < 60):
            raise HTTPException(status_code=422, detail="Duplicate punch within 1 minute")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate status and hours
    status = _calculate_attendance_status(store, data)
    hours_worked, overtime_hours = _calculate_hours(store, data)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "employee_name": employee["full_name"],
        "status": status,
        "hours_worked": hours_worked,
        "overtime_hours": overtime_hours,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_COLLECTION][record_id] = record
    return record

def get_attendance_records(store: dict[str, Any], employee_id: str = None,
                          date_from: str = None, date_to: str = None,
                          status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ATTENDANCE_COLLECTION].values())

    # Employee filter
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]

    # Date range filter
    if date_from:
        from_date = datetime.fromisoformat(date_from).date()
        items = [i for i in items if i.get("punch_time").date() >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to).date()
        items = [i for i in items if i.get("punch_time").date() <= to_date]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by punch_time desc
    items.sort(key=lambda i: i.get("punch_time", datetime.min), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "records": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    return store[ATTENDANCE_COLLECTION].get(record_id)

def update_attendance_record(store: dict[str, Any], record_id: str,
                           data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    # Recalculate derived fields if punch_time changed
    if data.punch_time:
        fake_request = type('obj', (object,), {
            'employee_id': record['employee_id'],
            'punch_type': record['punch_type'],
            'punch_time': data.punch_time
        })
        record["status"] = _calculate_attendance_status(store, fake_request)
        hours_worked, overtime_hours = _calculate_hours(store, fake_request)
        record["hours_worked"] = hours_worked
        record["overtime_hours"] = overtime_hours
    
    record["updated_at"] = datetime.utcnow()
    return record

# Schedule Functions
def create_schedule(store: dict[str, Any], data: ScheduleRequest) -> dict:
    # Validate employee exists
    employee = store[EMPLOYEES_COLLECTION].get(data.employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check for overlapping shifts
    for schedule in store[SCHEDULES_COLLECTION].values():
        if (schedule["employee_id"] == data.employee_id and
            schedule["shift_date"] == data.shift_date):
            raise HTTPException(status_code=422, detail="Employee already has a shift on this date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    scheduled_hours = _calculate_scheduled_hours(data.start_time, data.end_time, data.break_duration_minutes)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "employee_name": employee["full_name"],
        "scheduled_hours": scheduled_hours,
        "created_at": now,
        "updated_at": now,
    }
    store[SCHEDULES_COLLECTION][record_id] = record
    return record

def get_schedules(store: dict[str, Any], employee_id: str = None, department: str = None,
                  date_from: str = None, date_to: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[SCHEDULES_COLLECTION].values())

    # Employee filter
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]

    # Department filter
    if department:
        employee_ids = [emp_id for emp_id, emp in store[EMPLOYEES_COLLECTION].items()
                       if emp.get("department") == department]
        items = [i for i in items if i.get("employee_id") in employee_ids]

    # Date range filter
    if date_from:
        from_date = datetime.fromisoformat(date_from).date()
        items = [i for i in items if i.get("shift_date") >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to).date()
        items = [i for i in items if i.get("shift_date") <= to_date]

    # Sort by shift_date, start_time
    items.sort(key=lambda i: (i.get("shift_date", date.min), i.get("start_time", time.min)))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "schedules": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    return store[SCHEDULES_COLLECTION].get(schedule_id)

def update_schedule(store: dict[str, Any], schedule_id: str, data: ScheduleRequest) -> Optional[dict]:
    record = store[SCHEDULES_COLLECTION].get(schedule_id)
    if not record:
        return None
    
    # Check for conflicts (excluding current record)
    for sched_id, schedule in store[SCHEDULES_COLLECTION].items():
        if (sched_id != schedule_id and
            schedule["employee_id"] == data.employee_id and
            schedule["shift_date"] == data.shift_date):
            raise HTTPException(status_code=422, detail="Employee already has a shift on this date")
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["scheduled_hours"] = _calculate_scheduled_hours(
        data.start_time, data.end_time, data.break_duration_minutes)
    record["updated_at"] = datetime.utcnow()
    return record

def delete_schedule(store: dict[str, Any], schedule_id: str) -> bool:
    if schedule_id not in store[SCHEDULES_COLLECTION]:
        return False
    del store[SCHEDULES_COLLECTION][schedule_id]
    return True

# Overtime Request Functions
def create_overtime_request(store: dict[str, Any], data: OvertimeRequestRequest) -> dict:
    # Validate employee exists and is overtime eligible
    employee = store[EMPLOYEES_COLLECTION].get(data.employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    if not employee.get("overtime_eligible", False):
        raise HTTPException(status_code=422, detail="Employee is not eligible for overtime")
    
    # Validate request date is not in past
    if data.request_date < date.today():
        raise HTTPException(status_code=422, detail="Request date cannot be in the past")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "employee_name": employee["full_name"],
        "status": "pending",
        "approval_notes": None,
        "approved_by": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[OVERTIME_COLLECTION][record_id] = record
    return record

def get_overtime_requests(store: dict[str, Any], employee_id: str = None, status: str = None,
                         date_from: str = None, date_to: str = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[OVERTIME_COLLECTION].values())

    # Employee filter
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Date range filter
    if date_from:
        from_date = datetime.fromisoformat(date_from).date()
        items = [i for i in items if i.get("request_date") >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to).date()
        items = [i for i in items if i.get("request_date") <= to_date]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "requests": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_overtime_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[OVERTIME_COLLECTION].get(request_id)

def update_overtime_request(store: dict[str, Any], request_id: str,
                           data: OvertimeRequestUpdateRequest) -> Optional[dict]:
    record = store[OVERTIME_COLLECTION].get(request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise HTTPException(status_code=422, detail="Only pending requests can be updated")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    # Set approval metadata if status is being changed
    if data.status and data.status != "pending":
        record["approved_by"] = "System Admin"  # In real app, this would be the current user
        record["approved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record

# Report Functions
def get_attendance_summary_report(store: dict[str, Any], date_from: str, date_to: str,
                                 department: str = None, employee_id: str = None,
                                 format: str = "json") -> dict:
    from_date = datetime.fromisoformat(date_from).date()
    to_date = datetime.fromisoformat(date_to).date()
    
    # Get relevant employees
    employees = list(store[EMPLOYEES_COLLECTION].values())
    if department:
        employees = [emp for emp in employees if emp.get("department") == department]
    if employee_id:
        employees = [emp for emp in employees if emp["id"] == employee_id]
    
    summary_data = []
    
    for employee in employees:
        emp_id = employee["id"]
        
        # Get attendance records for this employee in date range
        attendance_records = [
            record for record in store[ATTENDANCE_COLLECTION].values()
            if (record["employee_id"] == emp_id and
                from_date <= record["punch_time"].date() <= to_date)
        ]
        
        # Calculate summary metrics
        total_hours = sum(Decimal(str(record.get("hours_worked", 0) or 0)) for record in attendance_records)
        overtime_hours = sum(Decimal(str(record.get("overtime_hours", 0) or 0)) for record in attendance_records)
        
        # Count attendance by status
        days_present = len([r for r in attendance_records if r.get("status") == "present"])
        days_absent = len([r for r in attendance_records if r.get("status") == "absent"])
        late_count = len([r for r in attendance_records if r.get("status") == "late"])
        
        summary_data.append(AttendanceSummaryEmployee(
            employee_id=emp_id,
            employee_name=employee["full_name"],
            department=employee["department"],
            total_hours=total_hours,
            overtime_hours=overtime_hours,
            days_present=days_present,
            days_absent=days_absent,
            late_count=late_count
        ))
    
    return {
        "date_from": from_date,
        "date_to": to_date,
        "total_employees": len(summary_data),
        "summary_by_employee": [emp.model_dump() for emp in summary_data]
    }

# Helper Functions
def _calculate_attendance_status(store: dict[str, Any], data) -> str:
    # Simplified logic - in real app would check against scheduled shift
    punch_hour = data.punch_time.hour
    
    if data.punch_type == "clock_in":
        if punch_hour > 9:  # Late if clocking in after 9 AM
            return "late"
        return "present"
    elif data.punch_type == "clock_out":
        if punch_hour < 17:  # Early if clocking out before 5 PM
            return "early_departure"
        return "present"
    
    return "present"

def _calculate_hours(store: dict[str, Any], data) -> tuple[Optional[Decimal], Optional[Decimal]]:
    if data.punch_type != "clock_out":
        return None, None
    
    # Find matching clock_in for the same day
    same_day_records = [
        record for record in store[ATTENDANCE_COLLECTION].values()
        if (record["employee_id"] == data.employee_id and
            record["punch_time"].date() == data.punch_time.date() and
            record["punch_type"] == "clock_in")
    ]
    
    if not same_day_records:
        return None, None
    
    # Get the latest clock_in
    clock_in_time = max(record["punch_time"] for record in same_day_records)
    
    # Calculate total hours
    total_seconds = (data.punch_time - clock_in_time).total_seconds()
    total_hours = Decimal(str(total_seconds / 3600))
    
    # Calculate overtime (simplified - over 8 hours per day)
    regular_hours = min(total_hours, Decimal("8.0"))
    overtime_hours = max(Decimal("0.0"), total_hours - Decimal("8.0"))
    
    return total_hours, overtime_hours

def _calculate_scheduled_hours(start_time: time, end_time: time, break_minutes: int) -> Decimal:
    # Convert times to datetime for calculation
    today = date.today()
    start_dt = datetime.combine(today, start_time)
    end_dt = datetime.combine(today, end_time)
    
    # Handle overnight shifts
    if end_dt <= start_dt:
        end_dt += timedelta(days=1)
    
    total_minutes = (end_dt - start_dt).total_seconds() / 60
    work_minutes = total_minutes - break_minutes
    return Decimal(str(work_minutes / 60))

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed employees
    if not store[EMPLOYEES_COLLECTION]:
        employees_data = [
            {
                "employee_number": "EMP001",
                "first_name": "John",
                "last_name": "Smith",
                "email": "john.smith@company.com",
                "phone": "555-0101",
                "department": "Engineering",
                "job_title": "Senior Developer",
                "employee_group": "full_time",
                "hourly_rate": Decimal("45.50"),
                "overtime_eligible": True,
                "hire_date": date.today() - timedelta(days=365),
                "status": "active"
            },
            {
                "employee_number": "EMP002",
                "first_name": "Sarah",
                "last_name": "Johnson",
                "email": "sarah.johnson@company.com",
                "phone": "555-0102",
                "department": "Marketing",
                "job_title": "Marketing Manager",
                "employee_group": "full_time",
                "hourly_rate": Decimal("42.00"),
                "overtime_eligible": True,
                "hire_date": date.today() - timedelta(days=180),
                "status": "active"
            },
            {
                "employee_number": "EMP003",
                "first_name": "Mike",
                "last_name": "Davis",
                "email": "mike.davis@company.com",
                "department": "Operations",
                "job_title": "Operations Specialist",
                "employee_group": "part_time",
                "hourly_rate": Decimal("28.75"),
                "overtime_eligible": False,
                "hire_date": date.today() - timedelta(days=90),
                "status": "active"
            }
        ]
        
        for emp_data in employees_data:
            from src.schemas import EmployeeRequest
            create_employee(store, EmployeeRequest(**emp_data))
    
    # Seed schedules
    if not store[SCHEDULES_COLLECTION]:
        employees = list(store[EMPLOYEES_COLLECTION].values())
        if employees:
            emp_id = employees[0]["id"]
            schedules_data = [
                {
                    "employee_id": emp_id,
                    "shift_date": date.today(),
                    "start_time": time(9, 0),
                    "end_time": time(17, 0),
                    "break_duration_minutes": 60,
                    "notes": "Regular shift"
                },
                {
                    "employee_id": emp_id,
                    "shift_date": date.today() + timedelta(days=1),
                    "start_time": time(9, 0),
                    "end_time": time(17, 0),
                    "break_duration_minutes": 60,
                    "notes": "Regular shift"
                }
            ]
            
            for sched_data in schedules_data:
                from src.schemas import ScheduleRequest
                create_schedule(store, ScheduleRequest(**sched_data))
    
    # Seed attendance records
    if not store[ATTENDANCE_COLLECTION]:
        employees = list(store[EMPLOYEES_COLLECTION].values())
        if employees:
            emp_id = employees[0]["id"]
            attendance_data = [
                {
                    "employee_id": emp_id,
                    "punch_type": "clock_in",
                    "punch_time": datetime.combine(date.today(), time(9, 5)),
                    "notes": "Arrived slightly late"
                },
                {
                    "employee_id": emp_id,
                    "punch_type": "clock_out",
                    "punch_time": datetime.combine(date.today(), time(17, 30)),
                    "notes": "Stayed late to finish project"
                }
            ]
            
            for att_data in attendance_data:
                from src.schemas import AttendanceRequest
                create_attendance_record(store, AttendanceRequest(**att_data))
    
    # Seed overtime requests
    if not store[OVERTIME_COLLECTION]:
        employees = list(store[EMPLOYEES_COLLECTION].values())
        if employees:
            overtime_eligible_emp = next((emp for emp in employees if emp.get("overtime_eligible")), None)
            if overtime_eligible_emp:
                overtime_data = [
                    {
                        "employee_id": overtime_eligible_emp["id"],
                        "request_date": date.today() + timedelta(days=7),
                        "overtime_hours": Decimal("4.0"),
                        "reason": "Critical project deadline approaching",
                        "urgency": "high"
                    }
                ]
                
                for ot_data in overtime_data:
                    from src.schemas import OvertimeRequestRequest
                    create_overtime_request(store, OvertimeRequestRequest(**ot_data))