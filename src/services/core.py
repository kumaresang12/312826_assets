import uuid
import re
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    TestSuiteCreate, TestSuiteUpdate,
    TestCaseCreate, TestCaseUpdate,
    TestExecutionCreate
)

_TEST_SUITES = "test_suites"
_TEST_CASES = "test_cases"
_TEST_EXECUTIONS = "test_executions"


def _next_test_case_number(store: dict[str, Any]) -> str:
    existing = store[_TEST_CASES].values()
    max_num = 0
    for tc in existing:
        num_str = tc.get("test_case_number", "TC-000")
        match = re.search(r"TC-(\d+)", num_str)
        if match:
            num = int(match.group(1))
            if num > max_num:
                max_num = num
    return f"TC-{max_num + 1:03d}"


def _next_execution_number(store: dict[str, Any]) -> str:
    existing = store[_TEST_EXECUTIONS].values()
    max_num = 0
    for ex in existing:
        num_str = ex.get("execution_number", "EX-000")
        match = re.search(r"EX-(\d+)", num_str)
        if match:
            num = int(match.group(1))
            if num > max_num:
                max_num = num
    return f"EX-{max_num + 1:03d}"


def _get_test_case_count(store: dict[str, Any], suite_id: str) -> int:
    return sum(1 for tc in store[_TEST_CASES].values() if tc.get("test_suite_id") == suite_id)


def _get_test_suite_name(store: dict[str, Any], suite_id: str) -> str:
    suite = store[_TEST_SUITES].get(suite_id)
    return suite.get("name", "") if suite else ""


def _get_test_case_title(store: dict[str, Any], case_id: str) -> str:
    tc = store[_TEST_CASES].get(case_id)
    return tc.get("title", "") if tc else ""


def _get_suite_name_for_case(store: dict[str, Any], case_id: str) -> str:
    tc = store[_TEST_CASES].get(case_id)
    if tc:
        return _get_test_suite_name(store, tc.get("test_suite_id", ""))
    return ""


# Test Suite Functions
def create_test_suite(store: dict[str, Any], data: TestSuiteCreate) -> Optional[dict]:
    for suite in store[_TEST_SUITES].values():
        if suite.get("name") == data.name:
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_SUITES][record_id] = record
    return {**record, "test_case_count": 0}


def get_test_suite(store: dict[str, Any], suite_id: str) -> Optional[dict]:
    record = store[_TEST_SUITES].get(suite_id)
    if record:
        return {**record, "test_case_count": _get_test_case_count(store, suite_id)}
    return None


