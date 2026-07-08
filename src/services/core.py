import uuid
import time
from datetime import datetime
from typing import Any, Optional, List
from src.schemas import (
    ServiceCreate, ServiceUpdate,
    ValidationTestCreate, ValidationTestUpdate,
    ChecklistItemCreate, ChecklistItemUpdate
)
from src.database import get_store

# Service functions
_SERVICES_COLLECTION = "services"
_VALIDATION_TESTS_COLLECTION = "validation_tests"
_CHECKLIST_ITEMS_COLLECTION = "checklist_items"

def create_service(store: dict[str, Any], data: ServiceCreate) -> dict:
    # Check for unique name
    existing_services = store[_SERVICES_COLLECTION].values()
    if any(s.get("name") == data.name for s in existing_services):
        raise ValueError("Service name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "status": "pending",
        "progress_percentage": 0,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES_COLLECTION][record_id] = record
    return record

def get_services(store: dict[str, Any], status: str = None, complexity: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SERVICES_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or 
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Calculate progress percentage for each service
    for item in items:
        item["progress_percentage"] = _calculate_progress_percentage(store, item["id"])
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Build pagination URLs
    base_url = "/api/v1/services"
    next_url = None
    prev_url = None
    
    if start + page_size < total:
        next_page = page + 1
        next_url = f"{base_url}?page={next_page}&page_size={page_size}"
        if status:
            next_url += f"&status={status}"
        if complexity:
            next_url += f"&complexity={complexity}"
        if search:
            next_url += f"&search={search}"
    
    if page > 1:
        prev_page = page - 1
        prev_url = f"{base_url}?page={prev_page}&page_size={page_size}"
        if status:
            prev_url += f"&status={status}"
        if complexity:
            prev_url += f"&complexity={complexity}"
        if search:
            prev_url += f"&search={search}"
    
    return {
        "results": paginated,
        "count": total,
        "next": next_url,
        "previous": prev_url
    }

def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    service = store[_SERVICES_COLLECTION].get(service_id)
    if service:
        service = service.copy()
        service["progress_percentage"] = _calculate_progress_percentage(store, service_id)
    return service

def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[dict]:
    record = store[_SERVICES_COLLECTION].get(service_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if being updated
    if "name" in update_data:
        existing_services = [s for s in store[_SERVICES_COLLECTION].values() if s["id"] != service_id]
        if any(s.get("name") == update_data["name"] for s in existing_services):
            raise ValueError("Service name must be unique")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate progress percentage
    record["progress_percentage"] = _calculate_progress_percentage(store, service_id)
    
    return record

def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICES_COLLECTION]:
        return False
    
    # Cascade delete validation tests and checklist items
    tests_to_delete = [t_id for t_id, t in store[_VALIDATION_TESTS_COLLECTION].items() 
                      if t.get("service_id") == service_id]
    for test_id in tests_to_delete:
        del store[_VALIDATION_TESTS_COLLECTION][test_id]
    
    items_to_delete = [i_id for i_id, i in store[_CHECKLIST_ITEMS_COLLECTION].items() 
                      if i.get("service_id") == service_id]
    for item_id in items_to_delete:
        del store[_CHECKLIST_ITEMS_COLLECTION][item_id]
    
    del store[_SERVICES_COLLECTION][service_id]
    return True

def _calculate_progress_percentage(store: dict[str, Any], service_id: str) -> int:
    """Calculate progress percentage based on completed checklist items."""
    checklist_items = [i for i in store[_CHECKLIST_ITEMS_COLLECTION].values() 
                      if i.get("service_id") == service_id]
    if not checklist_items:
        return 0
    
    completed = sum(1 for i in checklist_items if i.get("status") == "completed")
    return int((completed / len(checklist_items)) * 100)

# ValidationTest functions
def create_validation_test(store: dict[str, Any], data: ValidationTestCreate) -> dict:
    # Verify service exists
    if data.service_id not in store[_SERVICES_COLLECTION]:
        raise ValueError("Service not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "status": "pending",
        "test_results": None,
        "error_message": None,
        "execution_time_ms": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATION_TESTS_COLLECTION][record_id] = record
    return record

def get_validation_tests(store: dict[str, Any], service_id: str = None, test_type: str = None,
                        status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_VALIDATION_TESTS_COLLECTION].values())
    
    # Apply filters
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Build pagination URLs
    base_url = "/api/v1/validation-tests"
    next_url = None
    prev_url = None
    
    if start + page_size < total:
        next_page = page + 1
        next_url = f"{base_url}?page={next_page}&page_size={page_size}"
        if service_id:
            next_url += f"&service_id={service_id}"
        if test_type:
            next_url += f"&test_type={test_type}"
        if status:
            next_url += f"&status={status}"
    
    if page > 1:
        prev_page = page - 1
        prev_url = f"{base_url}?page={prev_page}&page_size={page_size}"
        if service_id:
            prev_url += f"&service_id={service_id}"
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

