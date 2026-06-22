import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ServiceCreate, ServiceUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
    ApiContractCreate, ApiContractUpdate,
)

_SERVICES = "services"
_MIGRATION_TASKS = "migration_tasks"
_API_CONTRACTS = "api_contracts"


# Task number counter
_task_counter = {"count": 0}


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_MIGRATION_TASKS]) + 1
    return f"TASK-{count:03d}"


def _get_service_name(store: dict[str, Any], service_id: str) -> Optional[str]:
    service = store[_SERVICES].get(service_id)
    return service["name"] if service else None


# Service Functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> Optional[dict]:
    # Check for unique name
    for service in store[_SERVICES].values():
        if service["name"].lower() == data.name.lower():
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES][record_id] = record
    return record


def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    return store[_SERVICES].get(service_id)


def get_services(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    source_framework: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_SERVICES].values())

    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by source_framework
    if source_framework:
        items = [i for i in items if i.get("source_framework") == source_framework]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[Any]:
    record = store[_SERVICES].get(service_id)
    if not record:
        return None

    # Check if name change is attempted when service has tasks
    if data.name is not None and data.name != record["name"]:
        has_tasks = any(
            task["service_id"] == service_id
            for task in store[_MIGRATION_TASKS].values()
        )
        if has_tasks:
            return "name_conflict"

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICES]:
        return False

    # Cascade delete migration tasks
    tasks_to_delete = [
        task_id for task_id, task in store[_MIGRATION_TASKS].items()
        if task["service_id"] == service_id
    ]
    for task_id in tasks_to_delete:
        del store[_MIGRATION_TASKS][task_id]

    # Cascade delete API contracts
    contracts_to_delete = [
        contract_id for contract_id, contract in store[_API_CONTRACTS].items()
        if contract["service_id"] == service_id
    ]
    for contract_id in contracts_to_delete:
        del store[_API_CONTRACTS][contract_id]

    del store[_SERVICES][service_id]
    return True


# Migration Task Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> Optional[dict]:
    # Validate service exists
    if data.service_id not in store[_SERVICES]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)

    record = {
        "id": record_id,
        "task_number": task_number,
        "service_id": data.service_id,
        "service_name": _get_service_name(store, data.service_id),
        "name": data.name,
        "description": data.description,
        "task_type": data.task_type,
        "status": "queued",
        "configuration": data.configuration or {},
        "priority": data.priority or 3,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record
    return record


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_MIGRATION_TASKS].get(task_id)
    if task:
        task["service_name"] = _get_service_name(store, task["service_id"])
    return task


def get_migration_tasks(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MIGRATION_TASKS].values())

    # Add service_name to each task
    for item in items:
        item["service_name"] = _get_service_name(store, item["service_id"])

    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by task_type
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[Any]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None

    # Cannot update if running
    if record["status"] == "running":
        return "running"

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    record["service_name"] = _get_service_name(store, record["service_id"])
    return record


def delete_migration_task(store: dict[str, Any], task_id: str) -> Optional[Any]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None

    # Only allow deletion if queued or cancelled
    if record["status"] in ["running", "completed", "failed"]:
        return "not_allowed"

    del store[_MIGRATION_TASKS][task_id]
    return True


def execute_migration_task(store: dict[str, Any], task_id: str) -> Optional[Any]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None

    # Only execute if queued
    if record["status"] != "queued":
        return "not_queued"

    now = datetime.utcnow()
    record["status"] = "running"
    record["started_at"] = now
    record["updated_at"] = now
    record["service_name"] = _get_service_name(store, record["service_id"])
    return record


def cancel_migration_task(store: dict[str, Any], task_id: str) -> Optional[Any]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None

    # Only cancel if queued or running
    if record["status"] not in ["queued", "running"]:
        return "not_allowed"

    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    record["service_name"] = _get_service_name(store, record["service_id"])
    return record


# API Contract Functions
def create_api_contract(store: dict[str, Any], data: ApiContractCreate) -> Optional[Any]:
    # Validate service exists
    if data.service_id not in store[_SERVICES]:
        return None

    # Check for unique combination
    for contract in store[_API_CONTRACTS].values():
        if (contract["service_id"] == data.service_id and
            contract["endpoint_path"] == data.endpoint_path and
            contract["http_method"] == data.http_method):
            return "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "service_id": data.service_id,
        "service_name": _get_service_name(store, data.service_id),
        "endpoint_path": data.endpoint_path,
        "http_method": data.http_method,
        "java_request_schema": data.java_request_schema,
        "java_response_schema": data.java_response_schema,
        "django_request_schema": data.django_request_schema,
        "django_response_schema": data.django_response_schema,
        "parity_status": "pending",
        "last_verified_at": None,
        "verification_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_API_CONTRACTS][record_id] = record
    return record


def get_api_contract(store: dict[str, Any], contract_id: str) -> Optional[dict]:
    contract = store[_API_CONTRACTS].get(contract_id)
    if contract:
        contract["service_name"] = _get_service_name(store, contract["service_id"])
    return contract


