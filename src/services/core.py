import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from fastapi import HTTPException
from src.schemas import (
    ProjectRequest, ProjectUpdate,
    TaskRequest, TaskUpdate,
    DeveloperRequest, DeveloperUpdate
)
from src.database import get_store

_PROJECTS_COLLECTION = "projects"
_TASKS_COLLECTION = "tasks"
_DEVELOPERS_COLLECTION = "developers"

# Project functions
def create_project(store: dict[str, Any], data: ProjectRequest) -> dict:
    # Validate deadline is not in the past
    if data.deadline and data.deadline < date.today():
        raise HTTPException(status_code=422, detail="Deadline cannot be in the past")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": data.actual_hours or 0,
        "completion_percentage": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PROJECTS_COLLECTION][record_id] = record
    return record

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if project:
        # Calculate completion percentage
        project = dict(project)
        project["completion_percentage"] = _calculate_completion_percentage(store, project_id)
    return project

def get_projects(store: dict[str, Any], status: str = None, priority: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROJECTS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    # Calculate completion percentage for each project
    for item in items:
        item["completion_percentage"] = _calculate_completion_percentage(store, item["id"])
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "projects": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_project(store: dict[str, Any], project_id: str, data: ProjectRequest) -> Optional[dict]:
    record = store[_PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    # Validate deadline is not in the past
    if data.deadline and data.deadline < date.today():
        raise HTTPException(status_code=422, detail="Deadline cannot be in the past")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["completion_percentage"] = _calculate_completion_percentage(store, project_id)
    
    return record

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS_COLLECTION]:
        return False
    
    # Check if any tasks are in progress
    in_progress_tasks = [
        task for task in store[_TASKS_COLLECTION].values()
        if task.get("project_id") == project_id and task.get("status") == "in_progress"
    ]
    
    if in_progress_tasks:
        raise HTTPException(
            status_code=400, 
            detail="Cannot delete project with tasks in progress"
        )
    
    # Delete all associated tasks first
    task_ids_to_delete = [
        task_id for task_id, task in store[_TASKS_COLLECTION].items()
        if task.get("project_id") == project_id
    ]
    
    for task_id in task_ids_to_delete:
        del store[_TASKS_COLLECTION][task_id]
    
    # Delete the project
    del store[_PROJECTS_COLLECTION][project_id]
    return True

def _calculate_completion_percentage(store: dict[str, Any], project_id: str) -> float:
    project_tasks = [
        task for task in store[_TASKS_COLLECTION].values()
        if task.get("project_id") == project_id
    ]
    
    if not project_tasks:
        return 0.0
    
    completed_tasks = [
        task for task in project_tasks
        if task.get("status") == "completed"
    ]
    
    return (len(completed_tasks) / len(project_tasks)) * 100.0

# Task functions
def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate project exists
    if data.project_id not in store[_PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assigned developer exists and is available
    if data.assigned_to:
        developer = store[_DEVELOPERS_COLLECTION].get(data.assigned_to)
        if not developer:
            raise HTTPException(status_code=404, detail="Developer not found")
        if not developer.get("available", True):
            raise HTTPException(
                status_code=400, 
                detail="Cannot assign task to unavailable developer"
            )
    
    # Validate actual hours don't exceed 150% of estimated
    if data.actual_hours and data.actual_hours > data.estimated_hours * 1.5:
        raise HTTPException(
            status_code=422,
            detail="Actual hours cannot exceed 150% of estimated hours"
        )
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": data.actual_hours or 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS_COLLECTION][record_id] = record
    
    # Update project priority if task is critical and project priority is lower
    _handle_priority_escalation(store, data.project_id, data.priority)
    
    return record

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if task:
        task = dict(task)
        # Add project name
        project = store[_PROJECTS_COLLECTION].get(task["project_id"])
        task["project_name"] = project.get("name") if project else None
        
        # Add assigned developer name
        if task.get("assigned_to"):
            developer = store[_DEVELOPERS_COLLECTION].get(task["assigned_to"])
            task["assigned_developer_name"] = developer.get("name") if developer else None
        else:
            task["assigned_developer_name"] = None
    
    return task

def get_tasks(store: dict[str, Any], project_id: str = None, status: str = None,
             assigned_to: str = None, task_type: str = None, 
             page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TASKS_COLLECTION].values())
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Filter by task_type
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    # Add project names and developer names
    for item in items:
        project = store[_PROJECTS_COLLECTION].get(item["project_id"])
        item["project_name"] = project.get("name") if project else None
        
        if item.get("assigned_to"):
            developer = store[_DEVELOPERS_COLLECTION].get(item["assigned_to"])
            item["assigned_developer_name"] = developer.get("name") if developer else None
        else:
            item["assigned_developer_name"] = None
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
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

def update_task(store: dict[str, Any], task_id: str, data: TaskRequest) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # Validate project exists if being updated
    if data.project_id and data.project_id not in store[_PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assigned developer exists and is available if being updated
    if data.assigned_to:
        developer = store[_DEVELOPERS_COLLECTION].get(data.assigned_to)
        if not developer:
            raise HTTPException(status_code=404, detail="Developer not found")
        if not developer.get("available", True):
            raise HTTPException(
                status_code=400,
                detail="Cannot assign task to unavailable developer"
            )
    
    # Validate actual hours don't exceed 150% of estimated
    estimated_hours = data.estimated_hours
    actual_hours = data.actual_hours
    if actual_hours and actual_hours > estimated_hours * 1.5:
        raise HTTPException(
            status_code=422,
            detail="Actual hours cannot exceed 150% of estimated hours"
        )
    
    # Validate status transitions
    current_status = record.get("status")
    new_status = data.status
    if not _is_valid_status_transition(current_status, new_status):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status transition from {current_status} to {new_status}"
        )
    
    old_project_id = record.get("project_id")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update project completion percentage
    if old_project_id:
        # Update old project's completion percentage
        project = store[_PROJECTS_COLLECTION].get(old_project_id)
        if project:
            project["completion_percentage"] = _calculate_completion_percentage(store, old_project_id)
    
    # Update new project's completion percentage if different
    new_project_id = record.get("project_id")
    if new_project_id and new_project_id != old_project_id:
        project = store[_PROJECTS_COLLECTION].get(new_project_id)
        if project:
            project["completion_percentage"] = _calculate_completion_percentage(store, new_project_id)
    
    # Handle priority escalation
    if data.priority:
        _handle_priority_escalation(store, new_project_id or old_project_id, data.priority)
    
    return record

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    
    task = store[_TASKS_COLLECTION][task_id]
    project_id = task.get("project_id")
    
    del store[_TASKS_COLLECTION][task_id]
    
    # Update project completion percentage
    if project_id:
        project = store[_PROJECTS_COLLECTION].get(project_id)
        if project:
            project["completion_percentage"] = _calculate_completion_percentage(store, project_id)
    
    return True

def _is_valid_status_transition(current_status: str, new_status: str) -> bool:
    """Validate task status transitions"""
    valid_transitions = {
        "pending": ["in_progress", "blocked"],
        "in_progress": ["completed", "blocked", "pending"],
        "completed": [],  # Completed tasks cannot change status
        "blocked": ["pending", "in_progress"]
    }
    
    if current_status == new_status:
        return True
    
    return new_status in valid_transitions.get(current_status, [])

def _handle_priority_escalation(store: dict[str, Any], project_id: str, task_priority: str) -> None:
    """Handle priority escalation rules"""
    if task_priority != "critical":
        return
    
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if not project:
        return
    
    # Priority levels: low=0, medium=1, high=2, critical=3
    priority_levels = {"low": 0, "medium": 1, "high": 2, "critical": 3}
    
    current_priority = project.get("priority", "low")
    if priority_levels.get(current_priority, 0) < priority_levels.get("high", 2):
        project["priority"] = "high"
        project["updated_at"] = datetime.utcnow()

# Developer functions
def create_developer(store: dict[str, Any], data: DeveloperRequest) -> dict:
    # Validate unique email
    existing_emails = [dev.get("email") for dev in store[_DEVELOPERS_COLLECTION].values()]
    if data.email in existing_emails:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate skills array contains at least one valid skill
    if not data.skills:
        raise HTTPException(status_code=422, detail="At least one skill is required")
    
    # Validate current_project_id exists if provided
    if data.current_project_id:
        if data.current_project_id not in store[_PROJECTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Current project not found")
        # Set available to false when assigned to a project
        data.available = False
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DEVELOPERS_COLLECTION][record_id] = record
    return record

def get_developer(store: dict[str, Any], developer_id: str) -> Optional[dict]:
    developer = store[_DEVELOPERS_COLLECTION].get(developer_id)
    if developer:
        developer = dict(developer)
        
        # Add current project name
        if developer.get("current_project_id"):
            project = store[_PROJECTS_COLLECTION].get(developer["current_project_id"])
            developer["current_project_name"] = project.get("name") if project else None
        else:
            developer["current_project_name"] = None
        
        # Calculate active tasks count
        developer["active_tasks_count"] = _calculate_active_tasks_count(store, developer_id)
        
        # Calculate total hours logged
        developer["total_hours_logged"] = _calculate_total_hours_logged(store, developer_id)
    
    return developer

def get_developers(store: dict[str, Any], skill: str = None, available: bool = None,
                  search: str = None) -> list[dict]:
    items = list(store[_DEVELOPERS_COLLECTION].values())
    
    # Filter by skill
    if skill:
        items = [i for i in items if skill in i.get("skills", [])]
    
    # Filter by availability
    if available is not None:
        items = [i for i in items if i.get("available") == available]
    
    # Search in name and email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("email", "")).lower()]
    
    # Add computed fields
    for item in items:
        # Add current project name
        if item.get("current_project_id"):
            project = store[_PROJECTS_COLLECTION].get(item["current_project_id"])
            item["current_project_name"] = project.get("name") if project else None
        else:
            item["current_project_name"] = None
        
        # Calculate active tasks count
        item["active_tasks_count"] = _calculate_active_tasks_count(store, item["id"])
        
        # Calculate total hours logged
        item["total_hours_logged"] = _calculate_total_hours_logged(store, item["id"])
    
    return items

def update_developer(store: dict[str, Any], developer_id: str, data: DeveloperRequest) -> Optional[dict]:
    record = store[_DEVELOPERS_COLLECTION].get(developer_id)
    if not record:
        return None
    
    # Validate email uniqueness if being updated
    if data.email and data.email != record.get("email"):
        existing_emails = [
            dev.get("email") for dev_id, dev in store[_DEVELOPERS_COLLECTION].items()
            if dev_id != developer_id
        ]
        if data.email in existing_emails:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate skills array contains at least one valid skill
    if data.skills is not None and not data.skills:
        raise HTTPException(status_code=422, detail="At least one skill is required")
    
    # Validate current_project_id exists if provided
    if data.current_project_id:
        if data.current_project_id not in store[_PROJECTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Current project not found")
        # Set available to false when assigned to a project
        data.available = False
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_developer(store: dict[str, Any], developer_id: str) -> bool:
    if developer_id not in store[_DEVELOPERS_COLLECTION]:
        return False
    
    # Set assigned_to to None for all tasks assigned to this developer
    for task in store[_TASKS_COLLECTION].values():
        if task.get("assigned_to") == developer_id:
            task["assigned_to"] = None
            task["assigned_developer_name"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[_DEVELOPERS_COLLECTION][developer_id]
    return True

def _calculate_active_tasks_count(store: dict[str, Any], developer_id: str) -> int:
    """Calculate count of active tasks for a developer"""
    active_statuses = ["pending", "in_progress", "blocked"]
    active_tasks = [
        task for task in store[_TASKS_COLLECTION].values()
        if task.get("assigned_to") == developer_id and task.get("status") in active_statuses
    ]
    return len(active_tasks)

def _calculate_total_hours_logged(store: dict[str, Any], developer_id: str) -> int:
    """Calculate total hours logged by a developer"""
    developer_tasks = [
        task for task in store[_TASKS_COLLECTION].values()
        if task.get("assigned_to") == developer_id
    ]
    total_hours = sum(task.get("actual_hours", 0) for task in developer_tasks)
    return total_hours

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed developers first
    if not store[_DEVELOPERS_COLLECTION]:
        # Create sample developers
        dev1_data = DeveloperRequest(
            name="Alice Johnson",
            email="alice.johnson@example.com",
            skills=["laravel", "spring_boot", "mysql", "jpa"],
            hourly_rate=Decimal("85.00"),
            available=True
        )
        dev1 = create_developer(store, dev1_data)
        
        dev2_data = DeveloperRequest(
            name="Bob Chen",
            email="bob.chen@example.com", 
            skills=["spring_boot", "jpa", "rest_api", "junit"],
            hourly_rate=Decimal("90.00"),
            available=True
        )
        dev2 = create_developer(store, dev2_data)
        
        dev3_data = DeveloperRequest(
            name="Carol Smith",
            email="carol.smith@example.com",
            skills=["laravel", "mysql", "rest_api"],
            hourly_rate=Decimal("75.00"),
            available=False
        )
        dev3 = create_developer(store, dev3_data)
        
        dev4_data = DeveloperRequest(
            name="David Rodriguez",
            email="david.rodriguez@example.com",
            skills=["spring_boot", "junit", "jpa", "mysql"],
            hourly_rate=Decimal("95.00"),
            available=True
        )
        dev4 = create_developer(store, dev4_data)
    
    # Seed projects
    if not store[_PROJECTS_COLLECTION]:
        project1_data = ProjectRequest(
            name="E-commerce Platform Migration",
            description="Migrate large e-commerce platform from Laravel 8 to Spring Boot 3",
            priority="high",
            status="in_progress",
            estimated_hours=480,
            actual_hours=120,
            laravel_version="8.75.0",
            target_spring_boot_version="3.1.0",
            database_type="mysql",
            codebase_size="large",
            deadline=date.today() + timedelta(days=90)
        )
        project1 = create_project(store, project1_data)
        
        project2_data = ProjectRequest(
            name="CRM System Modernization",
            description="Update legacy CRM system to modern Spring Boot architecture",
            priority="medium",
            status="planning",
            estimated_hours=240,
            laravel_version="7.30.0",
            target_spring_boot_version="3.0.5",
            database_type="postgresql",
            codebase_size="medium",
            deadline=date.today() + timedelta(days=60)
        )
        project2 = create_project(store, project2_data)
        
        project3_data = ProjectRequest(
            name="API Gateway Replacement",
            description="Replace Laravel API gateway with Spring Boot Cloud Gateway",
            priority="critical",
            status="testing",
            estimated_hours=160,
            actual_hours=140,
            laravel_version="9.19.0",
            target_spring_boot_version="3.1.2",
            database_type="mysql",
            codebase_size="small"
        )
        project3 = create_project(store, project3_data)
        
        project4_data = ProjectRequest(
            name="Content Management System",
            description="Migrate WordPress-like CMS from Laravel to Spring Boot",
            priority="low",
            status="on_hold",
            estimated_hours=320,
            laravel_version="8.83.0",
            target_spring_boot_version="3.0.8",
            database_type="mysql",
            codebase_size="medium",
            deadline=date.today() + timedelta(days=120)
        )
        project4 = create_project(store, project4_data)
    
    # Seed tasks
    if not store[_TASKS_COLLECTION]:
        # Get project and developer IDs
        projects = list(store[_PROJECTS_COLLECTION].values())
        developers = list(store[_DEVELOPERS_COLLECTION].values())
        
        if projects and developers:
            # Tasks for project 1 (E-commerce Platform)
            task1_data = TaskRequest(
                project_id=projects[0]["id"],
                title="Migrate User Authentication Controllers",
                description="Convert Laravel Auth controllers to Spring Security",
                task_type="controller_migration",
                status="completed",
                priority="high",
                assigned_to=developers[0]["id"],
                estimated_hours=24,
                actual_hours=20,
                laravel_file_path="app/Http/Controllers/Auth/",
                spring_boot_file_path="src/main/java/com/ecommerce/controller/auth/"
            )
            create_task(store, task1_data)
            
            task2_data = TaskRequest(
                project_id=projects[0]["id"],
                title="Convert Product Models to JPA Entities",
                description="Transform Eloquent models to JPA entities",
                task_type="model_migration",
                status="in_progress",
                priority="high",
                assigned_to=developers[1]["id"],
                estimated_hours=32,
                actual_hours=18,
                laravel_file_path="app/Models/Product.php",
                spring_boot_file_path="src/main/java/com/ecommerce/entity/Product.java"
            )
            create_task(store, task2_data)
            
            task3_data = TaskRequest(
                project_id=projects[0]["id"],
                title="Implement Order Processing Middleware",
                description="Replace Laravel middleware with Spring Boot filters",
                task_type="middleware_migration",
                status="pending",
                priority="medium",
                assigned_to=developers[2]["id"],
                estimated_hours=16,
                laravel_file_path="app/Http/Middleware/CheckOrderStatus.php"
            )
            create_task(store, task3_data)
            
            # Tasks for project 2 (CRM System)
            task4_data = TaskRequest(
                project_id=projects[1]["id"],
                title="Customer Data Validation Rules",
                description="Convert Laravel form requests to Spring Boot validation",
                task_type="validation_migration",
                status="pending",
                priority="medium",
                estimated_hours=20,
                laravel_file_path="app/Http/Requests/CustomerRequest.php"
            )
            create_task(store, task4_data)
            
            task5_data = TaskRequest(
                project_id=projects[1]["id"],
                title="Database Configuration Setup",
                description="Configure Spring Boot data sources and connection pools",
                task_type="configuration",
                status="pending",
                priority="high",
                estimated_hours=12
            )
            create_task(store, task5_data)
            
            # Tasks for project 3 (API Gateway)
            task6_data = TaskRequest(
                project_id=projects[2]["id"],
                title="API Endpoint Testing Suite",
                description="Convert PHPUnit tests to JUnit for API endpoints",
                task_type="test_migration",
                status="completed",
                priority="critical",
                assigned_to=developers[3]["id"],
                estimated_hours=28,
                actual_hours=32,
                laravel_file_path="tests/Feature/ApiTest.php",
                spring_boot_file_path="src/test/java/com/gateway/ApiTest.java"
            )
            create_task(store, task6_data)
            
            task7_data = TaskRequest(
                project_id=projects[2]["id"],
                title="Performance Optimization",
                description="Optimize Spring Boot application for high throughput",
                task_type="optimization",
                status="in_progress",
                priority="high",
                assigned_to=developers[0]["id"],
                estimated_hours=40,
                actual_hours=25,
                notes="Focus on connection pooling and caching strategies"
            )
            create_task(store, task7_data)