import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Dict, List
from src.schemas import ComponentRequest, TestRequest
from src.database import get_store

_COMPONENTS_COLLECTION = "components"
_TESTS_COLLECTION = "tests"
_EXECUTIONS_COLLECTION = "executions"

# Component CRUD operations
def create_component(store: dict[str, Any], data: ComponentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS_COLLECTION][record_id] = record
    return record

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS_COLLECTION].get(component_id)

def get_components(store: dict[str, Any], wave: Optional[int] = None, 
                  status: Optional[str] = None, type: Optional[str] = None,
                  priority: Optional[str] = None, page: int = 1, 
                  page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())
    
    # Apply filters
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    if status:
        items = [i for i in items if i.get("status") == status]
    if type:
        items = [i for i in items if i.get("type") == type]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_component(store: dict[str, Any], component_id: str, data: ComponentRequest) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS_COLLECTION]:
        return False
    
    # Delete related tests and their executions
    tests_to_delete = [t for t in store[_TESTS_COLLECTION].values() 
                      if t.get("component_id") == component_id]
    for test in tests_to_delete:
        delete_test(store, test["id"])
    
    del store[_COMPONENTS_COLLECTION][component_id]
    return True

# Test CRUD operations
def create_test(store: dict[str, Any], data: TestRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "actual_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TESTS_COLLECTION][record_id] = record
    return record

def get_test(store: dict[str, Any], test_id: str) -> Optional[dict]:
    return store[_TESTS_COLLECTION].get(test_id)

def get_tests(store: dict[str, Any], component_id: Optional[str] = None,
             type: Optional[str] = None, status: Optional[str] = None,
             page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TESTS_COLLECTION].values())
    
    # Apply filters
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    if type:
        items = [i for i in items if i.get("type") == type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_test(store: dict[str, Any], test_id: str, data: TestRequest) -> Optional[dict]:
    record = store[_TESTS_COLLECTION].get(test_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_test(store: dict[str, Any], test_id: str) -> bool:
    if test_id not in store[_TESTS_COLLECTION]:
        return False
    
    # Delete related executions
    executions_to_delete = [e for e in store[_EXECUTIONS_COLLECTION].values() 
                           if e.get("test_id") == test_id]
    for execution in executions_to_delete:
        del store[_EXECUTIONS_COLLECTION][execution["id"]]
    
    del store[_TESTS_COLLECTION][test_id]
    return True

def run_test(store: dict[str, Any], test_id: str) -> Optional[dict]:
    test = store[_TESTS_COLLECTION].get(test_id)
    if not test:
        return None
    
    # Update test status to running
    test["status"] = "running"
    test["updated_at"] = datetime.utcnow()
    
    # Create new execution record
    execution_id = str(uuid.uuid4())
    now = datetime.utcnow()
    execution = {
        "id": execution_id,
        "test_id": test_id,
        "status": "queued",
        "started_at": now,
        "completed_at": None,
        "duration_ms": None,
        "coverage_percentage": None,
        "assertions_passed": None,
        "assertions_failed": None,
        "error_message": None,
        "log_output": None,
        "created_at": now,
        "updated_at": now
    }
    store[_EXECUTIONS_COLLECTION][execution_id] = execution
    
    return test

# Execution CRUD operations
def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store[_EXECUTIONS_COLLECTION].get(execution_id)

def get_executions(store: dict[str, Any], test_id: Optional[str] = None,
                  component_id: Optional[str] = None, status: Optional[str] = None,
                  date_from: Optional[date] = None, date_to: Optional[date] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EXECUTIONS_COLLECTION].values())
    
    # Apply filters
    if test_id:
        items = [i for i in items if i.get("test_id") == test_id]
    
    if component_id:
        # Filter by component_id through test relationship
        component_tests = [t["id"] for t in store[_TESTS_COLLECTION].values() 
                          if t.get("component_id") == component_id]
        items = [i for i in items if i.get("test_id") in component_tests]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from or date_to:
        filtered_items = []
        for item in items:
            started_at = item.get("started_at")
            if started_at and isinstance(started_at, datetime):
                item_date = started_at.date()
                if date_from and item_date < date_from:
                    continue
                if date_to and item_date > date_to:
                    continue
                filtered_items.append(item)
        items = filtered_items
    
    # Sort by started_at desc
    items.sort(key=lambda i: i.get("started_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_COMPONENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample components
    components_data = [
        {
            "name": "User Authentication API",
            "description": "Migrate PHP user authentication to Jakarta EE Security",
            "type": "security",
            "wave": 1,
            "status": "in_progress",
            "priority": "critical",
            "php_file_path": "/src/auth/UserAuth.php",
            "jakarta_class_name": "com.migration.auth.UserAuthService",
            "estimated_hours": 16.0,
            "actual_hours": 12.5,
            "assignee": "john.doe@company.com",
            "notes": "Need to implement JWT token validation"
        },
        {
            "name": "Product Catalog Entity",
            "description": "Convert Product entity from PHP to JPA",
            "type": "entity",
            "wave": 2,
            "status": "pending",
            "priority": "high",
            "php_file_path": "/src/models/Product.php",
            "jakarta_class_name": "com.migration.entity.Product",
            "estimated_hours": 8.0,
            "actual_hours": None,
            "assignee": "jane.smith@company.com",
            "notes": "Waiting for database schema migration"
        },
        {
            "name": "Order Processing Service",
            "description": "Migrate order processing business logic",
            "type": "service",
            "wave": 3,
            "status": "completed",
            "priority": "high",
            "php_file_path": "/src/services/OrderService.php",
            "jakarta_class_name": "com.migration.service.OrderService",
            "estimated_hours": 24.0,
            "actual_hours": 26.5,
            "assignee": "mike.johnson@company.com",
            "notes": "Successfully migrated with all tests passing"
        },
        {
            "name": "Cache Management",
            "description": "Replace Redis integration with Jakarta EE caching",
            "type": "cache",
            "wave": 4,
            "status": "blocked",
            "priority": "medium",
            "php_file_path": "/src/cache/RedisManager.php",
            "jakarta_class_name": "com.migration.cache.CacheManager",
            "estimated_hours": 12.0,
            "actual_hours": None,
            "assignee": None,
            "notes": "Blocked on infrastructure setup"
        }
    ]
    
    created_components = []
    for comp_data in components_data:
        from src.schemas import ComponentRequest
        component = create_component(store, ComponentRequest(**comp_data))
        created_components.append(component)
    
    # Create sample tests
    tests_data = [
        {
            "component_id": created_components[0]["id"],
            "name": "Authentication Unit Tests",
            "description": "Test user login and token generation",
            "type": "unit",
            "test_class": "UserAuthServiceTest",
            "test_method": "testUserLogin",
            "expected_coverage": 95.0,
            "timeout_seconds": 300
        },
        {
            "component_id": created_components[0]["id"],
            "name": "Security Integration Tests",
            "description": "End-to-end authentication flow tests",
            "type": "integration",
            "test_class": "AuthIntegrationTest",
            "test_method": "testFullAuthFlow",
            "expected_coverage": 85.0,
            "timeout_seconds": 600
        },
        {
            "component_id": created_components[1]["id"],
            "name": "Product Entity Validation Tests",
            "description": "Test JPA entity constraints and relationships",
            "type": "unit",
            "test_class": "ProductEntityTest",
            "test_method": "testEntityValidation",
            "expected_coverage": 90.0,
            "timeout_seconds": 180
        },
        {
            "component_id": created_components[2]["id"],
            "name": "Order Service API Tests",
            "description": "Test order processing REST endpoints",
            "type": "api",
            "test_class": "OrderServiceApiTest",
            "test_method": "testOrderCreation",
            "expected_coverage": 92.0,
            "timeout_seconds": 450
        }
    ]
    
    created_tests = []
    for test_data in tests_data:
        from src.schemas import TestRequest
        test = create_test(store, TestRequest(**test_data))
        created_tests.append(test)
    
    # Create sample executions
    base_time = datetime.utcnow() - timedelta(days=7)
    
    executions_data = [
        {
            "test_id": created_tests[0]["id"],
            "status": "passed",
            "started_at": base_time + timedelta(hours=1),
            "completed_at": base_time + timedelta(hours=1, minutes=5),
            "duration_ms": 300000,
            "coverage_percentage": 94.2,
            "assertions_passed": 45,
            "assertions_failed": 0,
            "error_message": None,
            "log_output": "All tests passed successfully"
        },
        {
            "test_id": created_tests[1]["id"],
            "status": "failed",
            "started_at": base_time + timedelta(hours=2),
            "completed_at": base_time + timedelta(hours=2, minutes=8),
            "duration_ms": 480000,
            "coverage_percentage": 78.5,
            "assertions_passed": 32,
            "assertions_failed": 3,
            "error_message": "Token validation failed in edge case",
            "log_output": "Test failed on JWT expiration handling"
        },
        {
            "test_id": created_tests[2]["id"],
            "status": "running",
            "started_at": datetime.utcnow() - timedelta(minutes=10),
            "completed_at": None,
            "duration_ms": None,
            "coverage_percentage": None,
            "assertions_passed": None,
            "assertions_failed": None,
            "error_message": None,
            "log_output": None
        }
    ]
    
    for exec_data in executions_data:
        execution_id = str(uuid.uuid4())
        now = datetime.utcnow()
        execution = {
            "id": execution_id,
            **exec_data,
            "created_at": now,
            "updated_at": now
        }
        store[_EXECUTIONS_COLLECTION][execution_id] = execution