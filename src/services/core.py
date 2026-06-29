"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TestCaseCreate, TestCaseUpdate,
    DefectCreate, DefectUpdate,
)

_MODULES = "modules"
_TEST_CASES = "test_cases"
_DEFECTS = "defects"


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new module; validates unique name."""
    # Check for duplicate name
    for module in store[_MODULES].values():
        if module["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "pending"
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get module by ID."""
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List modules with filtering, sorting, and pagination."""
    items = list(store[_MODULES].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Union[Optional[dict], str]:
    """Update a module; name must remain unique."""
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being changed
    if "name" in update_data and update_data["name"]:
        for mid, module in store[_MODULES].items():
            if mid != module_id and module["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module; set associated test cases and defects module_id to None."""
    if module_id not in store[_MODULES]:
        return False
    
    # Set module_id to None for associated test cases (ON DELETE SET NULL)
    for test_case in store[_TEST_CASES].values():
        if test_case.get("module_id") == module_id:
            test_case["module_id"] = None
    
    # Set module_id to None for associated defects (ON DELETE SET NULL)
    for defect in store[_DEFECTS].values():
        if defect.get("module_id") == module_id:
            defect["module_id"] = None
    
    del store[_MODULES][module_id]
    return True


# Test Case Functions
def _get_module_name(store: dict[str, Any], module_id: Optional[str]) -> Optional[str]:
    """Helper to get module name by ID."""
    if not module_id:
        return None
    module = store[_MODULES].get(module_id)
    return module["name"] if module else None


