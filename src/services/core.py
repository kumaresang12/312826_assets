import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CreateEmployeeRequest, UpdateEmployeeRequest,
    CreateDocumentRequest, UpdateDocumentRequest,
    CreateTaskRequest, UpdateTaskRequest
)
from src.database import get_store

_EMPLOYEES_COLLECTION = "employees"
_DOCUMENTS_COLLECTION = "documents"
_TASKS_COLLECTION = "tasks"

# Employee functions
def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store[_EMPLOYEES_COLLECTION])
    return f"EMP-{count + 1:04d}"

def _calculate_employee_progress(store: dict[str, Any], employee_id: str) -> int:
    tasks = list(store[_TASKS_COLLECTION].values())
    employee_tasks = [t for t in tasks if t.get("employee_id") == employee_id]
    if not employee_tasks:
        return 0
    completed_tasks = [t for t in employee_tasks if t.get("status") == "completed"]
    return int((len(completed_tasks) / len(employee_tasks)) * 100)

def create_employee(store: dict[str, Any], data: CreateEmployeeRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "employee_id": _next_employee_number(store),
        "status": "pending",
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_EMPLOYEES_COLLECTION][record_id] = record
    return record

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    return store[_EMPLOYEES_COLLECTION].get(employee_id)

def get_employees(store: dict[str, Any], search: Optional[str] = None,
                  department: Optional[str] = None, status: Optional[str] = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EMPLOYEES_COLLECTION].values())

    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]

    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Update progress percentages
    for item in items:
        item["progress_percentage"] = _calculate_employee_progress(store, item["id"])

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "pages": (total + page_size - 1) // page_size
        }
    }

def update_employee(store: dict[str, Any], employee_id: str, data: UpdateEmployeeRequest) -> Optional[dict]:
    record = store[_EMPLOYEES_COLLECTION].get(employee_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["id", "employee_id", "progress_percentage", "created_at", "updated_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["progress_percentage"] = _calculate_employee_progress(store, employee_id)
    return record

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store[_EMPLOYEES_COLLECTION]:
        return False
    
    # Soft delete - mark as archived
    record = store[_EMPLOYEES_COLLECTION][employee_id]
    record["status"] = "archived"
    record["updated_at"] = datetime.utcnow()
    
    # Mark related tasks and documents as archived
    for task in store[_TASKS_COLLECTION].values():
        if task.get("employee_id") == employee_id:
            task["status"] = "overdue"  # No archived status for tasks
            task["updated_at"] = datetime.utcnow()
    
    return True

# Document functions
def create_document(store: dict[str, Any], data: CreateDocumentRequest) -> dict:
    # Verify employee exists
    if data.employee_id not in store[_EMPLOYEES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Employee not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "file_url": f"https://storage.example.com/documents/{record_id}/{data.file_name}",
        "status": "pending",
        "verification_notes": None,
        "verified_by": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def get_documents(store: dict[str, Any], employee_id: Optional[str] = None,
                  document_type: Optional[str] = None, status: Optional[str] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())

    # Filter by employee
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]

    # Filter by document type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by created_at desc by default
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "pages": (total + page_size - 1) // page_size
        }
    }

def update_document(store: dict[str, Any], document_id: str, data: UpdateDocumentRequest) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set verified_at when status changes to verified
    if "status" in update_data and update_data["status"] == "verified" and record.get("status") != "verified":
        update_data["verified_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

# Task functions
def _is_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    return due_date < date.today()

def create_task(store: dict[str, Any], data: CreateTaskRequest) -> dict:
    # Verify employee exists
    if data.employee_id not in store[_EMPLOYEES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate due_date >= employee start_date
    employee = store[_EMPLOYEES_COLLECTION][data.employee_id]
    employee_start_date = employee.get("start_date")
    if isinstance(employee_start_date, str):
        employee_start_date = datetime.fromisoformat(employee_start_date).date()
    
    task_due_date = data.due_date
    if isinstance(task_due_date, str):
        task_due_date = datetime.fromisoformat(task_due_date).date()
    
    if task_due_date < employee_start_date:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Task due date cannot be before employee start date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "completed_at": None,
        "completion_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    record["is_overdue"] = _is_overdue(record)
    store[_TASKS_COLLECTION][record_id] = record
    return record

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if task:
        task["is_overdue"] = _is_overdue(task)
    return task

def get_tasks(store: dict[str, Any], employee_id: Optional[str] = None,
              assigned_to: Optional[str] = None, status: Optional[str] = None,
              category: Optional[str] = None, sort_by: str = "due_date",
              order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TASKS_COLLECTION].values())

    # Update is_overdue for all tasks
    for item in items:
        item["is_overdue"] = _is_overdue(item)

    # Filter by employee
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]

    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "pages": (total + page_size - 1) // page_size
        }
    }

