import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    EmployeeRequest, EmployeeUpdate,
    TrainingModuleRequest, TrainingModuleUpdate, 
    OnboardingProgressRequest, OnboardingProgressUpdate
)
from src.database import get_store

_EMPLOYEES = "employees"
_TRAINING_MODULES = "training_modules"
_ONBOARDING_PROGRESS = "onboarding_progress"

def _compute_days_since_start(start_date_str: str) -> int:
    """Compute days since start date"""
    try:
        start_date = datetime.strptime(start_date_str, "%Y-%m-%d").date()
        return max(0, (date.today() - start_date).days)
    except:
        return 0

def _get_employee_name(store: dict[str, Any], employee_id: str) -> str:
    """Get employee full name by ID"""
    employee = store[_EMPLOYEES].get(employee_id)
    if employee:
        return f"{employee['first_name']} {employee['last_name']}"
    return "Unknown Employee"

# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeRequest) -> dict:
    # Validate manager exists
    if not store[_EMPLOYEES].get(data.manager_id):
        raise HTTPException(status_code=404, detail="Manager not found")
    
    # Validate buddy exists if provided
    if data.buddy_id and not store[_EMPLOYEES].get(data.buddy_id):
        raise HTTPException(status_code=404, detail="Buddy not found")
    
    # Validate not self-referencing
    employee_id = str(uuid.uuid4())
    if data.manager_id == employee_id or data.buddy_id == employee_id:
        raise HTTPException(status_code=422, detail="Employee cannot be their own manager or buddy")
    
    # Check email uniqueness
    for emp in store[_EMPLOYEES].values():
        if emp['email'] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    now = datetime.utcnow()
    record = {
        "id": employee_id,
        **data.model_dump(),
        "start_date": data.start_date.isoformat(),
        "days_since_start": _compute_days_since_start(data.start_date.isoformat()),
        "created_at": now,
        "updated_at": now,
    }
    store[_EMPLOYEES][employee_id] = record
    return record

def get_employees(store: dict[str, Any], role: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EMPLOYEES].values())
    
    # Add computed days_since_start
    for item in items:
        item["days_since_start"] = _compute_days_since_start(item["start_date"])
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by start_date desc
    items.sort(key=lambda i: i.get("start_date") or "", reverse=True)
    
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
    employee = store[_EMPLOYEES].get(employee_id)
    if employee:
        employee["days_since_start"] = _compute_days_since_start(employee["start_date"])
    return employee

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeRequest) -> Optional[dict]:
    record = store[_EMPLOYEES].get(employee_id)
    if not record:
        return None
    
    # Validate manager exists
    if data.manager_id != employee_id and not store[_EMPLOYEES].get(data.manager_id):
        raise HTTPException(status_code=404, detail="Manager not found")
    
    # Validate buddy exists if provided
    if data.buddy_id and data.buddy_id != employee_id and not store[_EMPLOYEES].get(data.buddy_id):
        raise HTTPException(status_code=404, detail="Buddy not found")
    
    # Validate not self-referencing
    if data.manager_id == employee_id or data.buddy_id == employee_id:
        raise HTTPException(status_code=422, detail="Employee cannot be their own manager or buddy")
    
    # Check email uniqueness
    for emp_id, emp in store[_EMPLOYEES].items():
        if emp_id != employee_id and emp['email'] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    update_data = data.model_dump()
    update_data["start_date"] = data.start_date.isoformat()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["days_since_start"] = _compute_days_since_start(record["start_date"])
    
    return record

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store[_EMPLOYEES]:
        return False
    
    # Check if employee is referenced as manager or buddy
    for emp in store[_EMPLOYEES].values():
        if emp.get("manager_id") == employee_id or emp.get("buddy_id") == employee_id:
            raise HTTPException(status_code=422, detail="Cannot delete employee who is a manager or buddy")
    
    # Soft delete by setting status to inactive
    store[_EMPLOYEES][employee_id]["status"] = "inactive"
    store[_EMPLOYEES][employee_id]["updated_at"] = datetime.utcnow()
    return True

