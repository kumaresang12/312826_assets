import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from fastapi import HTTPException
from src.schemas import ModuleRequest, PipelineRequest, TaskRequest
from src.database import get_store

# Module Operations
_MODULES_COLLECTION = "modules"

def create_module(store: dict[str, Any], data: ModuleRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES_COLLECTION][record_id] = record
    return record

def get_modules(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority: str = None,
    technology: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MODULES_COLLECTION].values())

    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower() or
               search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by technology (java_technology or python_technology)
    if technology:
        technology_lower = technology.lower()
        items = [
            i for i in items
            if technology_lower in str(i.get("java_technology", "")).lower() or
               technology_lower in str(i.get("python_technology", "")).lower()
        ]

    # Sort by created_at descending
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

def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_MODULES_COLLECTION].get(module_id)

def update_module(store: dict[str, Any], module_id: str, data: ModuleRequest) -> Optional[dict]:
    record = store[_MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    # Update all fields from the request data
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES_COLLECTION]:
        return False
    
    # Cascade delete all related tasks
    tasks_to_delete = [
        task_id for task_id, task in store["tasks"].items()
        if task.get("module_id") == module_id
    ]
    for task_id in tasks_to_delete:
        del store["tasks"][task_id]
    
    del store[_MODULES_COLLECTION][module_id]
    return True

# Pipeline Operations
_PIPELINES_COLLECTION = "pipelines"

def create_pipeline(store: dict[str, Any], data: PipelineRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES_COLLECTION][record_id] = record
    return record

def get_pipelines(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    type: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PIPELINES_COLLECTION].values())

    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower() or
               search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by type
    if type:
        items = [i for i in items if i.get("type") == type]

    # Sort by created_at descending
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

def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store[_PIPELINES_COLLECTION].get(pipeline_id)

def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineRequest) -> Optional[dict]:
    record = store[_PIPELINES_COLLECTION].get(pipeline_id)
    if not record:
        return None
    
    # Update all fields from the request data
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store[_PIPELINES_COLLECTION]:
        return False
    del store[_PIPELINES_COLLECTION][pipeline_id]
    return True

# Task Operations
_TASKS_COLLECTION = "tasks"

def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate that module_id exists
    if data.module_id not in store[_MODULES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Module not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS_COLLECTION][record_id] = record
    return record

def get_tasks(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    assignee: str = None,
    module_id: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TASKS_COLLECTION].values())

    # Search in title and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower() or
               search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by assignee
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Sort by created_at descending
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
    return store[_TASKS_COLLECTION].get(task_id)

