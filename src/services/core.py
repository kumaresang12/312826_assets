import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    EmployeeCreate, EmployeeUpdate,
    ProvisioningTaskCreate, ProvisioningTaskUpdate,
    ComplianceCheckCreate, ComplianceCheckUpdate
)
from src.database import get_store

EMPLOYEES_COLLECTION = "employees"
PROVISIONING_TASKS_COLLECTION = "provisioning_tasks"
COMPLIANCE_CHECKS_COLLECTION = "compliance_checks"

# Role package to system mappings
ROLE_PACKAGE_SYSTEMS = {
    "standard_user": ["okta", "azure_ad", "microsoft_365", "vpn", "badge"],
    "developer": ["okta", "azure_ad", "microsoft_365", "vpn", "badge", "salesforce"],
    "manager": ["okta", "azure_ad", "microsoft_365", "vpn", "badge", "salesforce", "sap_erp"],
    "executive": ["okta", "azure_ad", "microsoft_365", "salesforce", "sap_erp", "vpn", "badge"],
    "contractor": ["okta", "azure_ad", "vpn"],
}


def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store[EMPLOYEES_COLLECTION])
    return f"EMP-{count + 1:06d}"


def _get_employee_name(store: dict[str, Any], employee_id: str) -> str:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if employee:
        return f"{employee['first_name']} {employee['last_name']}"
    return "Unknown"


def _is_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for emp_id, employee in store[EMPLOYEES_COLLECTION].items():
        if employee["email"].lower() == email.lower():
            if exclude_id and emp_id == exclude_id:
                continue
            return False
    return True


def _calculate_day1_readiness_score(store: dict[str, Any], employee_id: str) -> int:
    tasks = [t for t in store[PROVISIONING_TASKS_COLLECTION].values() if t["employee_id"] == employee_id]
    checks = [c for c in store[COMPLIANCE_CHECKS_COLLECTION].values() if c["employee_id"] == employee_id]
    
    total_items = len(tasks) + len(checks)
    if total_items == 0:
        return 0
    
    completed_tasks = sum(1 for t in tasks if t["status"] == "completed")
    passed_checks = sum(1 for c in checks if c["status"] == "passed")
    
    score = int(((completed_tasks + passed_checks) / total_items) * 100)
    return min(100, max(0, score))


def _check_and_update_employee_status(store: dict[str, Any], employee_id: str) -> None:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        return
    
    tasks = [t for t in store[PROVISIONING_TASKS_COLLECTION].values() if t["employee_id"] == employee_id]
    checks = [c for c in store[COMPLIANCE_CHECKS_COLLECTION].values() if c["employee_id"] == employee_id]
    
    if not tasks and not checks:
        return
    
    all_tasks_completed = all(t["status"] == "completed" for t in tasks) if tasks else True
    all_checks_passed = all(c["status"] == "passed" for c in checks) if checks else True
    
    if all_tasks_completed and all_checks_passed:
        employee["onboarding_status"] = "completed"
        employee["updated_at"] = datetime.utcnow()
    
    employee["day1_readiness_score"] = _calculate_day1_readiness_score(store, employee_id)


# Employee Functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    if not _is_email_unique(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "employee_number": _next_employee_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "department": data.department,
        "job_title": data.job_title,
        "manager_name": data.manager_name,
        "start_date": data.start_date,
        "work_location": data.work_location,
        "role_package": data.role_package,
        "onboarding_status": "pending",
        "day1_readiness_score": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES_COLLECTION][record_id] = record
    
    # Auto-create provisioning tasks based on role_package
    systems = ROLE_PACKAGE_SYSTEMS.get(data.role_package, [])
    for system in systems:
        task_data = ProvisioningTaskCreate(
            employee_id=record_id,
            system_type=system,
            priority="medium",
            notes=None
        )
        create_provisioning_task(store, task_data)
    
    record["day1_readiness_score"] = _calculate_day1_readiness_score(store, record_id)
    
    return record


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    return store[EMPLOYEES_COLLECTION].get(employee_id)


