import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import ServiceCreate, ServiceUpdate, ParallelRunCreate, ParallelRunUpdate, DefectCreate, DefectUpdate

_SERVICE_COLLECTION = "services"
_PARALLEL_RUN_COLLECTION = "parallel_runs"
_DEFECT_COLLECTION = "defects"

# Service functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> dict:
    # Check for unique name
    existing_names = [s["name"] for s in store[_SERVICE_COLLECTION].values()]
    if data.name in existing_names:
        raise HTTPException(status_code=422, detail="Service name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICE_COLLECTION][record_id] = record
    return record

def get_services(store: dict[str, Any], status: str = None, team: str = None, 
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SERVICE_COLLECTION].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by team
    if team:
        items = [i for i in items if i.get("team") == team]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "services": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    return store[_SERVICE_COLLECTION].get(service_id)

def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[dict]:
    record = store[_SERVICE_COLLECTION].get(service_id)
    if not record:
        return None
    
    # Check for unique name if name is being updated
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        existing_names = [s["name"] for s_id, s in store[_SERVICE_COLLECTION].items() 
                         if s_id != service_id]
        if update_data["name"] in existing_names:
            raise HTTPException(status_code=422, detail="Service name must be unique")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICE_COLLECTION]:
        return False
    
    # Cascade delete parallel runs
    parallel_runs_to_delete = [pr_id for pr_id, pr in store[_PARALLEL_RUN_COLLECTION].items() 
                              if pr.get("service_id") == service_id]
    for pr_id in parallel_runs_to_delete:
        del store[_PARALLEL_RUN_COLLECTION][pr_id]
    
    # Cascade delete defects
    defects_to_delete = [d_id for d_id, d in store[_DEFECT_COLLECTION].items() 
                        if d.get("service_id") == service_id]
    for d_id in defects_to_delete:
        del store[_DEFECT_COLLECTION][d_id]
    
    del store[_SERVICE_COLLECTION][service_id]
    return True

# Parallel Run functions
def create_parallel_run(store: dict[str, Any], data: ParallelRunCreate) -> dict:
    # Validate service_id exists
    if data.service_id not in store[_SERVICE_COLLECTION]:
        raise HTTPException(status_code=422, detail="Service not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "started_at": None,
        "completed_at": None,
        "data_consistency_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PARALLEL_RUN_COLLECTION][record_id] = record
    return record

def get_parallel_runs(store: dict[str, Any], service_id: str = None, status: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PARALLEL_RUN_COLLECTION].values())

    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "parallel_runs": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_parallel_run(store: dict[str, Any], parallel_run_id: str) -> Optional[dict]:
    return store[_PARALLEL_RUN_COLLECTION].get(parallel_run_id)

def update_parallel_run(store: dict[str, Any], parallel_run_id: str, data: ParallelRunUpdate) -> Optional[dict]:
    record = store[_PARALLEL_RUN_COLLECTION].get(parallel_run_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Defect functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECT_COLLECTION])
    return f"DEF-{count + 1:03d}"

def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    # Validate service_id exists
    if data.service_id not in store[_SERVICE_COLLECTION]:
        raise HTTPException(status_code=422, detail="Service not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    # Compute is_overdue
    if record.get("due_date") and record.get("status") != "closed":
        try:
            due_date = datetime.strptime(record["due_date"], "%Y-%m-%d").date()
            record["is_overdue"] = due_date < date.today()
        except (ValueError, TypeError):
            record["is_overdue"] = False
    
    store[_DEFECT_COLLECTION][record_id] = record
    return record

def get_defects(store: dict[str, Any], service_id: str = None, priority: str = None, 
               status: str = None, assigned_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DEFECT_COLLECTION].values())

    # Compute is_overdue for each item
    for item in items:
        if item.get("due_date") and item.get("status") != "closed":
            try:
                due_date = datetime.strptime(item["due_date"], "%Y-%m-%d").date()
                item["is_overdue"] = due_date < date.today()
            except (ValueError, TypeError):
                item["is_overdue"] = False
        else:
            item["is_overdue"] = False

    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "defects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECT_COLLECTION].get(defect_id)
    if not defect:
        return None
    
    # Compute is_overdue
    if defect.get("due_date") and defect.get("status") != "closed":
        try:
            due_date = datetime.strptime(defect["due_date"], "%Y-%m-%d").date()
            defect["is_overdue"] = due_date < date.today()
        except (ValueError, TypeError):
            defect["is_overdue"] = False
    else:
        defect["is_overdue"] = False
    
    return defect

