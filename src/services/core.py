import uuid
from datetime import datetime
from typing import Any, Optional, Union
from src.schemas import (
    TestSuiteCreate, TestSuiteUpdate,
    TestCaseCreate, TestCaseUpdate,
    ExecutionCreate,
    EnvironmentCreate, EnvironmentUpdate,
)
from src.database import get_store

_TEST_SUITES = "test_suites"
_TEST_CASES = "test_cases"
_EXECUTIONS = "executions"
_ENVIRONMENTS = "environments"


# Helper functions
def _get_test_case_count(store: dict[str, Any], test_suite_id: str) -> int:
    count = 0
    for tc in store[_TEST_CASES].values():
        if tc.get("test_suite_id") == test_suite_id:
            count += 1
    return count


def _get_test_suite_name(store: dict[str, Any], test_suite_id: str) -> str:
    suite = store[_TEST_SUITES].get(test_suite_id)
    return suite["name"] if suite else ""


def _get_environment_name(store: dict[str, Any], environment_id: str) -> str:
    env = store[_ENVIRONMENTS].get(environment_id)
    return env["name"] if env else ""


def _next_execution_number(store: dict[str, Any]) -> str:
    count = len(store[_EXECUTIONS])
    return f"EXE-{count + 1:04d}"


def _check_unique_test_suite_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    for suite_id, suite in store[_TEST_SUITES].items():
        if suite["name"].lower() == name.lower() and suite_id != exclude_id:
            return False
    return True


def _check_unique_environment_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    for env_id, env in store[_ENVIRONMENTS].items():
        if env["name"].lower() == name.lower() and env_id != exclude_id:
            return False
    return True


def _environment_has_executions(store: dict[str, Any], environment_id: str) -> bool:
    for execution in store[_EXECUTIONS].values():
        if execution.get("environment_id") == environment_id:
            return True
    return False


# Test Suite Functions
def create_test_suite(store: dict[str, Any], data: TestSuiteCreate) -> Optional[dict]:
    if not _check_unique_test_suite_name(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    tags = data.tags if data.tags is not None else []
    if len(tags) > 10:
        tags = tags[:10]
    for i, tag in enumerate(tags):
        if len(tag) > 50:
            tags[i] = tag[:50]
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "priority": data.priority,
        "status": data.status,
        "tags": tags,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_SUITES][record_id] = record
    
    return {**record, "test_case_count": 0}


def get_test_suite(store: dict[str, Any], suite_id: str) -> Optional[dict]:
    record = store[_TEST_SUITES].get(suite_id)
    if not record:
        return None
    return {**record, "test_case_count": _get_test_case_count(store, suite_id)}