def get_validation_test(store: dict[str, Any], test_id: str) -> Optional[dict]:
    return store[_VALIDATION_TESTS_COLLECTION].get(test_id)

def update_validation_test(store: dict[str, Any], test_id: str, data: ValidationTestUpdate) -> Optional[dict]:
    record = store[_VALIDATION_TESTS_COLLECTION].get(test_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify service exists if service_id is being updated
    if "service_id" in update_data and update_data["service_id"] not in store[_SERVICES_COLLECTION]:
        raise ValueError("Service not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_validation_test(store: dict[str, Any], test_id: str) -> bool:
    if test_id not in store[_VALIDATION_TESTS_COLLECTION]:
        return False
    del store[_VALIDATION_TESTS_COLLECTION][test_id]
    return True

def execute_validation_test(store: dict[str, Any], test_id: str) -> Optional[dict]:
    record = store[_VALIDATION_TESTS_COLLECTION].get(test_id)
    if not record:
        return None
    
    # Set status to running
    record["status"] = "running"
    record["updated_at"] = datetime.utcnow()
    
    # Simulate test execution
    start_time = time.time()
    
    # Mock test execution logic based on test type
    test_type = record.get("test_type")
    if test_type == "authentication":
        test_results = {
            "auth_mechanisms_tested": ["JWT", "OAuth2"],
            "success_rate": 98.5,
            "failed_endpoints": []
        }
        record["status"] = "passed"
    elif test_type == "security":
        test_results = {
            "vulnerabilities_found": 0,
            "security_score": 95,
            "scanned_endpoints": 12
        }
        record["status"] = "passed"
    elif test_type == "performance":
        test_results = {
            "average_response_time_ms": 125,
            "throughput_rps": 850,
            "95th_percentile_ms": 200
        }
        record["status"] = "passed"
    else:
        test_results = {
            "test_cases_run": 25,
            "passed": 24,
            "failed": 1,
            "success_rate": 96.0
        }
        record["status"] = "failed" if test_results["failed"] > 0 else "passed"
    
    end_time = time.time()
    
    record["test_results"] = test_results
    record["execution_time_ms"] = int((end_time - start_time) * 1000)
    record["error_message"] = None if record["status"] == "passed" else "Some test cases failed"
    record["updated_at"] = datetime.utcnow()
    
    return record

# ChecklistItem functions
def create_checklist_item(store: dict[str, Any], data: ChecklistItemCreate) -> dict:
    # Verify service exists
    if data.service_id not in store[_SERVICES_COLLECTION]:
        raise ValueError("Service not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "status": "pending",
        "completed_at": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_CHECKLIST_ITEMS_COLLECTION][record_id] = record
    return record

def get_checklist_items(store: dict[str, Any], service_id: str = None, 
                       category: str = None, status: str = None) -> List[dict]:
    items = list(store[_CHECKLIST_ITEMS_COLLECTION].values())
    
    # Apply filters
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by category, then by priority (high, medium, low), then by created_at
    priority_order = {"high": 0, "medium": 1, "low": 2}
    items.sort(key=lambda i: (
        i.get("category", ""),
        priority_order.get(i.get("priority", "medium"), 1),
        i.get("created_at") or datetime.min
    ))
    
    return items

def update_checklist_item(store: dict[str, Any], item_id: str, data: ChecklistItemUpdate) -> Optional[dict]:
    record = store[_CHECKLIST_ITEMS_COLLECTION].get(item_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify service exists if service_id is being updated
    if "service_id" in update_data and update_data["service_id"] not in store[_SERVICES_COLLECTION]:
        raise ValueError("Service not found")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set completed_at when status changes to completed
    if update_data.get("status") == "completed" and record.get("completed_at") is None:
        record["completed_at"] = datetime.utcnow()
    elif update_data.get("status") != "completed":
        record["completed_at"] = None
    
    record["updated_at"] = datetime.utcnow()
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed services
    if store[_SERVICES_COLLECTION]:
        return  # Already seeded
    
    # Create sample services
    service1_data = ServiceCreate(
        name="User Management Service",
        description="Core user authentication and profile management service migrating from Spring Boot to Django REST",
        complexity="medium",
        java_framework="Spring Boot 2.7",
        target_framework="Django REST Framework 3.14",
        repository_url="https://github.com/company/user-service",
        dependencies=["PostgreSQL", "Redis", "JWT", "Spring Security"],
        migration_notes="Critical service with high traffic. Need to maintain backward compatibility during migration."
    )
    service1 = create_service(store, service1_data)
    
    service2_data = ServiceCreate(
        name="Payment Processing Service",
        description="Handles payment transactions and billing operations",
        complexity="high",
        java_framework="Spring Boot 2.6",
        target_framework="Django REST Framework 3.14",
        repository_url="https://github.com/company/payment-service",
        dependencies=["PostgreSQL", "RabbitMQ", "Stripe API", "PayPal SDK"],
        migration_notes="PCI compliance requirements. Extensive testing needed for payment flows."
    )
    service2 = create_service(store, service2_data)
    
    service3_data = ServiceCreate(
        name="Notification Service",
        description="Email and SMS notification delivery service",
        complexity="low",
        java_framework="Spring Boot 2.5",
        target_framework="Django REST Framework 3.14",
        repository_url="https://github.com/company/notification-service",
        dependencies=["MongoDB", "SendGrid", "Twilio"],
        migration_notes="Simple service with minimal business logic. Good candidate for early migration."
    )
    service3 = create_service(store, service3_data)
    
    # Create validation tests
    test1_data = ValidationTestCreate(
        service_id=service1["id"],
        test_type="authentication",
        name="JWT Token Validation Test",
        description="Verify JWT token generation and validation works correctly after migration",
        test_configuration={
            "endpoints": ["/auth/login", "/auth/refresh", "/auth/validate"],
            "test_users": 50,
            "concurrent_requests": 10
        }
    )
    create_validation_test(store, test1_data)
    
    test2_data = ValidationTestCreate(
        service_id=service2["id"],
        test_type="security",
        name="PCI Compliance Security Scan",
        description="Full security audit to ensure PCI compliance after Django migration",
        test_configuration={
            "scan_type": "full",
            "compliance_standards": ["PCI DSS 3.2.1"],
            "include_penetration_testing": True
        }
    )
    create_validation_test(store, test2_data)
    
    test3_data = ValidationTestCreate(
        service_id=service1["id"],
        test_type="performance",
        name="Load Testing - User Operations",
        description="Performance testing for user login, profile updates, and password changes",
        test_configuration={
            "virtual_users": 1000,
            "duration_minutes": 30,
            "ramp_up_seconds": 60
        }
    )
    create_validation_test(store, test3_data)
    
    # Create checklist items
    checklist1_data = ChecklistItemCreate(
        service_id=service1["id"],
        category="monitoring",
        title="Set up application performance monitoring",
        description="Configure APM tools like New Relic or DataDog for the migrated Django service",
        priority="high",
        assignee="DevOps Team"
    )
    create_checklist_item(store, checklist1_data)
    
    checklist2_data = ChecklistItemCreate(
        service_id=service1["id"],
        category="security",
        title="Update security headers configuration",
        description="Ensure all required security headers are properly configured in Django",
        priority="high",
        assignee="Security Team"
    )
    create_checklist_item(store, checklist2_data)
    
    checklist3_data = ChecklistItemCreate(
        service_id=service2["id"],
        category="deployment",
        title="Configure CI/CD pipeline",
        description="Set up automated deployment pipeline for Django application",
        priority="medium",
        assignee="Platform Team"
    )
    create_checklist_item(store, checklist3_data)
    
    checklist4_data = ChecklistItemCreate(
        service_id=service3["id"],
        category="documentation",
        title="Update API documentation",
        description="Generate and publish updated API docs using Django REST framework browsable API",
        priority="medium",
        assignee="Development Team"
    )
    create_checklist_item(store, checklist4_data)
    
    checklist5_data = ChecklistItemCreate(
        service_id=service2["id"],
        category="rollback",
        title="Prepare rollback strategy",
        description="Document and test rollback procedures in case of migration issues",
        priority="high",
        assignee="SRE Team"
    )
    create_checklist_item(store, checklist5_data)