import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import ServiceCreate, ServiceUpdate, EndpointCreate, EndpointUpdate, TestResultCreate, TestResultUpdate
from src.database import get_store

_SERVICES_COLLECTION = "services"
_ENDPOINTS_COLLECTION = "endpoints"
_TEST_RESULTS_COLLECTION = "test_results"

# Service functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "migrated_endpoints": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES_COLLECTION][record_id] = record
    return record

def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    return store[_SERVICES_COLLECTION].get(service_id)

def get_services(store: dict[str, Any], status: str = None, type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SERVICES_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if type:
        items = [i for i in items if i.get("type") == type]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Calculate next/previous URLs
    next_url = None
    prev_url = None
    if start + page_size < total:
        next_page = page + 1
        next_url = f"/api/v1/services?page={next_page}&page_size={page_size}"
        if status:
            next_url += f"&status={status}"
        if type:
            next_url += f"&type={type}"
    
    if page > 1:
        prev_page = page - 1
        prev_url = f"/api/v1/services?page={prev_page}&page_size={page_size}"
        if status:
            prev_url += f"&status={status}"
        if type:
            prev_url += f"&type={type}"
    
    return {
        "results": paginated,
        "count": total,
        "next": next_url,
        "previous": prev_url
    }

def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[dict]:
    record = store[_SERVICES_COLLECTION].get(service_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate migrated_endpoints constraint
    if "migrated_endpoints" in update_data:
        java_endpoints = record.get("java_endpoints", 0)
        if update_data["migrated_endpoints"] > java_endpoints:
            raise HTTPException(status_code=422, detail="migrated_endpoints cannot exceed java_endpoints")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Auto-update status based on migration progress
    migrated = record.get("migrated_endpoints", 0)
    java_total = record.get("java_endpoints", 0)
    
    if migrated == java_total and java_total > 0:
        # Check if all endpoints are tested
        endpoints = [e for e in store[_ENDPOINTS_COLLECTION].values() if e.get("service_id") == service_id]
        if all(e.get("migration_status") == "tested" for e in endpoints):
            record["status"] = "completed"
    elif any(e.get("migration_status") == "failed" for e in store[_ENDPOINTS_COLLECTION].values() if e.get("service_id") == service_id):
        record["status"] = "failed"
    elif migrated > 0:
        record["status"] = "migrating"
    
    return record

def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICES_COLLECTION]:
        return False
    
    # Check for endpoints with migrating status
    endpoints = [e for e in store[_ENDPOINTS_COLLECTION].values() if e.get("service_id") == service_id]
    if any(e.get("migration_status") in ["migrating", "running"] for e in endpoints):
        raise HTTPException(status_code=422, detail="Cannot delete service with endpoints in migrating or running state")
    
    # Cascade delete endpoints and test results
    endpoint_ids = [e["id"] for e in endpoints]
    for endpoint_id in endpoint_ids:
        delete_endpoint(store, endpoint_id)
    
    # Delete test results for this service
    test_result_ids = [t["id"] for t in store[_TEST_RESULTS_COLLECTION].values() if t.get("service_id") == service_id]
    for test_result_id in test_result_ids:
        delete_test_result(store, test_result_id)
    
    del store[_SERVICES_COLLECTION][service_id]
    return True

# Endpoint functions
def create_endpoint(store: dict[str, Any], data: EndpointCreate) -> dict:
    # Validate service exists
    if data.service_id not in store[_SERVICES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Service not found")
    
    # Check for duplicate endpoint (service_id, method, path)
    for endpoint in store[_ENDPOINTS_COLLECTION].values():
        if (endpoint.get("service_id") == data.service_id and 
            endpoint.get("method") == data.method and 
            endpoint.get("path") == data.path):
            raise HTTPException(status_code=422, detail="Endpoint with same service, method, and path already exists")
    
    # Validate path format
    if not data.path.startswith("/"):
        raise HTTPException(status_code=422, detail="Path must start with /")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "migration_status": "pending",
        "django_implementation": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ENDPOINTS_COLLECTION][record_id] = record
    return record

def get_endpoint(store: dict[str, Any], endpoint_id: str) -> Optional[dict]:
    return store[_ENDPOINTS_COLLECTION].get(endpoint_id)

def get_endpoints(store: dict[str, Any], service_id: str = None, method: str = None, 
                  migration_status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ENDPOINTS_COLLECTION].values())
    
    # Apply filters
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    if method:
        items = [i for i in items if i.get("method") == method]
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Calculate next/previous URLs
    next_url = None
    prev_url = None
    if start + page_size < total:
        next_page = page + 1
        next_url = f"/api/v1/endpoints?page={next_page}&page_size={page_size}"
        if service_id:
            next_url += f"&service_id={service_id}"
        if method:
            next_url += f"&method={method}"
        if migration_status:
            next_url += f"&migration_status={migration_status}"
    
    if page > 1:
        prev_page = page - 1
        prev_url = f"/api/v1/endpoints?page={prev_page}&page_size={page_size}"
        if service_id:
            prev_url += f"&service_id={service_id}"
        if method:
            prev_url += f"&method={method}"
        if migration_status:
            prev_url += f"&migration_status={migration_status}"
    
    return {
        "results": paginated,
        "count": total,
        "next": next_url,
        "previous": prev_url
    }