def get_api_contracts(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    parity_status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_API_CONTRACTS].values())

    # Add service_name to each contract
    for item in items:
        item["service_name"] = _get_service_name(store, item["service_id"])

    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]

    # Filter by parity_status
    if parity_status:
        items = [i for i in items if i.get("parity_status") == parity_status]

    # Search by endpoint_path
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("endpoint_path", "")).lower()]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_api_contract(store: dict[str, Any], contract_id: str, data: ApiContractUpdate) -> Optional[dict]:
    record = store[_API_CONTRACTS].get(contract_id)
    if not record:
        return None

    schema_fields = ["java_request_schema", "java_response_schema", "django_request_schema", "django_response_schema"]
    schema_changed = False

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            if field in schema_fields and record.get(field) != value:
                schema_changed = True
            record[field] = value

    # Reset parity_status to pending if schemas changed
    if schema_changed:
        record["parity_status"] = "pending"

    record["updated_at"] = datetime.utcnow()
    record["service_name"] = _get_service_name(store, record["service_id"])
    return record


def delete_api_contract(store: dict[str, Any], contract_id: str) -> bool:
    if contract_id not in store[_API_CONTRACTS]:
        return False
    del store[_API_CONTRACTS][contract_id]
    return True


def verify_api_contract(store: dict[str, Any], contract_id: str) -> Optional[dict]:
    record = store[_API_CONTRACTS].get(contract_id)
    if not record:
        return None

    now = datetime.utcnow()
    java_response = record.get("java_response_schema")
    django_response = record.get("django_response_schema")

    # Compare schemas
    if java_response == django_response:
        record["parity_status"] = "verified"
        record["verification_notes"] = "Response schemas match"
    else:
        record["parity_status"] = "mismatch"
        record["verification_notes"] = "Response schemas do not match"

    record["last_verified_at"] = now
    record["updated_at"] = now
    record["service_name"] = _get_service_name(store, record["service_id"])
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    services = list(store[_SERVICES].values())
    tasks = list(store[_MIGRATION_TASKS].values())
    contracts = list(store[_API_CONTRACTS].values())

    # Services by status
    services_by_status = {"pending": 0, "in_progress": 0, "migrated": 0, "rolled_back": 0}
    for service in services:
        status = service.get("status", "pending")
        if status in services_by_status:
            services_by_status[status] += 1

    # Tasks by status
    tasks_by_status = {"queued": 0, "running": 0, "completed": 0, "failed": 0, "cancelled": 0}
    for task in tasks:
        status = task.get("status", "queued")
        if status in tasks_by_status:
            tasks_by_status[status] += 1

    # Contracts by parity status
    contracts_by_parity = {"verified": 0, "mismatch": 0, "pending": 0}
    for contract in contracts:
        parity = contract.get("parity_status", "pending")
        if parity in contracts_by_parity:
            contracts_by_parity[parity] += 1

    # Recent tasks (5 most recent)
    sorted_tasks = sorted(tasks, key=lambda t: t.get("created_at") or "", reverse=True)
    recent_tasks = sorted_tasks[:5]

    # Add service_name to recent tasks
    for task in recent_tasks:
        task["service_name"] = _get_service_name(store, task["service_id"])

    return {
        "total_services": len(services),
        "services_by_status": services_by_status,
        "total_tasks": len(tasks),
        "tasks_by_status": tasks_by_status,
        "total_contracts": len(contracts),
        "contracts_by_parity": contracts_by_parity,
        "recent_tasks": recent_tasks,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_SERVICES]:
        return  # Already seeded

    # Create sample services
    from src.schemas import ServiceCreate, MigrationTaskCreate, ApiContractCreate

    # Service 1: User Authentication Service
    service1_data = ServiceCreate(
        name="User Authentication Service",
        description="Handles user authentication, session management, and JWT token generation",
        source_framework="spring_boot",
        java_repository_url="https://github.com/company/auth-service-java",
        django_repository_url="https://github.com/company/auth-service-django",
        source_database="postgresql",
        target_database="postgresql",
        owner_team="Platform Team"
    )
    service1 = create_service(store, service1_data)
    if service1:
        service1["status"] = "in_progress"
        service1["progress_percent"] = 65

    # Service 2: Payment Processing Service
    service2_data = ServiceCreate(
        name="Payment Processing Service",
        description="Processes credit card payments, refunds, and transaction history",
        source_framework="spring_framework",
        java_repository_url="https://github.com/company/payment-service-java",
        source_database="mysql",
        target_database="postgresql",
        owner_team="Payments Team"
    )
    service2 = create_service(store, service2_data)
    if service2:
        service2["status"] = "pending"
        service2["progress_percent"] = 0

    # Service 3: Inventory Management Service
    service3_data = ServiceCreate(
        name="Inventory Management Service",
        description="Manages product inventory, stock levels, and warehouse operations",
        source_framework="java_ee",
        java_repository_url="https://github.com/company/inventory-service-java",
        django_repository_url="https://github.com/company/inventory-service-django",
        source_database="mongodb",
        target_database="mongodb",
        owner_team="Supply Chain Team"
    )
    service3 = create_service(store, service3_data)
    if service3:
        service3["status"] = "migrated"
        service3["progress_percent"] = 100

    # Service 4: Notification Service
    service4_data = ServiceCreate(
        name="Notification Service",
        description="Sends email, SMS, and push notifications to users",
        source_framework="spring_boot",
        java_repository_url="https://github.com/company/notification-service-java",
        source_database="cassandra",
        target_database="postgresql",
        owner_team="Communications Team"
    )
    service4 = create_service(store, service4_data)
    if service4:
        service4["status"] = "in_progress"
        service4["progress_percent"] = 30

    # Create migration tasks
    if service1:
        task1_data = MigrationTaskCreate(
            service_id=service1["id"],
            name="Migrate Login API",
            description="Migrate /api/auth/login endpoint from Spring Boot to Django",
            task_type="api_migration",
            configuration={"endpoint": "/api/auth/login", "method": "POST"},
            priority=1
        )
        task1 = create_migration_task(store, task1_data)
        if task1:
            task1["status"] = "completed"
            task1["completed_at"] = datetime.utcnow()

        task2_data = MigrationTaskCreate(
            service_id=service1["id"],
            name="Sync User Data",
            description="Synchronize user data from legacy database",
            task_type="data_sync",
            configuration={"batch_size": 1000, "table": "users"},
            priority=2
        )
        task2 = create_migration_task(store, task2_data)
        if task2:
            task2["status"] = "running"
            task2["started_at"] = datetime.utcnow()

    if service2:
        task3_data = MigrationTaskCreate(
            service_id=service2["id"],
            name="Schema Migration for Transactions",
            description="Create Django models for transaction data",
            task_type="schema_migration",
            configuration={"models": ["Transaction", "Refund", "PaymentMethod"]},
            priority=1
        )
        create_migration_task(store, task3_data)

    if service3:
        task4_data = MigrationTaskCreate(
            service_id=service3["id"],
            name="Run Contract Tests",
            description="Verify API parity between Java and Django implementations",
            task_type="contract_test",
            configuration={"test_suite": "inventory_api_tests"},
            priority=2
        )
        task4 = create_migration_task(store, task4_data)
        if task4:
            task4["status"] = "completed"
            task4["completed_at"] = datetime.utcnow()

    if service4:
        task5_data = MigrationTaskCreate(
            service_id=service4["id"],
            name="Traffic Shift - 10%",
            description="Shift 10% of traffic to Django implementation",
            task_type="traffic_shift",
            configuration={"percentage": 10, "canary": True},
            priority=3
        )
        create_migration_task(store, task5_data)

    # Create API contracts
    if service1:
        contract1_data = ApiContractCreate(
            service_id=service1["id"],
            endpoint_path="/api/auth/login",
            http_method="POST",
            java_request_schema={"username": "string", "password": "string"},
            java_response_schema={"token": "string", "expires_at": "datetime"},
            django_request_schema={"username": "string", "password": "string"},
            django_response_schema={"token": "string", "expires_at": "datetime"}
        )
        contract1 = create_api_contract(store, contract1_data)
        if contract1:
            contract1["parity_status"] = "verified"
            contract1["last_verified_at"] = datetime.utcnow()
            contract1["verification_notes"] = "Response schemas match"

        contract2_data = ApiContractCreate(
            service_id=service1["id"],
            endpoint_path="/api/auth/logout",
            http_method="POST",
            java_request_schema={},
            java_response_schema={"success": "boolean"},
            django_request_schema={},
            django_response_schema={"success": "boolean", "message": "string"}
        )
        contract2 = create_api_contract(store, contract2_data)
        if contract2:
            contract2["parity_status"] = "mismatch"
            contract2["last_verified_at"] = datetime.utcnow()
            contract2["verification_notes"] = "Django response has additional 'message' field"

    if service3:
        contract3_data = ApiContractCreate(
            service_id=service3["id"],
            endpoint_path="/api/inventory/products",
            http_method="GET",
            java_request_schema={},
            java_response_schema={"items": "array", "total": "integer"},
            django_request_schema={},
            django_response_schema={"items": "array", "total": "integer"}
        )
        contract3 = create_api_contract(store, contract3_data)
        if contract3:
            contract3["parity_status"] = "verified"
            contract3["last_verified_at"] = datetime.utcnow()

    if service4:
        contract4_data = ApiContractCreate(
            service_id=service4["id"],
            endpoint_path="/api/notifications/send",
            http_method="POST",
            java_request_schema={"recipient": "string", "message": "string", "type": "string"},
            java_response_schema={"notification_id": "string", "status": "string"}
        )
        create_api_contract(store, contract4_data)