def update_task(store: dict[str, Any], task_id: str, data: TaskRequest) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # Validate that module_id exists if it's being updated
    if data.module_id != record.get("module_id") and data.module_id not in store[_MODULES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Module not found")
    
    # Update all fields from the request data
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    del store[_TASKS_COLLECTION][task_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed modules
    if not store[_MODULES_COLLECTION]:
        modules_data = [
            {
                "name": "User Authentication Service",
                "description": "Legacy Java Spring Security implementation needs migration to FastAPI with JWT",
                "java_technology": "Spring Security",
                "python_technology": "FastAPI + JWT",
                "priority": "high",
                "status": "in_progress",
                "estimated_hours": 80,
                "completion_percentage": 35
            },
            {
                "name": "Payment Processing Module",
                "description": "Java Stripes integration requiring conversion to Python payment gateway",
                "java_technology": "Java Stripes API",
                "python_technology": "Stripe Python SDK",
                "priority": "high",
                "status": "pending",
                "estimated_hours": 120,
                "completion_percentage": 0
            },
            {
                "name": "Data Analytics Pipeline",
                "description": "Hadoop MapReduce jobs migration to Apache Airflow with Python",
                "java_technology": "Hadoop MapReduce",
                "python_technology": "Apache Airflow",
                "priority": "medium",
                "status": "pending",
                "estimated_hours": 200,
                "completion_percentage": 0
            },
            {
                "name": "Email Notification System",
                "description": "Java Mail API migration to Python email libraries",
                "java_technology": "Java Mail API",
                "python_technology": "Python smtplib",
                "priority": "low",
                "status": "completed",
                "estimated_hours": 40,
                "completion_percentage": 100
            },
            {
                "name": "File Upload Handler",
                "description": "Apache Commons FileUpload migration to FastAPI file handling",
                "java_technology": "Apache Commons FileUpload",
                "python_technology": "FastAPI File Upload",
                "priority": "medium",
                "status": "on_hold",
                "estimated_hours": 60,
                "completion_percentage": 15
            }
        ]
        
        module_ids = []
        for module_data in modules_data:
            module = create_module(store, ModuleRequest(**module_data))
            module_ids.append(module["id"])
    
    # Seed pipelines
    if not store[_PIPELINES_COLLECTION]:
        pipelines_data = [
            {
                "name": "Daily User Data ETL",
                "description": "Extract user activity data from MySQL, transform, and load into data warehouse",
                "type": "batch",
                "schedule_cron": "0 2 * * *",
                "status": "active",
                "java_class": "com.company.etl.UserDataETL",
                "python_dag": "user_data_etl_dag.py",
                "config_json": {"source_db": "mysql", "target_db": "redshift", "chunk_size": 1000}
            },
            {
                "name": "Real-time Order Processing",
                "description": "Stream processing pipeline for handling incoming orders from Kafka",
                "type": "streaming",
                "schedule_cron": "* * * * *",
                "status": "migrated",
                "java_class": "com.company.stream.OrderProcessor",
                "python_dag": "order_stream_processor.py",
                "config_json": {"kafka_topic": "orders", "consumer_group": "order-processors"}
            },
            {
                "name": "Customer API Gateway",
                "description": "API gateway for customer-facing services with rate limiting",
                "type": "api",
                "schedule_cron": "N/A",
                "status": "active",
                "java_class": "com.company.gateway.CustomerGateway",
                "python_dag": "customer_api_gateway.py",
                "config_json": {"rate_limit": "1000/hour", "timeout": 30}
            },
            {
                "name": "Legacy Report Generator",
                "description": "Monthly financial reports generation pipeline",
                "type": "batch",
                "schedule_cron": "0 1 1 * *",
                "status": "deprecated",
                "java_class": "com.company.reports.FinancialReports",
                "config_json": {"output_format": "PDF", "email_recipients": ["finance@company.com"]}
            }
        ]
        
        for pipeline_data in pipelines_data:
            create_pipeline(store, PipelineRequest(**pipeline_data))
    
    # Seed tasks
    if not store[_TASKS_COLLECTION] and store[_MODULES_COLLECTION]:
        module_ids = list(store[_MODULES_COLLECTION].keys())
        tasks_data = [
            {
                "title": "Analyze Spring Security Implementation",
                "description": "Review existing Spring Security configuration and identify migration requirements",
                "type": "analysis",
                "status": "completed",
                "assignee": "Alice Johnson",
                "module_id": module_ids[0],
                "estimated_hours": 16,
                "actual_hours": 18,
                "due_date": date.today() - timedelta(days=5)
            },
            {
                "title": "Implement JWT Authentication",
                "description": "Create FastAPI JWT authentication middleware and user login endpoints",
                "type": "coding",
                "status": "in_progress",
                "assignee": "Bob Smith",
                "module_id": module_ids[0],
                "estimated_hours": 24,
                "actual_hours": 12,
                "due_date": date.today() + timedelta(days=3)
            },
            {
                "title": "Setup Payment Gateway Integration",
                "description": "Research and implement Stripe Python SDK integration patterns",
                "type": "analysis",
                "status": "todo",
                "assignee": "Carol Davis",
                "module_id": module_ids[1],
                "estimated_hours": 20,
                "actual_hours": 0,
                "due_date": date.today() + timedelta(days=7)
            },
            {
                "title": "Write Unit Tests for Authentication",
                "description": "Comprehensive test coverage for JWT authentication flows",
                "type": "testing",
                "status": "review",
                "assignee": "David Wilson",
                "module_id": module_ids[0],
                "estimated_hours": 12,
                "actual_hours": 14,
                "due_date": date.today() + timedelta(days=1)
            },
            {
                "title": "Create Migration Documentation",
                "description": "Document the authentication migration process and deployment steps",
                "type": "documentation",
                "status": "todo",
                "assignee": "Eve Brown",
                "module_id": module_ids[0],
                "estimated_hours": 8,
                "actual_hours": 0,
                "due_date": date.today() + timedelta(days=10)
            },
            {
                "title": "Design Airflow DAG Architecture",
                "description": "Plan the data pipeline migration from MapReduce to Airflow",
                "type": "analysis",
                "status": "blocked",
                "assignee": "Frank Miller",
                "module_id": module_ids[2],
                "estimated_hours": 32,
                "actual_hours": 8,
                "due_date": date.today() + timedelta(days=14)
            },
            {
                "title": "Deploy Email Service to Production",
                "description": "Deploy the migrated Python email service and monitor performance",
                "type": "deployment",
                "status": "completed",
                "assignee": "Grace Taylor",
                "module_id": module_ids[3],
                "estimated_hours": 4,
                "actual_hours": 6,
                "due_date": date.today() - timedelta(days=2)
            }
        ]
        
        for task_data in tasks_data:
            create_task(store, TaskRequest(**task_data))