def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> Optional[dict]:
    """Create a new test case; validate module exists if provided."""
    # Verify module exists if provided
    if data.module_id and data.module_id not in store[_MODULES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "module_name": _get_module_name(store, data.module_id),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "draft"
    store[_TEST_CASES][record_id] = record
    return record


def get_test_case(store: dict[str, Any], test_case_id: str) -> Optional[dict]:
    """Get test case by ID with module_name."""
    record = store[_TEST_CASES].get(test_case_id)
    if record:
        record["module_name"] = _get_module_name(store, record.get("module_id"))
    return record


def get_test_cases(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List test cases with filtering, sorting, and pagination."""
    items = list(store[_TEST_CASES].values())
    
    # Add module_name to each item
    for item in items:
        item["module_name"] = _get_module_name(store, item.get("module_id"))
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Module filter
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Test type filter
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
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


def update_test_case(store: dict[str, Any], test_case_id: str, data: TestCaseUpdate) -> Union[Optional[dict], str]:
    """Update a test case; verify module exists if changed."""
    record = store[_TEST_CASES].get(test_case_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new module exists if being changed
    if "module_id" in update_data and update_data["module_id"]:
        if update_data["module_id"] not in store[_MODULES]:
            return "module_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["module_name"] = _get_module_name(store, record.get("module_id"))
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_case(store: dict[str, Any], test_case_id: str) -> bool:
    """Delete a test case."""
    if test_case_id not in store[_TEST_CASES]:
        return False
    del store[_TEST_CASES][test_case_id]
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate next defect number as DEF-NNN."""
    max_num = 0
    for defect in store[_DEFECTS].values():
        num_str = defect.get("defect_number", "DEF-000")
        try:
            num = int(num_str.split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            pass
    return f"DEF-{max_num + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    """Create a new defect; validate module exists if provided."""
    # Verify module exists if provided
    if data.module_id and data.module_id not in store[_MODULES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "module_name": _get_module_name(store, data.module_id),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "open"
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get defect by ID with module_name."""
    record = store[_DEFECTS].get(defect_id)
    if record:
        record["module_name"] = _get_module_name(store, record.get("module_id"))
    return record


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List defects with filtering, sorting, and pagination."""
    items = list(store[_DEFECTS].values())
    
    # Add module_name to each item
    for item in items:
        item["module_name"] = _get_module_name(store, item.get("module_id"))
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Module filter
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Severity filter
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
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


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Union[Optional[dict], str]:
    """Update a defect; verify module exists if changed."""
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new module exists if being changed
    if "module_id" in update_data and update_data["module_id"]:
        if update_data["module_id"] not in store[_MODULES]:
            return "module_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["module_name"] = _get_module_name(store, record.get("module_id"))
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get aggregated dashboard statistics."""
    modules = list(store[_MODULES].values())
    test_cases = list(store[_TEST_CASES].values())
    defects = list(store[_DEFECTS].values())
    
    return {
        "total_modules": len(modules),
        "modules_pending": sum(1 for m in modules if m.get("status") == "pending"),
        "modules_in_progress": sum(1 for m in modules if m.get("status") == "in_progress"),
        "modules_migrated": sum(1 for m in modules if m.get("status") == "migrated"),
        "modules_verified": sum(1 for m in modules if m.get("status") == "verified"),
        "total_test_cases": len(test_cases),
        "active_test_cases": sum(1 for tc in test_cases if tc.get("status") == "active"),
        "total_defects": len(defects),
        "open_defects": sum(1 for d in defects if d.get("status") == "open"),
        "critical_defects": sum(1 for d in defects if d.get("severity") == "critical"),
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Check if already seeded
    if store[_MODULES]:
        return
    
    # Create sample modules
    module1_data = ModuleCreate(
        name="User Authentication Module",
        description="Handles user login, logout, session management and password reset functionality",
        angular_path="src/app/auth",
        react_path="src/features/auth",
        priority="critical",
        status="in_progress",
        notes="High priority due to security requirements. JWT token migration in progress."
    )
    module1 = create_module(store, module1_data)
    
    module2_data = ModuleCreate(
        name="Dashboard Component",
        description="Main dashboard with charts, metrics, and real-time data visualization",
        angular_path="src/app/dashboard",
        react_path="src/features/dashboard",
        priority="high",
        status="pending",
        notes="Depends on charting library migration to React-compatible version."
    )
    module2 = create_module(store, module2_data)
    
    module3_data = ModuleCreate(
        name="Settings Panel",
        description="User preferences and application configuration settings",
        angular_path="src/app/settings",
        react_path="src/features/settings",
        priority="medium",
        status="migrated",
        notes="Migration complete, awaiting QA verification."
    )
    module3 = create_module(store, module3_data)
    
    module4_data = ModuleCreate(
        name="Report Generator",
        description="PDF and Excel report generation with customizable templates",
        angular_path="src/app/reports",
        react_path="src/features/reports",
        priority="low",
        status="verified",
        notes="Fully migrated and tested."
    )
    module4 = create_module(store, module4_data)
    
    # Create sample test cases
    test_case1_data = TestCaseCreate(
        title="Verify user login with valid credentials",
        description="Test successful login flow with correct username and password",
        module_id=module1["id"] if module1 else None,
        test_type="smoke",
        preconditions="User account exists in the system",
        steps="1. Navigate to login page\n2. Enter valid username\n3. Enter valid password\n4. Click Login button",
        expected_result="User is redirected to dashboard with session cookie set",
        status="active"
    )
    create_test_case(store, test_case1_data)
    
    test_case2_data = TestCaseCreate(
        title="Verify password reset email delivery",
        description="Test forgot password functionality sends reset email",
        module_id=module1["id"] if module1 else None,
        test_type="regression",
        preconditions="User account with valid email exists",
        steps="1. Navigate to forgot password page\n2. Enter registered email\n3. Click Submit\n4. Check email inbox",
        expected_result="Password reset email received within 2 minutes",
        status="active"
    )
    create_test_case(store, test_case2_data)
    
    test_case3_data = TestCaseCreate(
        title="Dashboard widget data refresh",
        description="Verify real-time data updates in dashboard widgets",
        module_id=module2["id"] if module2 else None,
        test_type="integration",
        preconditions="Dashboard accessible, backend services running",
        steps="1. Open dashboard\n2. Wait for initial data load\n3. Trigger data change in backend\n4. Verify widget updates automatically",
        expected_result="Widgets update within 5 seconds of backend data change",
        status="draft"
    )
    create_test_case(store, test_case3_data)
    
    test_case4_data = TestCaseCreate(
        title="Settings persistence across sessions",
        description="Verify user settings are saved and restored correctly",
        module_id=module3["id"] if module3 else None,
        test_type="e2e",
        preconditions="User logged in with default settings",
        steps="1. Modify theme to dark mode\n2. Change language preference\n3. Logout\n4. Login again\n5. Verify settings preserved",
        expected_result="All modified settings are restored after re-login",
        status="active"
    )
    create_test_case(store, test_case4_data)
    
    # Create sample defects
    defect1_data = DefectCreate(
        title="Login button unresponsive on mobile devices",
        description="The login button does not respond to tap events on iOS Safari and Chrome mobile",
        module_id=module1["id"] if module1 else None,
        severity="critical",
        status="open",
        steps_to_reproduce="1. Open app on iPhone/iPad\n2. Navigate to login page\n3. Fill credentials\n4. Tap Login button",
        actual_result="Button tap event not registered, no login attempt made",
        expected_result="Login should proceed on button tap",
        assignee="John Smith"
    )
    create_defect(store, defect1_data)
    
    defect2_data = DefectCreate(
        title="Session timeout does not redirect to login",
        description="After session expires, user sees error page instead of login redirect",
        module_id=module1["id"] if module1 else None,
        severity="high",
        status="in_progress",
        steps_to_reproduce="1. Login to application\n2. Wait for session timeout (30 min)\n3. Try to perform any action",
        actual_result="Generic error page displayed",
        expected_result="User redirected to login with friendly message",
        assignee="Jane Doe"
    )
    create_defect(store, defect2_data)
    
    defect3_data = DefectCreate(
        title="Dashboard chart tooltip displays wrong date format",
        description="Date format in chart tooltips shows MM/DD/YYYY instead of configured DD/MM/YYYY",
        module_id=module2["id"] if module2 else None,
        severity="low",
        status="open",
        steps_to_reproduce="1. Navigate to dashboard\n2. Hover over any data point in the trends chart",
        actual_result="Tooltip shows date as 12/25/2024",
        expected_result="Tooltip should show date as 25/12/2024 per user locale",
        assignee=None
    )
    create_defect(store, defect3_data)
    
    defect4_data = DefectCreate(
        title="Settings changes not saved when navigating away",
        description="Unsaved settings are lost without warning when user navigates to different page",
        module_id=module3["id"] if module3 else None,
        severity="medium",
        status="resolved",
        steps_to_reproduce="1. Go to Settings\n2. Change theme preference\n3. Click Dashboard link without saving",
        actual_result="Changes lost silently",
        expected_result="User should see confirmation dialog before losing changes",
        assignee="Bob Wilson"
    )
    create_defect(store, defect4_data)
    
    defect5_data = DefectCreate(
        title="PDF export truncates long report titles",
        description="Report titles exceeding 50 characters are cut off in exported PDF header",
        module_id=module4["id"] if module4 else None,
        severity="low",
        status="closed",
        steps_to_reproduce="1. Create report with title > 50 chars\n2. Generate PDF export\n3. View PDF header",
        actual_result="Title shows as 'Monthly Sales Performance Report for Q4...'",
        expected_result="Title should wrap to next line or be fully visible",
        assignee="Alice Brown"
    )
    create_defect(store, defect5_data)