def list_test_suites(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_SUITES].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [{**i, "test_case_count": _get_test_case_count(store, i["id"])} for i in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_test_suite(store: dict[str, Any], suite_id: str, data: TestSuiteUpdate) -> Optional[Any]:
    record = store[_TEST_SUITES].get(suite_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data and update_data["name"] != record.get("name"):
        for suite in store[_TEST_SUITES].values():
            if suite.get("name") == update_data["name"] and suite.get("id") != suite_id:
                return "duplicate"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return {**record, "test_case_count": _get_test_case_count(store, suite_id)}


def delete_test_suite(store: dict[str, Any], suite_id: str) -> bool:
    if suite_id not in store[_TEST_SUITES]:
        return False

    cases_to_delete = [tc_id for tc_id, tc in store[_TEST_CASES].items() if tc.get("test_suite_id") == suite_id]
    for tc_id in cases_to_delete:
        execs_to_delete = [ex_id for ex_id, ex in store[_TEST_EXECUTIONS].items() if ex.get("test_case_id") == tc_id]
        for ex_id in execs_to_delete:
            del store[_TEST_EXECUTIONS][ex_id]
        del store[_TEST_CASES][tc_id]

    del store[_TEST_SUITES][suite_id]
    return True


# Test Case Functions
def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> Optional[dict]:
    if data.test_suite_id not in store[_TEST_SUITES]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "test_case_number": _next_test_case_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_CASES][record_id] = record
    return {**record, "test_suite_name": _get_test_suite_name(store, data.test_suite_id)}


def get_test_case(store: dict[str, Any], case_id: str) -> Optional[dict]:
    record = store[_TEST_CASES].get(case_id)
    if record:
        return {**record, "test_suite_name": _get_test_suite_name(store, record.get("test_suite_id", ""))}
    return None


def list_test_cases(
    store: dict[str, Any],
    search: Optional[str] = None,
    test_suite_id: Optional[str] = None,
    priority: Optional[str] = None,
    test_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_CASES].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("description", "")).lower()]

    if test_suite_id:
        items = [i for i in items if i.get("test_suite_id") == test_suite_id]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "low"), 4), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [{**i, "test_suite_name": _get_test_suite_name(store, i.get("test_suite_id", ""))} for i in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_test_case(store: dict[str, Any], case_id: str, data: TestCaseUpdate) -> Optional[Any]:
    record = store[_TEST_CASES].get(case_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    if "test_suite_id" in update_data:
        if update_data["test_suite_id"] not in store[_TEST_SUITES]:
            return "suite_not_found"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return {**record, "test_suite_name": _get_test_suite_name(store, record.get("test_suite_id", ""))}


def delete_test_case(store: dict[str, Any], case_id: str) -> bool:
    if case_id not in store[_TEST_CASES]:
        return False

    execs_to_delete = [ex_id for ex_id, ex in store[_TEST_EXECUTIONS].items() if ex.get("test_case_id") == case_id]
    for ex_id in execs_to_delete:
        del store[_TEST_EXECUTIONS][ex_id]

    del store[_TEST_CASES][case_id]
    return True


# Test Execution Functions
def create_test_execution(store: dict[str, Any], data: TestExecutionCreate) -> Optional[dict]:
    if data.test_case_id not in store[_TEST_CASES]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "execution_number": _next_execution_number(store),
        **data.model_dump(),
        "created_at": now,
    }
    store[_TEST_EXECUTIONS][record_id] = record
    return {
        **record,
        "test_case_title": _get_test_case_title(store, data.test_case_id),
        "test_suite_name": _get_suite_name_for_case(store, data.test_case_id)
    }


def get_test_execution(store: dict[str, Any], exec_id: str) -> Optional[dict]:
    record = store[_TEST_EXECUTIONS].get(exec_id)
    if record:
        return {
            **record,
            "test_case_title": _get_test_case_title(store, record.get("test_case_id", "")),
            "test_suite_name": _get_suite_name_for_case(store, record.get("test_case_id", ""))
        }
    return None


def list_test_executions(
    store: dict[str, Any],
    test_case_id: Optional[str] = None,
    test_suite_id: Optional[str] = None,
    result_filter: Optional[str] = None,
    executed_after: Optional[str] = None,
    executed_before: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_EXECUTIONS].values())

    if test_case_id:
        items = [i for i in items if i.get("test_case_id") == test_case_id]

    if test_suite_id:
        case_ids_in_suite = {tc_id for tc_id, tc in store[_TEST_CASES].items() if tc.get("test_suite_id") == test_suite_id}
        items = [i for i in items if i.get("test_case_id") in case_ids_in_suite]

    if result_filter:
        items = [i for i in items if i.get("result") == result_filter]

    if executed_after:
        try:
            after_date = datetime.strptime(executed_after, "%Y-%m-%d").date()
            items = [i for i in items if i.get("executed_at") and i["executed_at"].date() >= after_date]
        except ValueError:
            pass

    if executed_before:
        try:
            before_date = datetime.strptime(executed_before, "%Y-%m-%d").date()
            items = [i for i in items if i.get("executed_at") and i["executed_at"].date() <= before_date]
        except ValueError:
            pass

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [
        {
            **i,
            "test_case_title": _get_test_case_title(store, i.get("test_case_id", "")),
            "test_suite_name": _get_suite_name_for_case(store, i.get("test_case_id", ""))
        }
        for i in paginated
    ]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_test_execution(store: dict[str, Any], exec_id: str) -> bool:
    if exec_id not in store[_TEST_EXECUTIONS]:
        return False
    del store[_TEST_EXECUTIONS][exec_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    total_suites = len(store[_TEST_SUITES])
    total_cases = len(store[_TEST_CASES])
    executions = list(store[_TEST_EXECUTIONS].values())
    total_executions = len(executions)

    passed_count = sum(1 for e in executions if e.get("result") == "passed")
    failed_count = sum(1 for e in executions if e.get("result") == "failed")
    blocked_count = sum(1 for e in executions if e.get("result") == "blocked")
    skipped_count = sum(1 for e in executions if e.get("result") == "skipped")

    pass_rate = (passed_count / total_executions * 100) if total_executions > 0 else 0.0

    recent = sorted(executions, key=lambda e: e.get("executed_at") or datetime.min, reverse=True)[:5]
    recent_enriched = [
        {
            **e,
            "test_case_title": _get_test_case_title(store, e.get("test_case_id", "")),
            "test_suite_name": _get_suite_name_for_case(store, e.get("test_case_id", ""))
        }
        for e in recent
    ]

    return {
        "total_test_suites": total_suites,
        "total_test_cases": total_cases,
        "total_executions": total_executions,
        "passed_count": passed_count,
        "failed_count": failed_count,
        "blocked_count": blocked_count,
        "skipped_count": skipped_count,
        "pass_rate_percentage": round(pass_rate, 2),
        "recent_executions": recent_enriched
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_TEST_SUITES]:
        return

    now = datetime.utcnow()

    # Create Test Suites
    suite1_id = str(uuid.uuid4())
    store[_TEST_SUITES][suite1_id] = {
        "id": suite1_id,
        "name": "Authentication Module Tests",
        "description": "Test suite for user authentication including login, logout, and password recovery",
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }

    suite2_id = str(uuid.uuid4())
    store[_TEST_SUITES][suite2_id] = {
        "id": suite2_id,
        "name": "Payment Processing Tests",
        "description": "End-to-end tests for payment gateway integrations",
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }

    suite3_id = str(uuid.uuid4())
    store[_TEST_SUITES][suite3_id] = {
        "id": suite3_id,
        "name": "User Profile Management",
        "description": "Tests for profile updates, preferences, and account settings",
        "status": "draft",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }

    # Create Test Cases
    case1_id = str(uuid.uuid4())
    store[_TEST_CASES][case1_id] = {
        "id": case1_id,
        "test_case_number": "TC-001",
        "test_suite_id": suite1_id,
        "title": "Valid User Login",
        "description": "Verify that users can login with valid credentials",
        "preconditions": "User account exists and is active",
        "steps": "1. Navigate to login page\n2. Enter valid email\n3. Enter valid password\n4. Click Login button",
        "expected_result": "User is redirected to dashboard with welcome message",
        "priority": "critical",
        "test_type": "functional",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=7),
    }

    case2_id = str(uuid.uuid4())
    store[_TEST_CASES][case2_id] = {
        "id": case2_id,
        "test_case_number": "TC-002",
        "test_suite_id": suite1_id,
        "title": "Invalid Password Attempt",
        "description": "Verify error handling for incorrect password",
        "preconditions": "User account exists",
        "steps": "1. Navigate to login page\n2. Enter valid email\n3. Enter incorrect password\n4. Click Login button",
        "expected_result": "Error message displayed: Invalid credentials",
        "priority": "high",
        "test_type": "functional",
        "created_at": now - timedelta(days=27),
        "updated_at": now - timedelta(days=6),
    }

    case3_id = str(uuid.uuid4())
    store[_TEST_CASES][case3_id] = {
        "id": case3_id,
        "test_case_number": "TC-003",
        "test_suite_id": suite2_id,
        "title": "Credit Card Payment Success",
        "description": "Verify successful credit card transaction",
        "preconditions": "User is logged in with items in cart",
        "steps": "1. Go to checkout\n2. Select credit card payment\n3. Enter valid card details\n4. Submit payment",
        "expected_result": "Payment processed, confirmation shown",
        "priority": "critical",
        "test_type": "integration",
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=3),
    }

    case4_id = str(uuid.uuid4())
    store[_TEST_CASES][case4_id] = {
        "id": case4_id,
        "test_case_number": "TC-004",
        "test_suite_id": suite2_id,
        "title": "Payment Load Test",
        "description": "Performance test for payment processing under load",
        "preconditions": "Test environment configured for load testing",
        "steps": "1. Configure 100 concurrent users\n2. Execute payment flow\n3. Monitor response times\n4. Check for errors",
        "expected_result": "All transactions complete within 3 seconds, no errors",
        "priority": "medium",
        "test_type": "performance",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    }

    case5_id = str(uuid.uuid4())
    store[_TEST_CASES][case5_id] = {
        "id": case5_id,
        "test_case_number": "TC-005",
        "test_suite_id": suite3_id,
        "title": "Update Email Address",
        "description": "Verify user can update their email address",
        "preconditions": "User is logged in",
        "steps": "1. Go to profile settings\n2. Click edit email\n3. Enter new email\n4. Verify via confirmation email",
        "expected_result": "Email updated, confirmation sent",
        "priority": "low",
        "test_type": "functional",
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=1),
    }

    # Create Test Executions
    exec1_id = str(uuid.uuid4())
    store[_TEST_EXECUTIONS][exec1_id] = {
        "id": exec1_id,
        "execution_number": "EX-001",
        "test_case_id": case1_id,
        "result": "passed",
        "duration_ms": 1250,
        "executed_by": "john.smith@example.com",
        "environment": "staging",
        "notes": "All assertions passed",
        "executed_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
    }

    exec2_id = str(uuid.uuid4())
    store[_TEST_EXECUTIONS][exec2_id] = {
        "id": exec2_id,
        "execution_number": "EX-002",
        "test_case_id": case2_id,
        "result": "passed",
        "duration_ms": 980,
        "executed_by": "john.smith@example.com",
        "environment": "staging",
        "notes": None,
        "executed_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
    }

    exec3_id = str(uuid.uuid4())
    store[_TEST_EXECUTIONS][exec3_id] = {
        "id": exec3_id,
        "execution_number": "EX-003",
        "test_case_id": case3_id,
        "result": "failed",
        "duration_ms": 3500,
        "executed_by": "jane.doe@example.com",
        "environment": "production",
        "notes": "Timeout connecting to payment gateway",
        "executed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
    }

    exec4_id = str(uuid.uuid4())
    store[_TEST_EXECUTIONS][exec4_id] = {
        "id": exec4_id,
        "execution_number": "EX-004",
        "test_case_id": case3_id,
        "result": "passed",
        "duration_ms": 2100,
        "executed_by": "jane.doe@example.com",
        "environment": "production",
        "notes": "Retest after gateway fix",
        "executed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
    }

    exec5_id = str(uuid.uuid4())
    store[_TEST_EXECUTIONS][exec5_id] = {
        "id": exec5_id,
        "execution_number": "EX-005",
        "test_case_id": case4_id,
        "result": "blocked",
        "duration_ms": None,
        "executed_by": "mike.wilson@example.com",
        "environment": "performance",
        "notes": "Infrastructure not available for load test",
        "executed_at": now - timedelta(hours=12),
        "created_at": now - timedelta(hours=12),
    }