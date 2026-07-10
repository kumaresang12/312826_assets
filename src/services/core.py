import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    AttendanceRecordCreate, AttendanceRecordUpdate,
    DepartmentCreate, DepartmentUpdate,
    UserCreate, UserUpdate
)
from src.database import get_store

# Collection names
ATTENDANCE_COLLECTION = "attendance_records"
DEPARTMENTS_COLLECTION = "departments"
USERS_COLLECTION = "users"

# Attendance Record operations
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreate) -> dict:
    # Check if user exists
    user = store[USERS_COLLECTION].get(data.user_id)
    if not user:
        raise ValueError("User not found")
    
    # Check for duplicate record (same user and date)
    existing = [
        r for r in store[ATTENDANCE_COLLECTION].values()
        if r["user_id"] == data.user_id and r["date"] == str(data.date)
    ]
    if existing:
        raise ValueError("Attendance record already exists for this user and date")
    
    # Validate check times
    if data.check_in_time and data.check_out_time:
        if data.check_out_time <= data.check_in_time:
            raise ValueError("Check out time must be after check in time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": data.user_id,
        "date": str(data.date),
        "status": data.status,
        "check_in_time": str(data.check_in_time) if data.check_in_time else None,
        "check_out_time": str(data.check_out_time) if data.check_out_time else None,
        "notes": data.notes,
        "approval_status": "pending",
        "approved_by": None,
        "approved_at": None,
        "approval_comments": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record.update(_add_attendance_computed_fields(store, record))
    store[ATTENDANCE_COLLECTION][record_id] = record
    return record

def get_attendance_records(
    store: dict[str, Any],
    user_id: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    approval_status: str = None,
    department_id: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ATTENDANCE_COLLECTION].values())
    
    # Add computed fields
    items = [_add_attendance_computed_fields(store, item) for item in items]
    
    # Apply filters
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_from:
        items = [i for i in items if date.fromisoformat(i.get("date")) >= date_from]
    if date_to:
        items = [i for i in items if date.fromisoformat(i.get("date")) <= date_to]
    if approval_status:
        items = [i for i in items if i.get("approval_status") == approval_status]
    if department_id:
        # Filter by department through user
        dept_users = [u["id"] for u in store[USERS_COLLECTION].values() if u.get("department_id") == department_id]
        items = [i for i in items if i.get("user_id") in dept_users]
    
    # Sort by date descending
    items.sort(key=lambda x: x.get("date", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    return _add_attendance_computed_fields(store, record)

def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordUpdate) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    # Only allow updates if not approved
    if record["approval_status"] == "approved":
        raise ValueError("Cannot update approved attendance record")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate check times if both provided
    check_in = update_data.get("check_in_time", record.get("check_in_time"))
    check_out = update_data.get("check_out_time", record.get("check_out_time"))
    if check_in and check_out:
        if str(check_out) <= str(check_in):
            raise ValueError("Check out time must be after check in time")
    
    for field, value in update_data.items():
        if field in ["check_in_time", "check_out_time"] and value:
            record[field] = str(value)
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _add_attendance_computed_fields(store, record)

def delete_attendance_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[ATTENDANCE_COLLECTION]:
        return False
    del store[ATTENDANCE_COLLECTION][record_id]
    return True

def approve_attendance_record(store: dict[str, Any], record_id: str, approver_id: str, comments: str = None) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    if record["approval_status"] != "pending":
        raise ValueError("Only pending records can be approved")
    
    record["approval_status"] = "approved"
    record["approved_by"] = approver_id
    record["approved_at"] = datetime.utcnow()
    record["approval_comments"] = comments
    record["updated_at"] = datetime.utcnow()
    
    return _add_attendance_computed_fields(store, record)

def bulk_approve_attendance(store: dict[str, Any], record_ids: List[str], approver_id: str, comments: str = None) -> dict:
    approved_count = 0
    failed_records = []
    
    for record_id in record_ids:
        try:
            result = approve_attendance_record(store, record_id, approver_id, comments)
            if result:
                approved_count += 1
            else:
                failed_records.append({"record_id": record_id, "error": "Record not found"})
        except Exception as e:
            failed_records.append({"record_id": record_id, "error": str(e)})
    
    return {
        "approved_count": approved_count,
        "failed_records": failed_records
    }

def _add_attendance_computed_fields(store: dict[str, Any], record: dict) -> dict:
    """Add computed fields to attendance record."""
    result = record.copy()
    
    # Get user info
    user = store[USERS_COLLECTION].get(record["user_id"])
    if user:
        result["user_name"] = f"{user['first_name']} {user['last_name']}"
        # Get department name
        if user.get("department_id"):
            dept = store[DEPARTMENTS_COLLECTION].get(user["department_id"])
            result["department_name"] = dept["name"] if dept else None
        else:
            result["department_name"] = None
    else:
        result["user_name"] = None
        result["department_name"] = None
    
    # Get approver name
    if record.get("approved_by"):
        approver = store[USERS_COLLECTION].get(record["approved_by"])
        result["approved_by_name"] = f"{approver['first_name']} {approver['last_name']}" if approver else None
    else:
        result["approved_by_name"] = None
    
    return result

# Department operations
def create_department(store: dict[str, Any], data: DepartmentCreate) -> dict:
    # Check for unique name and code
    existing = [
        d for d in store[DEPARTMENTS_COLLECTION].values()
        if d["name"] == data.name or d["code"] == data.code
    ]
    if existing:
        raise ValueError("Department with this name or code already exists")
    
    # Validate head_id if provided
    if data.head_id and not store[USERS_COLLECTION].get(data.head_id):
        raise ValueError("Department head user not found")
    
    dept_id = str(uuid.uuid4())
    now = datetime.utcnow()
    department = {
        "id": dept_id,
        "name": data.name,
        "code": data.code,
        "head_id": data.head_id,
        "created_at": now,
        "updated_at": now,
    }
    
    department.update(_add_department_computed_fields(store, department))
    store[DEPARTMENTS_COLLECTION][dept_id] = department
    return department

def get_departments(store: dict[str, Any]) -> List[dict]:
    departments = list(store[DEPARTMENTS_COLLECTION].values())
    return [_add_department_computed_fields(store, dept) for dept in departments]

def get_department(store: dict[str, Any], dept_id: str) -> Optional[dict]:
    department = store[DEPARTMENTS_COLLECTION].get(dept_id)
    if not department:
        return None
    return _add_department_computed_fields(store, department)

def update_department(store: dict[str, Any], dept_id: str, data: DepartmentUpdate) -> Optional[dict]:
    department = store[DEPARTMENTS_COLLECTION].get(dept_id)
    if not department:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name/code if being updated
    for field in ["name", "code"]:
        if field in update_data:
            existing = [
                d for d in store[DEPARTMENTS_COLLECTION].values()
                if d["id"] != dept_id and d[field] == update_data[field]
            ]
            if existing:
                raise ValueError(f"Department with this {field} already exists")
    
    # Validate head_id if provided
    if "head_id" in update_data and update_data["head_id"]:
        if not store[USERS_COLLECTION].get(update_data["head_id"]):
            raise ValueError("Department head user not found")
    
    for field, value in update_data.items():
        department[field] = value
    
    department["updated_at"] = datetime.utcnow()
    return _add_department_computed_fields(store, department)

def _add_department_computed_fields(store: dict[str, Any], department: dict) -> dict:
    """Add computed fields to department."""
    result = department.copy()
    
    # Get head name
    if department.get("head_id"):
        head = store[USERS_COLLECTION].get(department["head_id"])
        result["head_name"] = f"{head['first_name']} {head['last_name']}" if head else None
    else:
        result["head_name"] = None
    
    # Count active teachers
    teacher_count = len([
        u for u in store[USERS_COLLECTION].values()
        if u.get("department_id") == department["id"] and u.get("status") == "active"
    ])
    result["teacher_count"] = teacher_count
    
    return result

# User operations
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check for unique email and employee_id
    existing = [
        u for u in store[USERS_COLLECTION].values()
        if u["email"] == data.email or (data.employee_id and u.get("employee_id") == data.employee_id)
    ]
    if existing:
        raise ValueError("User with this email or employee ID already exists")
    
    # Validate department_id if provided
    if data.department_id and not store[DEPARTMENTS_COLLECTION].get(data.department_id):
        raise ValueError("Department not found")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "employee_id": data.employee_id,
        "phone": data.phone,
        "role": data.role,
        "department_id": data.department_id,
        "status": data.status,
        "hire_date": str(data.hire_date) if data.hire_date else None,
        "created_at": now,
        "updated_at": now,
    }
    
    user.update(_add_user_computed_fields(store, user))
    store[USERS_COLLECTION][user_id] = user
    return user