def update_endpoint(store: dict[str, Any], endpoint_id: str, data: EndpointUpdate) -> Optional[dict]:
    record = store[_ENDPOINTS_COLLECTION].get(endpoint_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_endpoint(store: dict[str, Any], endpoint_id: str) -> bool:
    if endpoint_id not in store[_ENDPOINTS_COLLECTION]:
        return False
    
    # Cascade delete test results for this endpoint
    test_result_ids = [t["id"] for t in store[_TEST_RESULTS_COLLECTION].values() if t.get("endpoint_id") == endpoint_id]
    for test_result_id in test_result_ids:
        delete_test_result(store, test_result_id)
    
    del store[_ENDPOINTS_COLLECTION][endpoint_id]
    return True

# Test Result functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    # Validate service exists
    if data.service_id not in store[_SERVICES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Service not found")
    
    # Validate endpoint exists if provided
    if data.endpoint_id and data.endpoint_id not in store[_ENDPOINTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "error_message": None,
        "execution_time_ms": None,
        "baseline_time_ms": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RESULTS_COLLECTION][record_id] = record
    return record

def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    return store[_TEST_RESULTS_COLLECTION].get(test_result_id)

def get_test_results(store: dict[str, Any], service_id: str = None, endpoint_id: str = None,
                     test_type: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TEST_RESULTS_COLLECTION].values())
    
    # Apply filters
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    if endpoint_id:
        items = [i for i in items if i.get("endpoint_id") == endpoint_id]
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Calculate next/previous URLs
    next_url = None
    prev_url = None
    if start + page_size < total:
        next_page = page + 1
        next_url = f"/api/v1/test-results?page={next_page}&page_size={page_size}"
        if service_id:
            next_url += f"&service_id={service_id}"
        if endpoint_id:
            next_url += f"&endpoint_id={endpoint_id}"
        if test_type:
            next_url += f"&test_type={test_type}"
        if status:
            next_url += f"&status={status}"
    
    if page > 1:
        prev_page = page - 1
        prev_url = f"/api/v1/test-results?page={prev_page}&page_size={page_size}"
        if service_id:
            prev_url += f"&service_id={service_id}"
        if endpoint_id:
            prev_url += f"&endpoint_id={endpoint_id}"
        if test_type:
            prev_url += f"&test_type={test_type}"
        if status:
            prev_url += f"&status={status}"
    
    return {
        "results": paginated,
        "count": total,
        "next": next_url,
        "previous": prev_url
    }

def update_test_result(store: dict[str, Any], test_result_id: str, data: TestResultUpdate) -> Optional[dict]:
    record = store[_TEST_RESULTS_COLLECTION].get(test_result_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate performance test thresholds
    if record.get("test_type") == "performance" and "execution_time_ms" in update_data:
        baseline = record.get("baseline_time_ms") or update_data.get("baseline_time_ms")
        execution = update_data["execution_time_ms"]
        if baseline and execution and execution > baseline * 1.1:  # 10% threshold
            update_data["status"] = "failed"
            update_data["error_message"] = f"Performance degradation: {execution}ms > {baseline * 1.1}ms (10% threshold)"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[_TEST_RESULTS_COLLECTION]:
        return False
    del store[_TEST_RESULTS_COLLECTION][test_result_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_SERVICES_COLLECTION]:
        return  # Already seeded
    
    # Create sample services
    auth_service = create_service(store, ServiceCreate(
        name="Authentication Service",
        type="auth",
        java_endpoints=8,
        description="Handles user authentication and authorization",
        spring_version="2.7.0",
        django_version="4.2.0"
    ))
    
    order_service = create_service(store, ServiceCreate(
        name="Order Management Service",
        type="order",
        java_endpoints=12,
        description="Manages customer orders and order processing",
        spring_version="2.6.8"
    ))
    
    inventory_service = create_service(store, ServiceCreate(
        name="Inventory Service",
        type="inventory",
        java_endpoints=6,
        description="Tracks product inventory and stock levels",
        spring_version="2.7.2"
    ))
    
    notification_service = create_service(store, ServiceCreate(
        name="Notification Service",
        type="notification",
        java_endpoints=4,
        description="Sends email and SMS notifications to users",
        spring_version="2.6.5",
        django_version="4.1.0"
    ))
    
    # Update one service to migrating status
    update_service(store, auth_service["id"], ServiceUpdate(
        status="migrating",
        migrated_endpoints=3
    ))
    
    # Create sample endpoints
    login_endpoint = create_endpoint(store, EndpointCreate(
        service_id=auth_service["id"],
        method="POST",
        path="/auth/login",
        java_implementation="@PostMapping(\"/login\") public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request)",
        auth_required=False
    ))
    
    create_endpoint(store, EndpointCreate(
        service_id=auth_service["id"],
        method="POST",
        path="/auth/logout",
        java_implementation="@PostMapping(\"/logout\") public ResponseEntity<Void> logout(@RequestHeader String authorization)",
        auth_required=True,
        scope_required="user:write"
    ))
    
    orders_endpoint = create_endpoint(store, EndpointCreate(
        service_id=order_service["id"],
        method="GET",
        path="/orders",
        java_implementation="@GetMapping(\"/orders\") public Page<Order> getOrders(@RequestParam Pageable pageable)",
        auth_required=True,
        scope_required="orders:read"
    ))
    
    create_endpoint(store, EndpointCreate(
        service_id=order_service["id"],
        method="POST",
        path="/orders",
        java_implementation="@PostMapping(\"/orders\") public ResponseEntity<Order> createOrder(@RequestBody CreateOrderRequest request)",
        auth_required=True,
        scope_required="orders:write"
    ))
    
    # Update endpoint to migrated status
    update_endpoint(store, login_endpoint["id"], EndpointUpdate(
        migration_status="migrated",
        django_implementation="@api_view(['POST'])\ndef login(request): return Response(authenticate_user(request.data))"
    ))
    
    # Create sample test results
    create_test_result(store, TestResultCreate(
        service_id=auth_service["id"],
        endpoint_id=login_endpoint["id"],
        test_type="authentication",
        test_name="Valid login credentials test"
    ))
    
    create_test_result(store, TestResultCreate(
        service_id=auth_service["id"],
        endpoint_id=login_endpoint["id"],
        test_type="contract",
        test_name="Login response schema validation"
    ))
    
    create_test_result(store, TestResultCreate(
        service_id=order_service["id"],
        endpoint_id=orders_endpoint["id"],
        test_type="authorization",
        test_name="Orders access with valid token"
    ))
    
    create_test_result(store, TestResultCreate(
        service_id=inventory_service["id"],
        test_type="integration",
        test_name="Inventory service health check"
    ))
    
    # Update some test results to passed/failed status
    test_results = list(store[_TEST_RESULTS_COLLECTION].values())
    if len(test_results) >= 2:
        update_test_result(store, test_results[0]["id"], TestResultUpdate(
            status="passed",
            execution_time_ms=145
        ))
        update_test_result(store, test_results[1]["id"], TestResultUpdate(
            status="failed",
            error_message="Schema validation failed: missing 'expires_at' field in response"
        ))