# Training Module functions
def create_training_module(store: dict[str, Any], data: TrainingModuleRequest) -> dict:
    module_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": module_id,
        **data.model_dump(),
        "completion_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_TRAINING_MODULES][module_id] = record
    return record

def get_training_modules(store: dict[str, Any], role: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TRAINING_MODULES].values())
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "modules": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_training_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_TRAINING_MODULES].get(module_id)

def update_training_module(store: dict[str, Any], module_id: str, data: TrainingModuleRequest) -> Optional[dict]:
    record = store[_TRAINING_MODULES].get(module_id)
    if not record:
        return None
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_training_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_TRAINING_MODULES]:
        return False
    
    # Hard delete since no completion tracking in current implementation
    del store[_TRAINING_MODULES][module_id]
    return True

# Onboarding Progress functions
def create_onboarding_progress(store: dict[str, Any], data: OnboardingProgressRequest) -> dict:
    # Validate employee exists
    if not store[_EMPLOYEES].get(data.employee_id):
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check unique constraint (employee_id, milestone_day)
    for progress in store[_ONBOARDING_PROGRESS].values():
        if (progress["employee_id"] == data.employee_id and 
            progress["milestone_day"] == data.milestone_day):
            raise HTTPException(status_code=422, detail="Progress record already exists for this employee and milestone")
    
    progress_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": progress_id,
        **data.model_dump(),
        "employee_name": _get_employee_name(store, data.employee_id),
        "created_at": now,
        "updated_at": now,
    }
    store[_ONBOARDING_PROGRESS][progress_id] = record
    return record

def get_onboarding_progress(store: dict[str, Any], employee_id: str = None, milestone_day: int = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ONBOARDING_PROGRESS].values())
    
    # Update employee names
    for item in items:
        item["employee_name"] = _get_employee_name(store, item["employee_id"])
    
    # Filter by employee_id
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    # Filter by milestone_day
    if milestone_day:
        items = [i for i in items if i.get("milestone_day") == milestone_day]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "progress": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_onboarding_progress_by_id(store: dict[str, Any], progress_id: str) -> Optional[dict]:
    progress = store[_ONBOARDING_PROGRESS].get(progress_id)
    if progress:
        progress["employee_name"] = _get_employee_name(store, progress["employee_id"])
    return progress