def get_users(
    store: dict[str, Any],
    role: str = None,
    department_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Add computed fields
    items = [_add_user_computed_fields(store, item) for item in items]
    
    # Apply filters
    if role:
        items = [i for i in items if i.get("role") == role]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last name
    items.sort(key=lambda x: x.get("last_name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    return _add_user_computed_fields(store, user)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique employee_id if being updated
    if "employee_id" in update_data and update_data["employee_id"]:
        existing = [
            u for u in store[USERS_COLLECTION].values()
            if u["id"] != user_id and u.get("employee_id") == update_data["employee_id"]
        ]
        if existing:
            raise ValueError("User with this employee ID already exists")
    
    # Validate department_id if provided
    if "department_id" in update_data and update_data["department_id"]:
        if not store[DEPARTMENTS_COLLECTION].get(update_data["department_id"]):
            raise ValueError("Department not found")
    
    for field, value in update_data.items():
        if field == "hire_date" and value:
            user[field] = str(value)
        else:
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return _add_user_computed_fields(store, user)

def _add_user_computed_fields(store: dict[str, Any], user: dict) -> dict:
    """Add computed fields to user."""
    result = user.copy()
    
    # Full name
    result["full_name"] = f"{user['first_name']} {user['last_name']}"
    
    # Department name
    if user.get("department_id"):
        dept = store[DEPARTMENTS_COLLECTION].get(user["department_id"])
        result["department_name"] = dept["name"] if dept else None
    else:
        result["department_name"] = None
    
    return result

# Reports
def get_attendance_summary(
    store: dict[str, Any],
    date_from: date,
    date_to: date,
    department_id: str = None,
    user_id: str = None
) -> dict:
    # Get attendance records in date range
    records = [
        r for r in store[ATTENDANCE_COLLECTION].values()
        if date_from <= date.fromisoformat(r["date"]) <= date_to
    ]
    
    # Apply filters
    if user_id:
        records = [r for r in records if r["user_id"] == user_id]
    elif department_id:
        # Filter by department through users
        dept_users = [u["id"] for u in store[USERS_COLLECTION].values() if u.get("department_id") == department_id]
        records = [r for r in records if r["user_id"] in dept_users]
    
    # Calculate totals
    total_days = len(records)
    present_days = len([r for r in records if r["status"] == "present"])
    absent_days = len([r for r in records if r["status"] == "absent"])
    late_days = len([r for r in records if r["status"] == "late"])
    half_days = len([r for r in records if r["status"] == "half_day"])
    sick_leave_days = len([r for r in records if r["status"] == "sick_leave"])
    
    # Calculate attendance rate
    attendance_rate = 0.0
    if total_days > 0:
        effective_present = present_days + (half_days * 0.5)
        attendance_rate = round(effective_present / total_days * 100, 2)
    
    # Department breakdown
    by_department = []
    if not department_id and not user_id:  # Only show breakdown if not filtered by dept/user
        for dept in store[DEPARTMENTS_COLLECTION].values():
            dept_users = [u["id"] for u in store[USERS_COLLECTION].values() 
                         if u.get("department_id") == dept["id"] and u.get("status") == "active"]
            dept_records = [r for r in records if r["user_id"] in dept_users]
            
            if dept_records:
                dept_total = len(dept_records)
                dept_present = len([r for r in dept_records if r["status"] == "present"])
                dept_half = len([r for r in dept_records if r["status"] == "half_day"])
                dept_rate = round((dept_present + dept_half * 0.5) / dept_total * 100, 2) if dept_total > 0 else 0.0
                
                by_department.append({
                    "department_name": dept["name"],
                    "total_teachers": len(dept_users),
                    "attendance_rate": dept_rate
                })
    
    return {
        "total_days": total_days,
        "present_days": present_days,
        "absent_days": absent_days,
        "late_days": late_days,
        "half_days": half_days,
        "sick_leave_days": sick_leave_days,
        "attendance_rate": attendance_rate,
        "by_department": by_department
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed departments
    if not store[DEPARTMENTS_COLLECTION]:
        from src.schemas import DepartmentCreate
        create_department(store, DepartmentCreate(
            name="Mathematics Department",
            code="MATH"
        ))
        create_department(store, DepartmentCreate(
            name="Science Department", 
            code="SCI"
        ))
        create_department(store, DepartmentCreate(
            name="English Department",
            code="ENG"
        ))
    
    # Seed users
    if not store[USERS_COLLECTION]:
        from src.schemas import UserCreate
        depts = list(store[DEPARTMENTS_COLLECTION].values())
        
        # Create department heads
        math_head = create_user(store, UserCreate(
            email="alice.johnson@school.edu",
            first_name="Alice",
            last_name="Johnson",
            employee_id="EMP001",
            phone="555-0101",
            role="department_head",
            department_id=depts[0]["id"],
            status="active",
            hire_date=date.today() - timedelta(days=365*3)
        ))
        
        # Update department head
        store[DEPARTMENTS_COLLECTION][depts[0]["id"]]["head_id"] = math_head["id"]
        
        # Create teachers
        create_user(store, UserCreate(
            email="bob.smith@school.edu",
            first_name="Bob", 
            last_name="Smith",
            employee_id="EMP002",
            phone="555-0102",
            role="teacher",
            department_id=depts[0]["id"],
            status="active",
            hire_date=date.today() - timedelta(days=365*2)
        ))
        
        create_user(store, UserCreate(
            email="carol.davis@school.edu",
            first_name="Carol",
            last_name="Davis", 
            employee_id="EMP003",
            phone="555-0103",
            role="teacher",
            department_id=depts[1]["id"],
            status="active",
            hire_date=date.today() - timedelta(days=365)
        ))
        
        create_user(store, UserCreate(
            email="david.wilson@school.edu",
            first_name="David",
            last_name="Wilson",
            employee_id="EMP004",
            phone="555-0104", 
            role="hr_manager",
            status="active",
            hire_date=date.today() - timedelta(days=365*4)
        ))
    
    # Seed attendance records
    if not store[ATTENDANCE_COLLECTION]:
        from src.schemas import AttendanceRecordCreate
        users = list(store[USERS_COLLECTION].values())
        teachers = [u for u in users if u["role"] in ["teacher", "department_head"]]
        
        # Create attendance records for the past week
        for i in range(7):
            record_date = date.today() - timedelta(days=i)
            for teacher in teachers:
                # Create some varied attendance patterns
                if i % 3 == 0:
                    status = "present"
                elif i % 5 == 0:
                    status = "late"
                else:
                    status = "present"
                
                create_attendance_record(store, AttendanceRecordCreate(
                    user_id=teacher["id"],
                    date=record_date,
                    status=status,
                    check_in_time="09:00" if status != "absent" else None,
                    check_out_time="17:00" if status == "present" else None,
                    notes=f"Regular day" if status == "present" else f"Status: {status}"
                ))