def get_test_suites(
    store: dict[str, Any],
    search: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_SUITES].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = [
        {**item, "test_case_count": _get_test_case_count(store, item["id"])}
        for item in paginated
    ]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_test_suite(store: dict[str, Any], suite_id: str, data: TestSuiteUpdate) -> Optional[Union[dict, str]]:
    record = store[_TEST_SUITES].get(suite_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and not _check_unique_test_suite_name(store, update_data["name"], suite_id):
        return "duplicate"
    
    if "tags" in update_data and update_data["tags"] is not None:
        tags = update_data["tags"]
        if len(tags) > 10:
            tags = tags[:10]
        for i, tag in enumerate(tags):
            if len(tag) > 50:
                tags[i] = tag[:50]
        update_data["tags"] = tags
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {**record, "test_case_count": _get_test_case_count(store, suite_id)}


def delete_test_suite(store: dict[str, Any], suite_id: str) -> bool:
    if suite_id not in store[_TEST_SUITES]:
        return False
    
    # CASCADE delete all test cases
    test_case_ids_to_delete = [
        tc_id for tc_id, tc in store[_TEST_CASES].items()
        if tc.get("test_suite_id") == suite_id
    ]
    for tc_id in test_case_ids_to_delete:
        del store[_TEST_CASES][tc_id]
    
    del store[_TEST_SUITES][suite_id]
    return True


# Test Case Functions
def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> Optional[dict]:
    if data.test_suite_id not in store[_TEST_SUITES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    assertions = data.assertions if data.assertions is not None else []
    if len(assertions) > 20:
        assertions = assertions[:20]
    for i, assertion in enumerate(assertions):
        if len(assertion) > 500:
            assertions[i] = assertion[:500]
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "test_suite_id": data.test_suite_id,
        "test_type": data.test_type,
        "priority": data.priority,
        "endpoint_url": data.endpoint_url,
        "http_method": data.http_method,
        "expected_status_code": data.expected_status_code,
        "request_headers": data.request_headers,
        "request_body": data.request_body,
        "assertions": assertions,
        "timeout_seconds": data.timeout_seconds,
        "retry_count": data.retry_count,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_CASES][record_id] = record
    
    return {**record, "test_suite_name": _get_test_suite_name(store, data.test_suite_id)}


def get_test_case(store: dict[str, Any], case_id: str) -> Optional[dict]:
    record = store[_TEST_CASES].get(case_id)
    if not record:
        return None
    return {**record, "test_suite_name": _get_test_suite_name(store, record["test_suite_id"])}


def get_test_cases(
    store: dict[str, Any],
    search: Optional[str] = None,
    test_suite_id: Optional[str] = None,
    priority: Optional[str] = None,
    test_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_CASES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if test_suite_id:
        items = [i for i in items if i.get("test_suite_id") == test_suite_id]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = [
        {**item, "test_suite_name": _get_test_suite_name(store, item["test_suite_id"])}
        for item in paginated
    ]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_test_case(store: dict[str, Any], case_id: str, data: TestCaseUpdate) -> Optional[dict]:
    record = store[_TEST_CASES].get(case_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assertions" in update_data and update_data["assertions"] is not None:
        assertions = update_data["assertions"]
        if len(assertions) > 20:
            assertions = assertions[:20]
        for i, assertion in enumerate(assertions):
            if len(assertion) > 500:
                assertions[i] = assertion[:500]
        update_data["assertions"] = assertions
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {**record, "test_suite_name": _get_test_suite_name(store, record["test_suite_id"])}


def delete_test_case(store: dict[str, Any], case_id: str) -> bool:
    if case_id not in store[_TEST_CASES]:
        return False
    del store[_TEST_CASES][case_id]
    return True


# Execution Functions
def create_execution(store: dict[str, Any], data: ExecutionCreate) -> Union[dict, str]:
    if data.test_suite_id not in store[_TEST_SUITES]:
        return "test_suite_not_found"
    
    if data.environment_id not in store[_ENVIRONMENTS]:
        return "environment_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    total_tests = _get_test_case_count(store, data.test_suite_id)
    
    record = {
        "id": record_id,
        "execution_number": _next_execution_number(store),
        "test_suite_id": data.test_suite_id,
        "environment_id": data.environment_id,
        "status": "pending",
        "parallel_threads": data.parallel_threads,
        "fail_fast": data.fail_fast,
        "total_tests": total_tests,
        "passed_tests": 0,
        "failed_tests": 0,
        "skipped_tests": 0,
        "duration_seconds": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
    }
    store[_EXECUTIONS][record_id] = record
    
    return {
        **record,
        "test_suite_name": _get_test_suite_name(store, data.test_suite_id),
        "environment_name": _get_environment_name(store, data.environment_id),
    }


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    record = store[_EXECUTIONS].get(execution_id)
    if not record:
        return None
    return {
        **record,
        "test_suite_name": _get_test_suite_name(store, record["test_suite_id"]),
        "environment_name": _get_environment_name(store, record["environment_id"]),
    }


def get_executions(
    store: dict[str, Any],
    test_suite_id: Optional[str] = None,
    environment: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_EXECUTIONS].values())
    
    if test_suite_id:
        items = [i for i in items if i.get("test_suite_id") == test_suite_id]
    
    if environment:
        env_ids = [
            env_id for env_id, env in store[_ENVIRONMENTS].items()
            if env.get("environment_type") == environment
        ]
        items = [i for i in items if i.get("environment_id") in env_ids]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = [
        {
            **item,
            "test_suite_name": _get_test_suite_name(store, item["test_suite_id"]),
            "environment_name": _get_environment_name(store, item["environment_id"]),
        }
        for item in paginated
    ]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def abort_execution(store: dict[str, Any], execution_id: str) -> Optional[Union[dict, str]]:
    record = store[_EXECUTIONS].get(execution_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "running"]:
        return "invalid_status"
    
    record["status"] = "aborted"
    record["completed_at"] = datetime.utcnow()
    
    return {
        **record,
        "test_suite_name": _get_test_suite_name(store, record["test_suite_id"]),
        "environment_name": _get_environment_name(store, record["environment_id"]),
    }


# Environment Functions
def create_environment(store: dict[str, Any], data: EnvironmentCreate) -> Optional[dict]:
    if not _check_unique_environment_name(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "environment_type": data.environment_type,
        "base_url": data.base_url,
        "auth_type": data.auth_type,
        "auth_config": data.auth_config,
        "default_headers": data.default_headers,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[_ENVIRONMENTS][record_id] = record
    return record


def get_environment(store: dict[str, Any], env_id: str) -> Optional[dict]:
    return store[_ENVIRONMENTS].get(env_id)


def get_environments(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ENVIRONMENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_environment(store: dict[str, Any], env_id: str, data: EnvironmentUpdate) -> Optional[Union[dict, str]]:
    record = store[_ENVIRONMENTS].get(env_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and not _check_unique_environment_name(store, update_data["name"], env_id):
        return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_environment(store: dict[str, Any], env_id: str) -> Optional[Union[bool, str]]:
    if env_id not in store[_ENVIRONMENTS]:
        return None
    
    if _environment_has_executions(store, env_id):
        return "has_executions"
    
    del store[_ENVIRONMENTS][env_id]
    return True


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_TEST_SUITES]:
        return
    
    # Create environments first
    env1 = create_environment(store, EnvironmentCreate(
        name="Development Environment",
        environment_type="dev",
        base_url="https://api-dev.example.com",
        auth_type="none",
        is_active=True,
    ))
    
    env2 = create_environment(store, EnvironmentCreate(
        name="QA Environment",
        environment_type="qa",
        base_url="https://api-qa.example.com",
        auth_type="oauth2_client_credentials",
        auth_config={"client_id": "qa-client", "client_secret": "secret"},
        is_active=True,
    ))
    
    env3 = create_environment(store, EnvironmentCreate(
        name="Staging Environment",
        environment_type="staging",
        base_url="https://api-staging.example.com",
        auth_type="oauth2_client_credentials",
        auth_config={"client_id": "staging-client", "client_secret": "secret"},
        default_headers={"X-Environment": "staging"},
        is_active=True,
    ))
    
    env4 = create_environment(store, EnvironmentCreate(
        name="Production Environment",
        environment_type="production",
        base_url="https://api.example.com",
        auth_type="oidc_authorization_code",
        auth_config={"issuer": "https://auth.example.com", "client_id": "prod-client"},
        is_active=False,
    ))
    
    # Create test suites
    suite1 = create_test_suite(store, TestSuiteCreate(
        name="User Authentication Tests",
        description="Tests for user login, registration, and token management",
        priority="P0",
        status="active",
        tags=["authentication", "security", "critical"],
    ))
    
    suite2 = create_test_suite(store, TestSuiteCreate(
        name="Product API Tests",
        description="CRUD operations for product management endpoints",
        priority="P1",
        status="active",
        tags=["products", "api", "crud"],
    ))
    
    suite3 = create_test_suite(store, TestSuiteCreate(
        name="Order Processing Tests",
        description="End-to-end tests for order creation and fulfillment",
        priority="P0",
        status="active",
        tags=["orders", "e2e", "payments"],
    ))
    
    suite4 = create_test_suite(store, TestSuiteCreate(
        name="Legacy API Compatibility",
        description="Regression tests for deprecated API versions",
        priority="P2",
        status="inactive",
        tags=["legacy", "regression"],
    ))
    
    # Create test cases for suite1
    create_test_case(store, TestCaseCreate(
        name="Valid user login",
        description="Test successful login with valid credentials",
        test_suite_id=suite1["id"],
        test_type="authentication",
        priority="P0",
        endpoint_url="/auth/login",
        http_method="POST",
        expected_status_code=200,
        request_headers={"Content-Type": "application/json"},
        request_body='{"email": "test@example.com", "password": "SecurePass123"}',
        assertions=["response.status_code == 200", "response.json().get('token') is not None"],
        timeout_seconds=30,
        retry_count=1,
    ))
    
    create_test_case(store, TestCaseCreate(
        name="Invalid credentials rejection",
        description="Test login failure with wrong password",
        test_suite_id=suite1["id"],
        test_type="authentication",
        priority="P0",
        endpoint_url="/auth/login",
        http_method="POST",
        expected_status_code=401,
        request_body='{"email": "test@example.com", "password": "wrongpass"}',
        assertions=["response.status_code == 401"],
        timeout_seconds=15,
    ))
    
    create_test_case(store, TestCaseCreate(
        name="Token refresh",
        description="Test access token refresh using refresh token",
        test_suite_id=suite1["id"],
        test_type="authentication",
        priority="P1",
        endpoint_url="/auth/refresh",
        http_method="POST",
        expected_status_code=200,
        timeout_seconds=30,
    ))
    
    # Create test cases for suite2
    create_test_case(store, TestCaseCreate(
        name="List all products",
        description="Retrieve paginated list of products",
        test_suite_id=suite2["id"],
        test_type="functional",
        priority="P1",
        endpoint_url="/products",
        http_method="GET",
        expected_status_code=200,
        assertions=["response.json().get('items') is not None", "len(response.json()['items']) <= 20"],
        timeout_seconds=60,
    ))
    
    create_test_case(store, TestCaseCreate(
        name="Create new product",
        description="Create a product with valid data",
        test_suite_id=suite2["id"],
        test_type="functional",
        priority="P1",
        endpoint_url="/products",
        http_method="POST",
        expected_status_code=201,
        request_body='{"name": "Test Product", "price": 29.99, "category": "electronics"}',
        timeout_seconds=30,
    ))
    
    create_test_case(store, TestCaseCreate(
        name="Product schema validation",
        description="Verify product response matches expected schema",
        test_suite_id=suite2["id"],
        test_type="schema_validation",
        priority="P2",
        endpoint_url="/products/123",
        http_method="GET",
        expected_status_code=200,
        timeout_seconds=15,
    ))
    
    # Create test cases for suite3
    create_test_case(store, TestCaseCreate(
        name="API health check",
        description="Verify API is responding",
        test_suite_id=suite3["id"],
        test_type="health_check",
        priority="P0",
        endpoint_url="/health",
        http_method="GET",
        expected_status_code=200,
        assertions=["response.json().get('status') == 'healthy'"],
        timeout_seconds=10,
        retry_count=3,
    ))
    
    create_test_case(store, TestCaseCreate(
        name="Create order smoke test",
        description="Quick validation that order creation endpoint works",
        test_suite_id=suite3["id"],
        test_type="smoke",
        priority="P0",
        endpoint_url="/orders",
        http_method="POST",
        expected_status_code=201,
        timeout_seconds=45,
    ))
    
    # Create executions
    if env1 and suite1:
        create_execution(store, ExecutionCreate(
            test_suite_id=suite1["id"],
            environment_id=env1["id"],
            parallel_threads=2,
            fail_fast=False,
        ))
    
    if env2 and suite2:
        create_execution(store, ExecutionCreate(
            test_suite_id=suite2["id"],
            environment_id=env2["id"],
            parallel_threads=4,
            fail_fast=True,
        ))
    
    if env3 and suite3:
        create_execution(store, ExecutionCreate(
            test_suite_id=suite3["id"],
            environment_id=env3["id"],
            parallel_threads=1,
            fail_fast=False,
        ))