def get_employees(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    department: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[EMPLOYEES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("onboarding_status") == status]
    
    # Department filter
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    record = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data and update_data["email"]:
        if not _is_email_unique(store, update_data["email"], exclude_id=employee_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "employee_number":  # employee_number is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["day1_readiness_score"] = _calculate_day1_readiness_score(store, employee_id)
    
    return record


def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store[EMPLOYEES_COLLECTION]:
        return False
    
    # Cascade delete provisioning tasks
    tasks_to_delete = [
        tid for tid, task in store[PROVISIONING_TASKS_COLLECTION].items()
        if task["employee_id"] == employee_id
    ]
    for tid in tasks_to_delete:
        del store[PROVISIONING_TASKS_COLLECTION][tid]
    
    # Cascade delete compliance checks
    checks_to_delete = [
        cid for cid, check in store[COMPLIANCE_CHECKS_COLLECTION].items()
        if check["employee_id"] == employee_id
    ]
    for cid in checks_to_delete:
        del store[COMPLIANCE_CHECKS_COLLECTION][cid]
    
    del store[EMPLOYEES_COLLECTION][employee_id]
    return True


# Provisioning Task Functions
def create_provisioning_task(store: dict[str, Any], data: ProvisioningTaskCreate) -> Optional[dict]:
    # Verify employee exists
    if data.employee_id not in store[EMPLOYEES_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "employee_name": _get_employee_name(store, data.employee_id),
        "system_type": data.system_type,
        "status": "pending",
        "priority": data.priority or "medium",
        "retry_count": 0,
        "max_retries": 3,
        "notes": data.notes,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PROVISIONING_TASKS_COLLECTION][record_id] = record
    
    # Update employee's readiness score
    _check_and_update_employee_status(store, data.employee_id)
    
    return record


def get_provisioning_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[PROVISIONING_TASKS_COLLECTION].get(task_id)
    if task:
        task["employee_name"] = _get_employee_name(store, task["employee_id"])
    return task


def get_provisioning_tasks(
    store: dict[str, Any],
    employee_id: Optional[str] = None,
    system_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROVISIONING_TASKS_COLLECTION].values())
    
    # Add employee_name to each item
    for item in items:
        item["employee_name"] = _get_employee_name(store, item["employee_id"])
    
    # Employee filter
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    # System type filter
    if system_type:
        items = [i for i in items if i.get("system_type") == system_type]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_provisioning_task(store: dict[str, Any], task_id: str, data: ProvisioningTaskUpdate) -> Optional[dict]:
    record = store[PROVISIONING_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # Handle status transitions
    if "status" in update_data:
        new_status = update_data["status"]
        if new_status == "in_progress" and record["status"] != "in_progress":
            record["started_at"] = now
        elif new_status in ["completed", "failed"] and record["status"] not in ["completed", "failed"]:
            record["completed_at"] = now
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = now
    record["employee_name"] = _get_employee_name(store, record["employee_id"])
    
    # Check if employee status should be updated
    _check_and_update_employee_status(store, record["employee_id"])
    
    return record


def delete_provisioning_task(store: dict[str, Any], task_id: str) -> bool:
    task = store[PROVISIONING_TASKS_COLLECTION].get(task_id)
    if not task:
        return False
    
    employee_id = task["employee_id"]
    del store[PROVISIONING_TASKS_COLLECTION][task_id]
    
    # Update employee's readiness score
    _check_and_update_employee_status(store, employee_id)
    
    return True


def retry_provisioning_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[PROVISIONING_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    if record["status"] != "failed":
        return {"error": "Can only retry failed tasks"}
    
    if record["retry_count"] >= record["max_retries"]:
        return {"error": "Maximum retries exceeded"}
    
    record["retry_count"] += 1
    record["status"] = "retrying"
    record["error_message"] = None
    record["updated_at"] = datetime.utcnow()
    record["employee_name"] = _get_employee_name(store, record["employee_id"])
    
    return record


# Compliance Check Functions
def create_compliance_check(store: dict[str, Any], data: ComplianceCheckCreate) -> Optional[dict]:
    # Verify employee exists
    if data.employee_id not in store[EMPLOYEES_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "employee_name": _get_employee_name(store, data.employee_id),
        "check_type": data.check_type,
        "status": "pending",
        "due_date": data.due_date,
        "completed_date": None,
        "vendor_name": data.vendor_name,
        "notes": data.notes,
        "verification_result": None,
        "is_overdue": data.due_date < today,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPLIANCE_CHECKS_COLLECTION][record_id] = record
    
    # Update employee's readiness score
    _check_and_update_employee_status(store, data.employee_id)
    
    return record


def get_compliance_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    check = store[COMPLIANCE_CHECKS_COLLECTION].get(check_id)
    if check:
        check["employee_name"] = _get_employee_name(store, check["employee_id"])
        check["is_overdue"] = check["due_date"] < date.today() and check["status"] == "pending"
    return check


def get_compliance_checks(
    store: dict[str, Any],
    employee_id: Optional[str] = None,
    check_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPLIANCE_CHECKS_COLLECTION].values())
    today = date.today()
    
    # Add computed fields
    for item in items:
        item["employee_name"] = _get_employee_name(store, item["employee_id"])
        item["is_overdue"] = item["due_date"] < today and item["status"] == "pending"
    
    # Employee filter
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    # Check type filter
    if check_type:
        items = [i for i in items if i.get("check_type") == check_type]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "due_date":
                return date.min
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_compliance_check(store: dict[str, Any], check_id: str, data: ComplianceCheckUpdate) -> Optional[dict]:
    record = store[COMPLIANCE_CHECKS_COLLECTION].get(check_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    today = date.today()
    
    # Handle status transitions
    if "status" in update_data:
        new_status = update_data["status"]
        if new_status in ["passed", "failed"] and "completed_date" not in update_data:
            record["completed_date"] = today
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["employee_name"] = _get_employee_name(store, record["employee_id"])
    record["is_overdue"] = record["due_date"] < today and record["status"] == "pending"
    
    # Check if employee status should be updated
    _check_and_update_employee_status(store, record["employee_id"])
    
    return record


def delete_compliance_check(store: dict[str, Any], check_id: str) -> bool:
    check = store[COMPLIANCE_CHECKS_COLLECTION].get(check_id)
    if not check:
        return False
    
    employee_id = check["employee_id"]
    del store[COMPLIANCE_CHECKS_COLLECTION][check_id]
    
    # Update employee's readiness score
    _check_and_update_employee_status(store, employee_id)
    
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    employees = list(store[EMPLOYEES_COLLECTION].values())
    tasks = list(store[PROVISIONING_TASKS_COLLECTION].values())
    checks = list(store[COMPLIANCE_CHECKS_COLLECTION].values())
    today = date.today()
    
    # Employee counts by status
    total_employees = len(employees)
    pending_employees = sum(1 for e in employees if e.get("onboarding_status") == "pending")
    in_progress_employees = sum(1 for e in employees if e.get("onboarding_status") == "in_progress")
    completed_employees = sum(1 for e in employees if e.get("onboarding_status") == "completed")
    failed_employees = sum(1 for e in employees if e.get("onboarding_status") == "failed")
    
    # Day 1 readiness rate
    day1_readiness_rate = 0.0
    if total_employees > 0:
        day1_readiness_rate = (completed_employees / total_employees) * 100
    
    # Provisioning task counts
    pending_provisioning_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    failed_provisioning_tasks = sum(1 for t in tasks if t.get("status") == "failed")
    
    # Overdue compliance checks
    overdue_compliance_checks = sum(
        1 for c in checks
        if c.get("due_date") and c["due_date"] < today and c.get("status") == "pending"
    )
    
    # Average provisioning time
    completed_tasks = [
        t for t in tasks
        if t.get("status") == "completed" and t.get("started_at") and t.get("completed_at")
    ]
    
    avg_provisioning_time_hours = 0.0
    if completed_tasks:
        total_hours = 0.0
        for task in completed_tasks:
            started = task["started_at"]
            completed = task["completed_at"]
            if isinstance(started, datetime) and isinstance(completed, datetime):
                delta = completed - started
                total_hours += delta.total_seconds() / 3600
        avg_provisioning_time_hours = total_hours / len(completed_tasks)
    
    return {
        "total_employees_onboarding": total_employees,
        "pending_employees": pending_employees,
        "in_progress_employees": in_progress_employees,
        "completed_employees": completed_employees,
        "failed_employees": failed_employees,
        "day1_readiness_rate": round(day1_readiness_rate, 2),
        "pending_provisioning_tasks": pending_provisioning_tasks,
        "failed_provisioning_tasks": failed_provisioning_tasks,
        "overdue_compliance_checks": overdue_compliance_checks,
        "avg_provisioning_time_hours": round(avg_provisioning_time_hours, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[EMPLOYEES_COLLECTION]:
        return  # Already seeded
    
    # Create sample employees
    employee1_data = EmployeeCreate(
        first_name="John",
        last_name="Smith",
        email="john.smith@company.com",
        department="Engineering",
        job_title="Senior Software Engineer",
        manager_name="Alice Johnson",
        start_date=date.today() + timedelta(days=7),
        work_location="San Francisco, CA",
        role_package="developer"
    )
    emp1 = create_employee(store, employee1_data)
    
    employee2_data = EmployeeCreate(
        first_name="Sarah",
        last_name="Williams",
        email="sarah.williams@company.com",
        department="Sales",
        job_title="Account Executive",
        manager_name="Bob Martinez",
        start_date=date.today() + timedelta(days=14),
        work_location="New York, NY",
        role_package="standard_user"
    )
    emp2 = create_employee(store, employee2_data)
    
    employee3_data = EmployeeCreate(
        first_name="Michael",
        last_name="Chen",
        email="michael.chen@company.com",
        department="Finance",
        job_title="Finance Manager",
        manager_name="Carol Davis",
        start_date=date.today() + timedelta(days=3),
        work_location="Chicago, IL",
        role_package="manager"
    )
    emp3 = create_employee(store, employee3_data)
    
    employee4_data = EmployeeCreate(
        first_name="Emily",
        last_name="Rodriguez",
        email="emily.rodriguez@company.com",
        department="Marketing",
        job_title="Marketing Director",
        manager_name="David Wilson",
        start_date=date.today() + timedelta(days=21),
        work_location="Austin, TX",
        role_package="executive"
    )
    emp4 = create_employee(store, employee4_data)
    
    employee5_data = EmployeeCreate(
        first_name="James",
        last_name="Thompson",
        email="james.thompson@contractor.com",
        department="IT",
        job_title="Security Consultant",
        manager_name="Eva Brown",
        start_date=date.today() + timedelta(days=10),
        work_location="Remote",
        role_package="contractor"
    )
    emp5 = create_employee(store, employee5_data)
    
    # Create compliance checks for employees
    compliance_types = ["background_check", "i9_verification", "drug_screen", "offer_letter", "budget_approval"]
    
    for emp in [emp1, emp2, emp3, emp4, emp5]:
        if "error" in emp:
            continue
        for check_type in compliance_types[:3]:  # Add 3 compliance checks per employee
            check_data = ComplianceCheckCreate(
                employee_id=emp["id"],
                check_type=check_type,
                due_date=date.today() + timedelta(days=5),
                vendor_name="Background Check Inc" if check_type == "background_check" else None,
                notes=f"Initial {check_type.replace('_', ' ')} for new hire"
            )
            create_compliance_check(store, check_data)
    
    # Update some tasks and checks to show various statuses
    if emp1 and "id" in emp1:
        tasks = [t for t in store[PROVISIONING_TASKS_COLLECTION].values() if t["employee_id"] == emp1["id"]]
        if len(tasks) >= 2:
            # Complete one task
            update_provisioning_task(store, tasks[0]["id"], ProvisioningTaskUpdate(status="in_progress"))
            tasks[0]["started_at"] = datetime.utcnow() - timedelta(hours=2)
            update_provisioning_task(store, tasks[0]["id"], ProvisioningTaskUpdate(status="completed"))
            
            # Fail one task
            update_provisioning_task(store, tasks[1]["id"], ProvisioningTaskUpdate(
                status="failed",
                error_message="Connection timeout to Azure AD"
            ))
        
        checks = [c for c in store[COMPLIANCE_CHECKS_COLLECTION].values() if c["employee_id"] == emp1["id"]]
        if checks:
            update_compliance_check(store, checks[0]["id"], ComplianceCheckUpdate(
                status="passed",
                verification_result="All clear - no issues found"
            ))
    
    # Update employee status to in_progress for some
    if emp1 and "id" in emp1:
        update_employee(store, emp1["id"], EmployeeUpdate(onboarding_status="in_progress"))
    if emp3 and "id" in emp3:
        update_employee(store, emp3["id"], EmployeeUpdate(onboarding_status="in_progress"))