import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import EmployeeRequest, OnboardingTaskRequest, WorkflowRequest
from src.database import get_store

# Employee functions
def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store["employees"])
    return f"EMP-{count + 1:04d}"

def _get_manager_name(store: dict[str, Any], manager_id: str) -> Optional[str]:
    if not manager_id:
        return None
    manager = store["employees"].get(manager_id)
    if manager:
        return f"{manager['first_name']} {manager['last_name']}"
    return None

def _calculate_onboarding_progress(store: dict[str, Any], employee_id: str) -> int:
    tasks = [t for t in store["onboarding_tasks"].values() if t["employee_id"] == employee_id]
    if not tasks:
        return 0
    completed = sum(1 for t in tasks if t["status"] == "completed")
    return int((completed / len(tasks)) * 100)

def create_employee(store: dict[str, Any], data: EmployeeRequest) -> dict:
    # Validate manager exists if provided
    if data.manager_id and data.manager_id not in store["employees"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Manager not found")
    
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": employee_id,
        "employee_number": _next_employee_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["manager_name"] = _get_manager_name(store, data.manager_id)
    record["onboarding_progress"] = 0
    
    store["employees"][employee_id] = record
    return record

def get_employees(store: dict[str, Any], search: str = None, department: str = None,
                 status: str = None, sort_by: str = "first_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["employees"].values())
    
    # Add computed fields
    for item in items:
        item["manager_name"] = _get_manager_name(store, item.get("manager_id"))
        item["onboarding_progress"] = _calculate_onboarding_progress(store, item["id"])
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    # Filters
    if department:
        items = [i for i in items if i.get("department") == department]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "employees": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store["employees"].get(employee_id)
    if employee:
        employee = employee.copy()
        employee["manager_name"] = _get_manager_name(store, employee.get("manager_id"))
        employee["onboarding_progress"] = _calculate_onboarding_progress(store, employee_id)
    return employee

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeRequest) -> Optional[dict]:
    if employee_id not in store["employees"]:
        return None
    
    # Validate manager exists if provided
    if data.manager_id and data.manager_id not in store["employees"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Manager not found")
    
    record = store["employees"][employee_id]
    for field, value in data.model_dump().items():
        if field != "employee_number":  # immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["manager_name"] = _get_manager_name(store, data.manager_id)
    record["onboarding_progress"] = _calculate_onboarding_progress(store, employee_id)
    
    return record

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store["employees"]:
        return False
    
    # Set status to inactive instead of hard delete
    store["employees"][employee_id]["status"] = "inactive"
    store["employees"][employee_id]["updated_at"] = datetime.utcnow()
    
    # Reassign tasks where this employee is assignee
    for task in store["onboarding_tasks"].values():
        if task.get("assignee_id") == employee_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    return True

# Onboarding task functions
def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store["onboarding_tasks"])
    return f"TSK-{count + 1:04d}"

def _get_employee_name(store: dict[str, Any], employee_id: str) -> Optional[str]:
    if not employee_id:
        return None
    employee = store["employees"].get(employee_id)
    if employee:
        return f"{employee['first_name']} {employee['last_name']}"
    return None

def _is_task_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < date.today() if due_date else False

def create_onboarding_task(store: dict[str, Any], data: OnboardingTaskRequest) -> dict:
    # Validate employee exists
    if data.employee_id not in store["employees"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate assignee exists if provided
    if data.assignee_id and data.assignee_id not in store["employees"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Assignee not found")
    
    # Validate workflow exists if provided
    if data.workflow_id and data.workflow_id not in store["workflows"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Check if task should be overdue
    status = data.status or "pending"
    if isinstance(data.due_date, date) and data.due_date < date.today():
        status = "overdue"
    
    record = {
        "id": task_id,
        "task_number": _next_task_number(store),
        **data.model_dump(),
        "status": status,
        "completion_date": None,
        "completion_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["employee_name"] = _get_employee_name(store, data.employee_id)
    record["assignee_name"] = _get_employee_name(store, data.assignee_id)
    record["is_overdue"] = _is_task_overdue(record)
    
    store["onboarding_tasks"][task_id] = record
    return record

def get_onboarding_tasks(store: dict[str, Any], employee_id: str = None, status: str = None,
                        category: str = None, assignee_id: str = None,
                        sort_by: str = "due_date", order: str = "asc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store["onboarding_tasks"].values())
    
    # Add computed fields
    for item in items:
        item["employee_name"] = _get_employee_name(store, item.get("employee_id"))
        item["assignee_name"] = _get_employee_name(store, item.get("assignee_id"))
        item["is_overdue"] = _is_task_overdue(item)
    
    # Filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if category:
        items = [i for i in items if i.get("category") == category]
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "tasks": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_onboarding_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["onboarding_tasks"].get(task_id)
    if task:
        task = task.copy()
        task["employee_name"] = _get_employee_name(store, task.get("employee_id"))
        task["assignee_name"] = _get_employee_name(store, task.get("assignee_id"))
        task["is_overdue"] = _is_task_overdue(task)
    return task

def update_onboarding_task(store: dict[str, Any], task_id: str, data: OnboardingTaskRequest) -> Optional[dict]:
    if task_id not in store["onboarding_tasks"]:
        return None
    
    # Validate foreign keys
    if data.employee_id not in store["employees"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Employee not found")
    
    if data.assignee_id and data.assignee_id not in store["employees"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Assignee not found")
    
    if data.workflow_id and data.workflow_id not in store["workflows"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    record = store["onboarding_tasks"][task_id]
    for field, value in data.model_dump().items():
        if field != "task_number":  # immutable
            record[field] = value
    
    # Auto-set completion date when status changes to completed
    if data.status == "completed" and record.get("completion_date") is None:
        record["completion_date"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    record["employee_name"] = _get_employee_name(store, data.employee_id)
    record["assignee_name"] = _get_employee_name(store, data.assignee_id)
    record["is_overdue"] = _is_task_overdue(record)
    
    return record

def delete_onboarding_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["onboarding_tasks"]:
        return False
    del store["onboarding_tasks"][task_id]
    return True

def complete_onboarding_task(store: dict[str, Any], task_id: str, completion_notes: str = None) -> Optional[dict]:
    if task_id not in store["onboarding_tasks"]:
        return None
    
    record = store["onboarding_tasks"][task_id]
    record["status"] = "completed"
    record["completion_date"] = datetime.utcnow()
    record["completion_notes"] = completion_notes
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    record["employee_name"] = _get_employee_name(store, record.get("employee_id"))
    record["assignee_name"] = _get_employee_name(store, record.get("assignee_id"))
    record["is_overdue"] = False  # completed tasks are not overdue
    
    return record

# Workflow functions
def _get_workflow_usage_count(store: dict[str, Any], workflow_id: str) -> int:
    return sum(1 for task in store["onboarding_tasks"].values() 
               if task.get("workflow_id") == workflow_id)

def create_workflow(store: dict[str, Any], data: WorkflowRequest) -> dict:
    workflow_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": workflow_id,
        **data.model_dump(),
        "usage_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store["workflows"][workflow_id] = record
    return record

def get_workflows(store: dict[str, Any], department: str = None, role: str = None,
                 active: bool = None, sort_by: str = "name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workflows"].values())
    
    # Add computed fields
    for item in items:
        item["usage_count"] = _get_workflow_usage_count(store, item["id"])
    
    # Filters
    if department:
        items = [i for i in items if i.get("department") == department]
    if role:
        items = [i for i in items if i.get("role") == role]
    if active is not None:
        items = [i for i in items if i.get("is_active") == active]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "workflows": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    workflow = store["workflows"].get(workflow_id)
    if workflow:
        workflow = workflow.copy()
        workflow["usage_count"] = _get_workflow_usage_count(store, workflow_id)
    return workflow

def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowRequest) -> Optional[dict]:
    if workflow_id not in store["workflows"]:
        return None
    
    record = store["workflows"][workflow_id]
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["usage_count"] = _get_workflow_usage_count(store, workflow_id)
    
    return record

def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store["workflows"]:
        return False
    
    # Orphan related tasks (set workflow_id to null)
    for task in store["onboarding_tasks"].values():
        if task.get("workflow_id") == workflow_id:
            task["workflow_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store["workflows"][workflow_id]
    return True

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any], period: str = "month") -> dict:
    employees = list(store["employees"].values())
    tasks = list(store["onboarding_tasks"].values())
    
    # Basic counts
    active_employees = sum(1 for emp in employees if emp.get("status") == "active")
    pending_onboarding = sum(1 for emp in employees if emp.get("status") == "pending")
    
    # Overdue tasks
    today = date.today()
    overdue_tasks = 0
    for task in tasks:
        due_date = task.get("due_date")
        if isinstance(due_date, str):
            due_date = datetime.fromisoformat(due_date).date()
        elif isinstance(due_date, datetime):
            due_date = due_date.date()
        
        if (task.get("status") != "completed" and due_date and due_date < today):
            overdue_tasks += 1
    
    # Completed this month
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    completed_this_month = 0
    completion_days = []
    
    for task in tasks:
        if task.get("status") == "completed" and task.get("completion_date"):
            completion_date = task["completion_date"]
            if isinstance(completion_date, str):
                completion_date = datetime.fromisoformat(completion_date.replace("Z", "+00:00"))
            
            if completion_date >= month_start:
                completed_this_month += 1
                
                # Calculate completion days
                created_at = task.get("created_at")
                if created_at:
                    if isinstance(created_at, str):
                        created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                    days = (completion_date - created_at).days
                    completion_days.append(days)
    
    # Average completion days
    avg_completion_days = sum(completion_days) / len(completion_days) if completion_days else 0
    
    # Recent hires (last 30 days)
    thirty_days_ago = now - timedelta(days=30)
    recent_hires = []
    for emp in employees:
        created_at = emp.get("created_at")
        if created_at:
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
            if created_at >= thirty_days_ago:
                emp_copy = emp.copy()
                emp_copy["manager_name"] = _get_manager_name(store, emp.get("manager_id"))
                emp_copy["onboarding_progress"] = _calculate_onboarding_progress(store, emp["id"])
                recent_hires.append(emp_copy)
    
    # Sort recent hires by creation date, newest first
    recent_hires.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    recent_hires = recent_hires[:5]  # Limit to 5 most recent
    
    return {
        "active_employees": active_employees,
        "pending_onboarding": pending_onboarding,
        "overdue_tasks": overdue_tasks,
        "completed_this_month": completed_this_month,
        "avg_completion_days": round(avg_completion_days, 1),
        "recent_hires": recent_hires
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["employees"]:
        return  # Already seeded
    
    # Create sample employees
    from src.schemas import EmployeeRequest
    
    # Create CEO first (no manager)
    ceo_data = EmployeeRequest(
        first_name="Sarah",
        last_name="Johnson",
        email="sarah.johnson@company.com",
        department="Executive",
        role="CEO",
        manager_id="",
        hire_date=date.today() - timedelta(days=1000),
        phone="555-0001",
        office_location="New York HQ",
        employee_type="full_time",
        status="active"
    )
    ceo_data.manager_id = None  # Override for CEO
    ceo = create_employee(store, ceo_data)
    ceo_id = ceo["id"]
    
    # Create other employees with CEO as manager
    employees_data = [
        {
            "first_name": "Michael",
            "last_name": "Chen",
            "email": "michael.chen@company.com",
            "department": "Engineering",
            "role": "Senior Developer",
            "hire_date": date.today() - timedelta(days=500),
            "phone": "555-0002",
            "employee_type": "full_time",
            "status": "active"
        },
        {
            "first_name": "Emily",
            "last_name": "Rodriguez",
            "email": "emily.rodriguez@company.com",
            "department": "HR",
            "role": "HR Manager",
            "hire_date": date.today() - timedelta(days=300),
            "phone": "555-0003",
            "employee_type": "full_time",
            "status": "active"
        },
        {
            "first_name": "David",
            "last_name": "Kim",
            "email": "david.kim@company.com",
            "department": "Engineering",
            "role": "Junior Developer",
            "hire_date": date.today() - timedelta(days=30),
            "phone": "555-0004",
            "employee_type": "full_time",
            "status": "pending"
        },
        {
            "first_name": "Jessica",
            "last_name": "Williams",
            "email": "jessica.williams@company.com",
            "department": "Marketing",
            "role": "Marketing Specialist",
            "hire_date": date.today() - timedelta(days=10),
            "phone": "555-0005",
            "employee_type": "contract",
            "status": "pending"
        }
    ]
    
    created_employees = []
    for emp_data in employees_data:
        emp_request = EmployeeRequest(
            manager_id=ceo_id,
            office_location="New York HQ",
            **emp_data
        )
        created_employees.append(create_employee(store, emp_request))
    
    # Create sample workflows
    from src.schemas import WorkflowRequest
    
    workflows_data = [
        {
            "name": "Engineering Onboarding",
            "department": "Engineering",
            "role": "Developer",
            "description": "Complete onboarding process for new engineering hires",
            "template_tasks": '[{"title": "Setup development environment", "category": "it", "estimated_hours": 4}, {"title": "Security training", "category": "training", "estimated_hours": 2}]',
            "is_active": True,
            "estimated_days": 14
        },
        {
            "name": "HR General Onboarding",
            "department": "HR",
            "description": "Standard onboarding for all new employees",
            "template_tasks": '[{"title": "Complete I-9 form", "category": "hr", "estimated_hours": 1}, {"title": "Benefits enrollment", "category": "hr", "estimated_hours": 2}]',
            "is_active": True,
            "estimated_days": 7
        },
        {
            "name": "Marketing Team Setup",
            "department": "Marketing",
            "role": "Marketing Specialist",
            "description": "Onboarding process for marketing team members",
            "template_tasks": '[{"title": "Brand guidelines training", "category": "training", "estimated_hours": 3}]',
            "is_active": True,
            "estimated_days": 10
        }
    ]
    
    created_workflows = []
    for workflow_data in workflows_data:
        workflow_request = WorkflowRequest(**workflow_data)
        created_workflows.append(create_workflow(store, workflow_request))
    
    # Create sample onboarding tasks
    from src.schemas import OnboardingTaskRequest
    
    # Get employees who are pending
    pending_employees = [emp for emp in created_employees if emp["status"] == "pending"]
    hr_manager = next((emp for emp in created_employees if emp["role"] == "HR Manager"), None)
    
    if pending_employees and hr_manager:
        tasks_data = [
            {
                "title": "Complete New Hire Paperwork",
                "description": "Fill out all required forms including W-4, I-9, and emergency contacts",
                "employee_id": pending_employees[0]["id"],
                "assignee_id": hr_manager["id"],
                "category": "hr",
                "priority": "high",
                "due_date": date.today() + timedelta(days=3),
                "estimated_hours": 2,
                "status": "pending",
                "workflow_id": created_workflows[1]["id"]
            },
            {
                "title": "IT Equipment Setup",
                "description": "Provision laptop, accounts, and development tools",
                "employee_id": pending_employees[0]["id"],
                "assignee_id": ceo_id,
                "category": "it",
                "priority": "high",
                "due_date": date.today() + timedelta(days=1),
                "estimated_hours": 4,
                "status": "in_progress",
                "workflow_id": created_workflows[0]["id"]
            },
            {
                "title": "Security Training Module",
                "description": "Complete mandatory cybersecurity awareness training",
                "employee_id": pending_employees[0]["id"],
                "category": "training",
                "priority": "medium",
                "due_date": date.today() + timedelta(days=7),
                "estimated_hours": 3,
                "status": "pending"
            },
            {
                "title": "Office Tour and Badge Photo",
                "description": "Get familiar with office layout and take ID photo",
                "employee_id": pending_employees[0]["id"],
                "assignee_id": hr_manager["id"],
                "category": "facilities",
                "priority": "low",
                "due_date": date.today() + timedelta(days=5),
                "estimated_hours": 1,
                "status": "pending"
            }
        ]
        
        # Add a completed task to show progress
        tasks_data.append({
            "title": "Welcome Email Sent",
            "description": "Send welcome email with first day information",
            "employee_id": pending_employees[0]["id"],
            "assignee_id": hr_manager["id"],
            "category": "documentation",
            "priority": "medium",
            "due_date": date.today() - timedelta(days=1),
            "estimated_hours": 1,
            "status": "completed",
            "workflow_id": created_workflows[1]["id"]
        })
        
        # Create tasks for second pending employee if exists
        if len(pending_employees) > 1:
            tasks_data.extend([
                {
                    "title": "Marketing Tools Training",
                    "description": "Introduction to marketing software and tools",
                    "employee_id": pending_employees[1]["id"],
                    "category": "training",
                    "priority": "medium",
                    "due_date": date.today() + timedelta(days=14),
                    "estimated_hours": 6,
                    "status": "pending",
                    "workflow_id": created_workflows[2]["id"]
                },
                {
                    "title": "Contract Review",
                    "description": "Review and sign employment contract",
                    "employee_id": pending_employees[1]["id"],
                    "assignee_id": hr_manager["id"],
                    "category": "hr",
                    "priority": "critical",
                    "due_date": date.today() - timedelta(days=2),  # Overdue task
                    "estimated_hours": 1,
                    "status": "overdue"
                }
            ])
        
        for task_data in tasks_data:
            task_request = OnboardingTaskRequest(**task_data)
            task = create_onboarding_task(store, task_request)
            
            # Set completion date for completed tasks
            if task["status"] == "completed":
                task["completion_date"] = datetime.utcnow() - timedelta(hours=12)
                task["completion_notes"] = "Task completed successfully"