def update_task(store: dict[str, Any], task_id: str, data: UpdateTaskRequest) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set completed_at when status changes to completed
    if "status" in update_data and update_data["status"] == "completed" and record.get("status") != "completed":
        update_data["completed_at"] = datetime.utcnow()
    
    # Don't allow employee_id to be changed
    if "employee_id" in update_data:
        del update_data["employee_id"]
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = _is_overdue(record)
    return record

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    del store[_TASKS_COLLECTION][task_id]
    return True

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    employees = list(store[_EMPLOYEES_COLLECTION].values())
    tasks = list(store[_TASKS_COLLECTION].values())
    documents = list(store[_DOCUMENTS_COLLECTION].values())

    # Employee stats
    total_employees = len(employees)
    pending_employees = sum(1 for e in employees if e.get("status") == "pending")
    in_progress_employees = sum(1 for e in employees if e.get("status") == "in_progress")
    completed_employees = sum(1 for e in employees if e.get("status") == "completed")

    # Task stats
    total_tasks = len(tasks)
    overdue_tasks = sum(1 for t in tasks if _is_overdue(t))

    # Document stats
    pending_documents = sum(1 for d in documents if d.get("status") == "pending")

    # Average completion days (for completed employees)
    completed_emp_list = [e for e in employees if e.get("status") == "completed"]
    if completed_emp_list:
        total_days = 0
        count = 0
        for emp in completed_emp_list:
            start_date = emp.get("start_date")
            updated_at = emp.get("updated_at")
            if start_date and updated_at:
                if isinstance(start_date, str):
                    start_date = datetime.fromisoformat(start_date).date()
                if isinstance(updated_at, str):
                    updated_at = datetime.fromisoformat(updated_at).date()
                elif isinstance(updated_at, datetime):
                    updated_at = updated_at.date()
                
                days_diff = (updated_at - start_date).days
                total_days += days_diff
                count += 1
        
        average_completion_days = total_days / count if count > 0 else 0.0
    else:
        average_completion_days = 0.0

    return {
        "total_employees": total_employees,
        "pending_employees": pending_employees,
        "in_progress_employees": in_progress_employees,
        "completed_employees": completed_employees,
        "total_tasks": total_tasks,
        "overdue_tasks": overdue_tasks,
        "pending_documents": pending_documents,
        "average_completion_days": average_completion_days
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed employees
    if store[_EMPLOYEES_COLLECTION]:
        return  # Already seeded

    # Create sample employees
    today = date.today()
    
    emp1_data = CreateEmployeeRequest(
        first_name="Sarah",
        last_name="Johnson",
        email="sarah.johnson@company.com",
        phone="555-0101",
        department="Engineering",
        position="Software Developer",
        start_date=today + timedelta(days=7),
        manager_email="john.doe@company.com"
    )
    emp1 = create_employee(store, emp1_data)
    
    emp2_data = CreateEmployeeRequest(
        first_name="Michael",
        last_name="Chen",
        email="michael.chen@company.com",
        phone="555-0102",
        department="Marketing",
        position="Marketing Specialist",
        start_date=today + timedelta(days=14),
        manager_email="jane.smith@company.com"
    )
    emp2 = create_employee(store, emp2_data)
    
    emp3_data = CreateEmployeeRequest(
        first_name="Emily",
        last_name="Rodriguez",
        email="emily.rodriguez@company.com",
        phone="555-0103",
        department="Human Resources",
        position="HR Coordinator",
        start_date=today + timedelta(days=3),
        manager_email="bob.wilson@company.com"
    )
    emp3 = create_employee(store, emp3_data)
    
    # Update some employees to in_progress status
    emp2["status"] = "in_progress"
    emp2["updated_at"] = datetime.utcnow()
    
    # Create sample documents
    doc1_data = CreateDocumentRequest(
        employee_id=emp1["id"],
        document_type="i9",
        file_name="i9_form_sarah_johnson.pdf",
        file_size=2048576,
        expires_at=today + timedelta(days=365)
    )
    doc1 = create_document(store, doc1_data)
    
    doc2_data = CreateDocumentRequest(
        employee_id=emp2["id"],
        document_type="w4",
        file_name="w4_form_michael_chen.pdf",
        file_size=1024768
    )
    doc2 = create_document(store, doc2_data)
    
    doc3_data = CreateDocumentRequest(
        employee_id=emp1["id"],
        document_type="direct_deposit",
        file_name="direct_deposit_sarah.pdf",
        file_size=512384
    )
    doc3 = create_document(store, doc3_data)
    
    # Verify one document
    doc2["status"] = "verified"
    doc2["verification_notes"] = "All information verified and complete"
    doc2["verified_by"] = str(uuid.uuid4())
    doc2["verified_at"] = datetime.utcnow()
    doc2["updated_at"] = datetime.utcnow()
    
    # Create sample tasks
    task1_data = CreateTaskRequest(
        employee_id=emp1["id"],
        title="Complete I-9 Form Verification",
        description="Schedule appointment with HR to verify I-9 documentation",
        category="hr",
        priority="high",
        due_date=today + timedelta(days=14),
        assigned_to=str(uuid.uuid4())
    )
    task1 = create_task(store, task1_data)
    
    task2_data = CreateTaskRequest(
        employee_id=emp1["id"],
        title="IT Equipment Setup",
        description="Assign laptop, phone, and access credentials",
        category="it",
        priority="medium",
        due_date=today + timedelta(days=5)
    )
    task2 = create_task(store, task2_data)
    
    task3_data = CreateTaskRequest(
        employee_id=emp2["id"],
        title="Security Badge Creation",
        description="Create security badge and building access",
        category="security",
        priority="high",
        due_date=today + timedelta(days=10),
        assigned_to=str(uuid.uuid4())
    )
    task3 = create_task(store, task3_data)
    
    task4_data = CreateTaskRequest(
        employee_id=emp3["id"],
        title="New Employee Orientation",
        description="Attend company orientation session",
        category="training",
        priority="medium",
        due_date=today + timedelta(days=1)
    )
    task4 = create_task(store, task4_data)
    
    # Complete one task
    task2["status"] = "completed"
    task2["completed_at"] = datetime.utcnow()
    task2["completion_notes"] = "All equipment assigned and configured successfully"
    task2["updated_at"] = datetime.utcnow()
    
    # Mark one task as overdue (set due date in the past)
    task4["due_date"] = today - timedelta(days=1)
    task4["status"] = "overdue"
    task4["updated_at"] = datetime.utcnow()