def update_onboarding_progress(store: dict[str, Any], progress_id: str, data: OnboardingProgressRequest) -> Optional[dict]:
    record = store[_ONBOARDING_PROGRESS].get(progress_id)
    if not record:
        return None
    
    # Validate employee exists if changing employee_id
    if data.employee_id != record["employee_id"] and not store[_EMPLOYEES].get(data.employee_id):
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check unique constraint if changing employee_id or milestone_day
    if (data.employee_id != record["employee_id"] or data.milestone_day != record["milestone_day"]):
        for prog_id, progress in store[_ONBOARDING_PROGRESS].items():
            if (prog_id != progress_id and 
                progress["employee_id"] == data.employee_id and 
                progress["milestone_day"] == data.milestone_day):
                raise HTTPException(status_code=422, detail="Progress record already exists for this employee and milestone")
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["employee_name"] = _get_employee_name(store, data.employee_id)
    record["updated_at"] = datetime.utcnow()
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed employees
    if not store[_EMPLOYEES]:
        # Create manager first
        manager_id = str(uuid.uuid4())
        now = datetime.utcnow()
        start_date = (date.today() - timedelta(days=100)).isoformat()
        
        store[_EMPLOYEES][manager_id] = {
            "id": manager_id,
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@cittech.com",
            "role": "technical",
            "manager_id": manager_id,  # Self-managed (will be updated)
            "buddy_id": None,
            "start_date": start_date,
            "status": "active",
            "days_since_start": _compute_days_since_start(start_date),
            "created_at": now,
            "updated_at": now,
        }
        
        # Create other employees
        employees_data = [
            {
                "first_name": "Alex",
                "last_name": "Chen", 
                "email": "alex.chen@cittech.com",
                "role": "technical",
                "start_date": (date.today() - timedelta(days=45)).isoformat(),
            },
            {
                "first_name": "Maria",
                "last_name": "Rodriguez",
                "email": "maria.rodriguez@cittech.com", 
                "role": "operational",
                "start_date": (date.today() - timedelta(days=30)).isoformat(),
            },
            {
                "first_name": "David",
                "last_name": "Kim",
                "email": "david.kim@cittech.com",
                "role": "support", 
                "start_date": (date.today() - timedelta(days=15)).isoformat(),
            },
        ]
        
        for emp_data in employees_data:
            emp_id = str(uuid.uuid4())
            store[_EMPLOYEES][emp_id] = {
                "id": emp_id,
                **emp_data,
                "manager_id": manager_id,
                "buddy_id": None,
                "status": "active",
                "days_since_start": _compute_days_since_start(emp_data["start_date"]),
                "created_at": now,
                "updated_at": now,
            }
    
    # Seed training modules
    if not store[_TRAINING_MODULES]:
        modules_data = [
            {
                "title": "Python Development Fundamentals",
                "description": "Core Python programming concepts and best practices",
                "role": "technical",
                "duration_minutes": 60,
                "content_url": "https://learning.cittech.com/python-fundamentals",
                "status": "active",
            },
            {
                "title": "Customer Service Excellence", 
                "description": "Essential skills for effective customer interaction",
                "role": "support",
                "duration_minutes": 45,
                "content_url": "https://learning.cittech.com/customer-service",
                "status": "active",
            },
            {
                "title": "Project Management Basics",
                "description": "Introduction to project management methodologies",
                "role": "operational", 
                "duration_minutes": 30,
                "content_url": "https://learning.cittech.com/project-mgmt",
                "status": "active",
            },
            {
                "title": "Security Awareness Training",
                "description": "Company security policies and best practices",
                "role": "technical",
                "duration_minutes": 25,
                "content_url": "https://learning.cittech.com/security",
                "status": "active",
            },
        ]
        
        for mod_data in modules_data:
            mod_id = str(uuid.uuid4())
            store[_TRAINING_MODULES][mod_id] = {
                "id": mod_id,
                **mod_data,
                "completion_count": 0,
                "created_at": now,
                "updated_at": now,
            }
    
    # Seed onboarding progress
    if not store[_ONBOARDING_PROGRESS]:
        employee_ids = list(store[_EMPLOYEES].keys())[:2]  # First 2 employees
        
        progress_data = [
            {
                "employee_id": employee_ids[0],
                "milestone_day": 30,
                "training_completion_rate": 0.8,
                "role_clarity_score": 8,
                "engagement_score": 7.5,
                "time_to_first_task_days": 3,
                "manager_feedback": "Excellent technical skills and quick learner",
                "buddy_feedback": "Great team player, asks good questions",
                "notes": "On track for 60-day milestone",
            },
            {
                "employee_id": employee_ids[1],
                "milestone_day": 30,
                "training_completion_rate": 0.6,
                "role_clarity_score": 7,
                "engagement_score": 8.0,
                "time_to_first_task_days": 5,
                "manager_feedback": "Strong communication skills, needs technical support",
                "buddy_feedback": "Very engaged and eager to learn",
                "notes": "Focus on technical training for next milestone",
            },
        ]
        
        for prog_data in progress_data:
            prog_id = str(uuid.uuid4())
            store[_ONBOARDING_PROGRESS][prog_id] = {
                "id": prog_id,
                **prog_data,
                "employee_name": _get_employee_name(store, prog_data["employee_id"]),
                "created_at": now,
                "updated_at": now,
            }