def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECT_COLLECTION].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recompute is_overdue
    if record.get("due_date") and record.get("status") != "closed":
        try:
            due_date = datetime.strptime(record["due_date"], "%Y-%m-%d").date()
            record["is_overdue"] = due_date < date.today()
        except (ValueError, TypeError):
            record["is_overdue"] = False
    else:
        record["is_overdue"] = False
    
    return record

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[_SERVICE_COLLECTION]:
        return  # Already seeded
    
    # Create sample services
    services_data = [
        {
            "name": "User Authentication Service",
            "description": "Handles user login and authentication",
            "team": "Platform",
            "java_repo_url": "https://github.com/company/auth-service-java",
            "go_repo_url": "https://github.com/company/auth-service-go",
            "status": "in_progress",
            "test_coverage": 85.5
        },
        {
            "name": "Payment Processing Service", 
            "description": "Processes payments and transactions",
            "team": "Payments",
            "java_repo_url": "https://github.com/company/payment-service-java",
            "go_repo_url": "https://github.com/company/payment-service-go",
            "status": "parallel_run",
            "test_coverage": 92.3,
            "performance_improvement": 15.7
        },
        {
            "name": "Order Management Service",
            "description": "Manages customer orders and inventory",
            "team": "Commerce",
            "java_repo_url": "https://github.com/company/order-service-java", 
            "go_repo_url": "https://github.com/company/order-service-go",
            "status": "planning",
            "test_coverage": 78.1
        },
        {
            "name": "Notification Service",
            "description": "Sends emails and push notifications",
            "team": "Platform",
            "java_repo_url": "https://github.com/company/notification-service-java",
            "go_repo_url": "https://github.com/company/notification-service-go", 
            "status": "validated",
            "test_coverage": 88.9,
            "performance_improvement": 22.4
        }
    ]
    
    service_ids = []
    for service_data in services_data:
        service = create_service(store, ServiceCreate(**service_data))
        service_ids.append(service["id"])
    
    # Create sample parallel runs
    parallel_runs_data = [
        {
            "service_id": service_ids[0],
            "environment": "staging",
            "data_volume": 10000,
            "duration_hours": 24,
            "configuration": {"cpu_limit": "2", "memory_limit": "4Gi"}
        },
        {
            "service_id": service_ids[1], 
            "environment": "production",
            "data_volume": 50000,
            "duration_hours": 72,
            "configuration": {"cpu_limit": "4", "memory_limit": "8Gi"}
        },
        {
            "service_id": service_ids[1],
            "environment": "load_test", 
            "data_volume": 100000,
            "duration_hours": 48,
            "configuration": {"cpu_limit": "8", "memory_limit": "16Gi"}
        }
    ]
    
    for run_data in parallel_runs_data:
        create_parallel_run(store, ParallelRunCreate(**run_data))
    
    # Create sample defects
    today = date.today()
    defects_data = [
        {
            "service_id": service_ids[0],
            "title": "Authentication timeout in high load scenarios",
            "description": "Users experience timeout errors during peak traffic hours",
            "priority": "P1",
            "category": "performance",
            "assigned_to": "john.doe@company.com",
            "due_date": (today + timedelta(days=3)).isoformat(),
            "root_cause": "Connection pool exhaustion"
        },
        {
            "service_id": service_ids[1],
            "title": "Transaction amounts differ between Java and Go services",
            "description": "Small discrepancies found in decimal precision handling",
            "priority": "P0", 
            "category": "data_consistency",
            "assigned_to": "jane.smith@company.com",
            "due_date": (today - timedelta(days=1)).isoformat(),  # overdue
            "root_cause": "Different decimal libraries"
        },
        {
            "service_id": service_ids[0],
            "title": "Security headers missing in Go implementation",
            "description": "CSRF and XSS protection headers not set",
            "priority": "P2",
            "category": "security", 
            "assigned_to": "mike.wilson@company.com",
            "due_date": (today + timedelta(days=7)).isoformat()
        },
        {
            "service_id": service_ids[3],
            "title": "Email templates not rendering correctly",
            "description": "HTML templates broken in Go service notification emails",
            "priority": "P3",
            "category": "functionality",
            "assigned_to": "sarah.jones@company.com",
            "due_date": (today + timedelta(days=14)).isoformat()
        }
    ]
    
    for defect_data in defects_data:
        create_defect(store, DefectCreate(**defect_data))