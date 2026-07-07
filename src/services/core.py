import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile

from src.schemas import (
    EmployeeRequest, DocumentRequest, TaskRequest,
    TrainingModuleRequest, TrainingAssignmentRequest
)
from src.database import get_store

EMPLOYEES_COLLECTION = "employees"
DOCUMENTS_COLLECTION = "documents"
TASKS_COLLECTION = "tasks"
TRAINING_MODULES_COLLECTION = "training_modules"
TRAINING_ASSIGNMENTS_COLLECTION = "training_assignments"

def _next_employee_id(store: dict[str, Any]) -> str:
    count = len(store[EMPLOYEES_COLLECTION])
    return f"EMP-{count + 1:04d}"

def _calculate_profile_completion(employee_data: dict) -> int:
    required_fields = ["first_name", "last_name", "email", "hire_date", "department", "job_title"]
    filled_count = sum(1 for field in required_fields if employee_data.get(field))
    return int((filled_count / len(required_fields)) * 100)

def _calculate_onboarding_status(store: dict[str, Any], employee_id: str) -> str:
    # Check documents and tasks for completion
    documents = [d for d in store[DOCUMENTS_COLLECTION].values() if d.get("employee_id") == employee_id]
    tasks = [t for t in store[TASKS_COLLECTION].values() if t.get("employee_id") == employee_id]
    
    if not documents and not tasks:
        return "PENDING"
    
    # Check if any required items are incomplete
    incomplete_docs = [d for d in documents if d.get("status") not in ["APPROVED", "COMPLETED"]]
    incomplete_tasks = [t for t in tasks if t.get("status") != "COMPLETED"]
    
    if incomplete_docs or incomplete_tasks:
        return "IN_PROGRESS"
    
    return "COMPLETED"

def _calculate_task_overdue_info(task: dict) -> tuple[bool, Optional[int]]:
    if not task.get("due_date") or task.get("status") == "COMPLETED":
        return False, None
    
    due_date = task["due_date"]
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
    
    now = datetime.utcnow()
    is_overdue = due_date < now
    days_until_due = (due_date.date() - now.date()).days
    
    return is_overdue, days_until_due

def _get_employee_name(store: dict[str, Any], employee_id: str) -> Optional[str]:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        return None
    return f"{employee.get('first_name', '')} {employee.get('last_name', '')}".strip()

def _get_module_title(store: dict[str, Any], module_id: str) -> Optional[str]:
    module = store[TRAINING_MODULES_COLLECTION].get(module_id)
    return module.get("title") if module else None

def _count_assignments(store: dict[str, Any], module_id: str) -> tuple[int, int]:
    assignments = [a for a in store[TRAINING_ASSIGNMENTS_COLLECTION].values() 
                  if a.get("module_id") == module_id]
    total = len(assignments)
    completed = len([a for a in assignments if a.get("status") == "COMPLETED"])
    return total, completed

# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeRequest) -> dict:
    # Check email uniqueness
    existing_emails = [emp.get("email") for emp in store[EMPLOYEES_COLLECTION].values()]
    if data.email in existing_emails:
        raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate manager exists if provided
    if data.manager_id and data.manager_id not in store[EMPLOYEES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Manager not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record_data = data.model_dump()
    record_data.update({
        "id": record_id,
        "employee_id": data.employee_id or _next_employee_id(store),
        "created_at": now,
        "updated_at": now,
    })
    
    # Calculate computed fields
    record_data["profile_completion_percentage"] = _calculate_profile_completion(record_data)
    record_data["onboarding_status"] = _calculate_onboarding_status(store, record_id)
    
    store[EMPLOYEES_COLLECTION][record_id] = record_data
    
    # Auto-assign mandatory training modules
    _auto_assign_training(store, record_id, record_data["department"])
    
    return record_data

def get_employees(store: dict[str, Any], search: str = None, department: str = None,
                 status: str = None, sort_by: str = "name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EMPLOYEES_COLLECTION].values())
    
    # Update computed fields
    for item in items:
        item["onboarding_status"] = _calculate_onboarding_status(store, item["id"])
        item["profile_completion_percentage"] = _calculate_profile_completion(item)
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Department filter
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("onboarding_status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}", reverse=reverse)
    elif sort_by == "hire_date":
        items.sort(key=lambda i: i.get("hire_date") or "", reverse=reverse)
    elif sort_by == "department":
        items.sort(key=lambda i: i.get("department") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        return None
    
    # Update computed fields
    employee["onboarding_status"] = _calculate_onboarding_status(store, employee_id)
    employee["profile_completion_percentage"] = _calculate_profile_completion(employee)
    
    return employee

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeRequest) -> Optional[dict]:
    record = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not record:
        return None
    
    # Check email uniqueness if changed
    if data.email != record.get("email"):
        existing_emails = [emp.get("email") for emp_id, emp in store[EMPLOYEES_COLLECTION].items() 
                          if emp_id != employee_id]
        if data.email in existing_emails:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate manager exists if provided
    if data.manager_id and data.manager_id not in store[EMPLOYEES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Manager not found")
    
    # Update fields (preserve employee_id if already set)
    update_data = data.model_dump()
    if record.get("employee_id"):
        update_data["employee_id"] = record["employee_id"]
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate computed fields
    record["profile_completion_percentage"] = _calculate_profile_completion(record)
    record["onboarding_status"] = _calculate_onboarding_status(store, employee_id)
    
    return record

# Document functions
def create_document(store: dict[str, Any], employee_id: str, document_type: str,
                   name: str, description: str = None, file: UploadFile = None) -> dict:
    # Validate employee exists
    if employee_id not in store[EMPLOYEES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate file
    if file:
        allowed_types = ["application/pdf", "image/jpeg", "image/png", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
        if file.content_type not in allowed_types:
            raise HTTPException(status_code=422, detail="Invalid file type. Only PDF, JPG, PNG, and DOCX are allowed")
        
        # Read file content for storage (in production, would upload to S3)
        file_content = file.file.read()
        file.file.seek(0)  # Reset file pointer
        
        if len(file_content) > 10 * 1024 * 1024:  # 10MB limit
            raise HTTPException(status_code=422, detail="File size exceeds 10MB limit")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get version number (increment for same employee + document_type)
    existing_docs = [d for d in store[DOCUMENTS_COLLECTION].values()
                    if d.get("employee_id") == employee_id and d.get("document_type") == document_type]
    version = len(existing_docs) + 1
    
    record = {
        "id": record_id,
        "employee_id": employee_id,
        "document_type": document_type,
        "name": name,
        "description": description,
        "file_name": file.filename if file else None,
        "file_size": len(file_content) if file else None,
        "file_type": file.content_type if file else None,
        "status": "RECEIVED" if file else "NOT_SUBMITTED",
        "review_notes": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "version": version,
        "employee_name": _get_employee_name(store, employee_id),
        "created_at": now,
        "updated_at": now,
        "_file_content": file_content if file else None  # In-memory storage
    }
    
    store[DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_documents(store: dict[str, Any], employee_id: str = None, document_type: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCUMENTS_COLLECTION].values())
    
    # Update employee names
    for item in items:
        item["employee_name"] = _get_employee_name(store, item["employee_id"])
    
    # Filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Remove internal file content from response
    for item in paginated:
        if "_file_content" in item:
            del item["_file_content"]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    # Update employee name
    document = document.copy()
    document["employee_name"] = _get_employee_name(store, document["employee_id"])
    
    # Remove internal file content from response
    if "_file_content" in document:
        del document["_file_content"]
    
    return document

def update_document_status(store: dict[str, Any], document_id: str, 
                          status: str, review_notes: str = None) -> Optional[dict]:
    record = store[DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    # Validate status transition
    current_status = record.get("status")
    valid_transitions = {
        "NOT_SUBMITTED": ["RECEIVED"],
        "RECEIVED": ["UNDER_REVIEW"],
        "UNDER_REVIEW": ["APPROVED", "REJECTED"]
    }
    
    if status not in valid_transitions.get(current_status, []):
        raise HTTPException(status_code=422, detail=f"Invalid status transition from {current_status} to {status}")
    
    record["status"] = status
    record["review_notes"] = review_notes
    record["reviewed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    # Update employee name
    record["employee_name"] = _get_employee_name(store, record["employee_id"])
    
    # Remove internal file content from response
    result = record.copy()
    if "_file_content" in result:
        del result["_file_content"]
    
    return result

def download_document(store: dict[str, Any], document_id: str) -> tuple[Optional[bytes], Optional[str], Optional[str]]:
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document or not document.get("_file_content"):
        return None, None, None
    
    return document["_file_content"], document["file_name"], document["file_type"]

# Task functions
def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate employee exists
    if data.employee_id not in store[EMPLOYEES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate dependency task exists if provided
    if data.depends_on_task_id and data.depends_on_task_id not in store[TASKS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Dependency task not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record_data = data.model_dump()
    record_data.update({
        "id": record_id,
        "status": "NOT_STARTED",
        "completed_at": None,
        "employee_name": _get_employee_name(store, data.employee_id),
        "created_at": now,
        "updated_at": now,
    })
    
    # Calculate overdue info
    is_overdue, days_until_due = _calculate_task_overdue_info(record_data)
    record_data["is_overdue"] = is_overdue
    record_data["days_until_due"] = days_until_due
    if is_overdue:
        record_data["status"] = "OVERDUE"
    
    store[TASKS_COLLECTION][record_id] = record_data
    return record_data

def get_tasks(store: dict[str, Any], employee_id: str = None, assignee_type: str = None,
              status: str = None, priority: str = None, overdue_only: bool = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Update computed fields
    for item in items:
        is_overdue, days_until_due = _calculate_task_overdue_info(item)
        item["is_overdue"] = is_overdue
        item["days_until_due"] = days_until_due
        if is_overdue and item["status"] != "COMPLETED":
            item["status"] = "OVERDUE"
        item["employee_name"] = _get_employee_name(store, item["employee_id"])
    
    # Filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if assignee_type:
        items = [i for i in items if i.get("assignee_type") == assignee_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if overdue_only:
        items = [i for i in items if i.get("is_overdue")]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    # Update computed fields
    is_overdue, days_until_due = _calculate_task_overdue_info(task)
    task["is_overdue"] = is_overdue
    task["days_until_due"] = days_until_due
    if is_overdue and task["status"] != "COMPLETED":
        task["status"] = "OVERDUE"
    task["employee_name"] = _get_employee_name(store, task["employee_id"])
    
    return task

def update_task(store: dict[str, Any], task_id: str, data: TaskRequest) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # Validate employee exists
    if data.employee_id not in store[EMPLOYEES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate dependency task exists if provided
    if data.depends_on_task_id and data.depends_on_task_id not in store[TASKS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Dependency task not found")
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["employee_name"] = _get_employee_name(store, data.employee_id)
    
    # Update computed fields
    is_overdue, days_until_due = _calculate_task_overdue_info(record)
    record["is_overdue"] = is_overdue
    record["days_until_due"] = days_until_due
    if is_overdue and record["status"] != "COMPLETED":
        record["status"] = "OVERDUE"
    
    # Set completed_at if status is COMPLETED
    if record["status"] == "COMPLETED" and not record.get("completed_at"):
        record["completed_at"] = datetime.utcnow()
    
    return record

# Training Module functions
def create_training_module(store: dict[str, Any], data: TrainingModuleRequest) -> dict:
    # Validate department if module_type is DEPARTMENT
    if data.module_type == "DEPARTMENT" and not data.department:
        raise HTTPException(status_code=422, detail="Department is required for DEPARTMENT module type")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record_data = data.model_dump()
    record_data.update({
        "id": record_id,
        "created_at": now,
        "updated_at": now,
    })
    
    # Calculate assignment counts
    record_data["total_assignments"] = 0
    record_data["completed_assignments"] = 0
    
    store[TRAINING_MODULES_COLLECTION][record_id] = record_data
    return record_data

def get_training_modules(store: dict[str, Any], module_type: str = None, department: str = None,
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TRAINING_MODULES_COLLECTION].values())
    
    # Update assignment counts
    for item in items:
        total, completed = _count_assignments(store, item["id"])
        item["total_assignments"] = total
        item["completed_assignments"] = completed
    
    # Filters
    if module_type:
        items = [i for i in items if i.get("module_type") == module_type]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Sort by title
    items.sort(key=lambda i: i.get("title") or "")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_training_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    module = store[TRAINING_MODULES_COLLECTION].get(module_id)
    if not module:
        return None
    
    # Update assignment counts
    total, completed = _count_assignments(store, module_id)
    module["total_assignments"] = total
    module["completed_assignments"] = completed
    
    return module

def update_training_module(store: dict[str, Any], module_id: str, data: TrainingModuleRequest) -> Optional[dict]:
    record = store[TRAINING_MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    # Validate department consistency
    if data.module_type == "DEPARTMENT" and not data.department:
        raise HTTPException(status_code=422, detail="Department is required for DEPARTMENT module type")
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update assignment counts
    total, completed = _count_assignments(store, module_id)
    record["total_assignments"] = total
    record["completed_assignments"] = completed
    
    return record

# Training Assignment functions
def create_training_assignment(store: dict[str, Any], data: TrainingAssignmentRequest) -> dict:
    # Validate employee exists
    if data.employee_id not in store[EMPLOYEES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate module exists
    if data.module_id not in store[TRAINING_MODULES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Training module not found")
    
    # Check for duplicate assignment
    existing = [a for a in store[TRAINING_ASSIGNMENTS_COLLECTION].values()
               if a.get("employee_id") == data.employee_id and a.get("module_id") == data.module_id]
    if existing:
        raise HTTPException(status_code=422, detail="Employee already assigned to this training module")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record_data = data.model_dump()
    record_data.update({
        "id": record_id,
        "status": "NOT_STARTED",
        "progress_percentage": 0,
        "started_at": None,
        "completed_at": None,
        "employee_name": _get_employee_name(store, data.employee_id),
        "module_title": _get_module_title(store, data.module_id),
        "created_at": now,
        "updated_at": now,
    })
    
    # Get module estimated hours
    module = store[TRAINING_MODULES_COLLECTION].get(data.module_id)
    record_data["module_estimated_hours"] = module.get("estimated_hours") if module else None
    
    store[TRAINING_ASSIGNMENTS_COLLECTION][record_id] = record_data
    return record_data

def get_training_assignments(store: dict[str, Any], employee_id: str = None, module_id: str = None,
                           status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TRAINING_ASSIGNMENTS_COLLECTION].values())
    
    # Update computed fields
    for item in items:
        item["employee_name"] = _get_employee_name(store, item["employee_id"])
        item["module_title"] = _get_module_title(store, item["module_id"])
        module = store[TRAINING_MODULES_COLLECTION].get(item["module_id"])
        item["module_estimated_hours"] = module.get("estimated_hours") if module else None
    
    # Filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_training_progress(store: dict[str, Any], assignment_id: str, 
                           progress_percentage: int, status: str = None) -> Optional[dict]:
    record = store[TRAINING_ASSIGNMENTS_COLLECTION].get(assignment_id)
    if not record:
        return None
    
    # Validate progress percentage
    if not (0 <= progress_percentage <= 100):
        raise HTTPException(status_code=422, detail="Progress percentage must be between 0 and 100")
    
    record["progress_percentage"] = progress_percentage
    record["updated_at"] = datetime.utcnow()
    
    # Set started_at on first progress
    if progress_percentage > 0 and not record.get("started_at"):
        record["started_at"] = datetime.utcnow()
        record["status"] = "IN_PROGRESS"
    
    # Update status if provided
    if status:
        record["status"] = status
    
    # Auto-complete if 100% progress
    if progress_percentage == 100:
        record["status"] = "COMPLETED"
        if not record.get("completed_at"):
            record["completed_at"] = datetime.utcnow()
    
    # Update computed fields
    record["employee_name"] = _get_employee_name(store, record["employee_id"])
    record["module_title"] = _get_module_title(store, record["module_id"])
    module = store[TRAINING_MODULES_COLLECTION].get(record["module_id"])
    record["module_estimated_hours"] = module.get("estimated_hours") if module else None
    
    return record

def _auto_assign_training(store: dict[str, Any], employee_id: str, department: str) -> None:
    """Auto-assign mandatory and department-specific training modules to new employee"""
    modules = store[TRAINING_MODULES_COLLECTION].values()
    
    for module in modules:
        if not module.get("is_active", True):
            continue
            
        should_assign = (
            module["module_type"] == "MANDATORY" or
            (module["module_type"] == "DEPARTMENT" and module.get("department") == department)
        )
        
        if should_assign:
            # Check if already assigned
            existing = [a for a in store[TRAINING_ASSIGNMENTS_COLLECTION].values()
                       if a.get("employee_id") == employee_id and a.get("module_id") == module["id"]]
            
            if not existing:
                assignment_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                assignment = {
                    "id": assignment_id,
                    "employee_id": employee_id,
                    "module_id": module["id"],
                    "status": "NOT_STARTED",
                    "progress_percentage": 0,
                    "due_date": (now + timedelta(days=30)).isoformat() + "Z",  # 30 days from now
                    "started_at": None,
                    "completed_at": None,
                    "employee_name": _get_employee_name(store, employee_id),
                    "module_title": module["title"],
                    "module_estimated_hours": module.get("estimated_hours"),
                    "created_at": now,
                    "updated_at": now,
                }
                
                store[TRAINING_ASSIGNMENTS_COLLECTION][assignment_id] = assignment

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[EMPLOYEES_COLLECTION]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample employees
    employees_data = [
        {
            "first_name": "Sarah", "last_name": "Johnson", "email": "sarah.johnson@company.com",
            "phone": "+1-555-0101", "hire_date": (now - timedelta(days=30)).date(),
            "department": "Engineering", "job_title": "Software Developer",
            "address": "123 Tech Lane, San Francisco, CA 94105"
        },
        {
            "first_name": "Michael", "last_name": "Chen", "email": "michael.chen@company.com",
            "phone": "+1-555-0102", "hire_date": (now - timedelta(days=15)).date(),
            "department": "Marketing", "job_title": "Marketing Manager",
            "address": "456 Business Blvd, New York, NY 10001"
        },
        {
            "first_name": "Jennifer", "last_name": "Davis", "email": "jennifer.davis@company.com",
            "phone": "+1-555-0103", "hire_date": (now - timedelta(days=7)).date(),
            "department": "HR", "job_title": "HR Specialist",
            "address": "789 Corporate Ave, Chicago, IL 60601"
        },
        {
            "first_name": "David", "last_name": "Wilson", "email": "david.wilson@company.com",
            "phone": "+1-555-0104", "hire_date": now.date(),
            "department": "Finance", "job_title": "Financial Analyst",
            "address": "321 Money St, Boston, MA 02101"
        },
    ]
    
    for emp_data in employees_data:
        from src.schemas import EmployeeRequest
        employee_req = EmployeeRequest(**emp_data)
        create_employee(store, employee_req)
    
    # Create sample training modules
    modules_data = [
        {
            "title": "Company Orientation", "description": "Introduction to company culture and policies",
            "module_type": "MANDATORY", "estimated_hours": 2.0,
            "materials_url": "https://company.com/training/orientation"
        },
        {
            "title": "Safety Training", "description": "Workplace safety and emergency procedures",
            "module_type": "MANDATORY", "estimated_hours": 1.5
        },
        {
            "title": "Engineering Practices", "description": "Code review and development standards",
            "module_type": "DEPARTMENT", "department": "Engineering", "estimated_hours": 4.0
        },
        {
            "title": "Marketing Tools", "description": "CRM and marketing automation training",
            "module_type": "DEPARTMENT", "department": "Marketing", "estimated_hours": 3.0
        },
    ]
    
    for mod_data in modules_data:
        from src.schemas import TrainingModuleRequest
        module_req = TrainingModuleRequest(**mod_data)
        create_training_module(store, module_req)
    
    # Create sample tasks for the first employee
    employee_ids = list(store[EMPLOYEES_COLLECTION].keys())
    if employee_ids:
        tasks_data = [
            {
                "employee_id": employee_ids[0], "title": "Complete I-9 Form",
                "description": "Submit employment eligibility verification",
                "assignee_type": "HR", "priority": "HIGH",
                "due_date": now + timedelta(days=3)
            },
            {
                "employee_id": employee_ids[0], "title": "Setup Company Email",
                "description": "IT will configure your company email account",
                "assignee_type": "IT", "priority": "HIGH",
                "due_date": now + timedelta(days=1)
            },
            {
                "employee_id": employee_ids[0], "title": "Meet with Manager",
                "description": "Initial one-on-one meeting with direct manager",
                "assignee_type": "MANAGER", "priority": "MEDIUM",
                "due_date": now + timedelta(days=5)
            },
        ]
        
        for task_data in tasks_data:
            from src.schemas import TaskRequest
            task_req = TaskRequest(**task_data)
            create_task(store, task_req)