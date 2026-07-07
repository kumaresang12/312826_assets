import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import ComponentRequest, ModuleRequest, TestSuiteRequest
from src.database import get_store

_COMPONENTS_COLLECTION = "components"
_MODULES_COLLECTION = "modules"
_TEST_SUITES_COLLECTION = "test_suites"

# Component CRUD Operations
def create_component(store: dict[str, Any], data: ComponentRequest) -> dict:
    # Validate module_id exists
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
    store[_COMPONENTS_COLLECTION][record_id] = record
    return record

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS_COLLECTION].get(component_id)

def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    module_id: str = None,
    priority: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("angular_path", "")).lower() or
                search_lower in str(i.get("react_path", "")).lower()]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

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

def update_component(store: dict[str, Any], component_id: str, data: ComponentRequest) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    # Validate module_id exists if provided
    if data.module_id not in store[_MODULES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Module not found")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete test suites
    test_suites_to_delete = [
        ts_id for ts_id, ts in store[_TEST_SUITES_COLLECTION].items()
        if ts.get("component_id") == component_id
    ]
    for ts_id in test_suites_to_delete:
        del store[_TEST_SUITES_COLLECTION][ts_id]
    
    del store[_COMPONENTS_COLLECTION][component_id]
    return True

# Module CRUD Operations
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

def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_MODULES_COLLECTION].get(module_id)

def get_modules(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    microfrontend: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MODULES_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("angular_module_path", "")).lower() or
                search_lower in str(i.get("react_module_path", "")).lower()]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if microfrontend:
        items = [i for i in items if i.get("microfrontend") == microfrontend]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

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

def update_module(store: dict[str, Any], module_id: str, data: ModuleRequest) -> Optional[dict]:
    record = store[_MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES_COLLECTION]:
        return False
    
    # Cascade delete components and their test suites
    components_to_delete = [
        comp_id for comp_id, comp in store[_COMPONENTS_COLLECTION].items()
        if comp.get("module_id") == module_id
    ]
    
    for comp_id in components_to_delete:
        # Delete test suites for this component
        test_suites_to_delete = [
            ts_id for ts_id, ts in store[_TEST_SUITES_COLLECTION].items()
            if ts.get("component_id") == comp_id
        ]
        for ts_id in test_suites_to_delete:
            del store[_TEST_SUITES_COLLECTION][ts_id]
        
        # Delete the component
        del store[_COMPONENTS_COLLECTION][comp_id]
    
    del store[_MODULES_COLLECTION][module_id]
    return True

# Test Suite CRUD Operations
def create_test_suite(store: dict[str, Any], data: TestSuiteRequest) -> dict:
    # Validate component_id exists
    if data.component_id not in store[_COMPONENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Component not found")
    
    # Validate passing_tests <= test_count
    if data.passing_tests > data.test_count:
        raise HTTPException(status_code=422, detail="Passing tests cannot exceed test count")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_SUITES_COLLECTION][record_id] = record
    return record

def get_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    return store[_TEST_SUITES_COLLECTION].get(test_suite_id)

def get_test_suites(
    store: dict[str, Any],
    search: str = None,
    type: str = None,
    status: str = None,
    component_id: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_SUITES_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower()]

    # Filters
    if type:
        items = [i for i in items if i.get("type") == type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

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

def update_test_suite(store: dict[str, Any], test_suite_id: str, data: TestSuiteRequest) -> Optional[dict]:
    record = store[_TEST_SUITES_COLLECTION].get(test_suite_id)
    if not record:
        return None
    
    # Validate component_id exists if provided
    if data.component_id not in store[_COMPONENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Component not found")
    
    # Validate passing_tests <= test_count
    if data.passing_tests > data.test_count:
        raise HTTPException(status_code=422, detail="Passing tests cannot exceed test count")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_test_suite(store: dict[str, Any], test_suite_id: str) -> bool:
    if test_suite_id not in store[_TEST_SUITES_COLLECTION]:
        return False
    
    del store[_TEST_SUITES_COLLECTION][test_suite_id]
    return True

# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS_COLLECTION].values())
    modules = list(store[_MODULES_COLLECTION].values())
    test_suites = list(store[_TEST_SUITES_COLLECTION].values())
    
    total_components = len(components)
    completed_components = sum(1 for comp in components if comp.get("status") == "completed")
    
    total_modules = len(modules)
    completed_modules = sum(1 for mod in modules if mod.get("status") == "completed")
    
    # Calculate average coverage
    test_suites_with_coverage = [ts for ts in test_suites if ts.get("coverage_percent") is not None]
    if test_suites_with_coverage:
        average_coverage = sum(ts.get("coverage_percent", 0) for ts in test_suites_with_coverage) / len(test_suites_with_coverage)
    else:
        average_coverage = 0.0
    
    total_test_suites = len(test_suites)
    
    # Calculate bundle size reduction
    modules_with_sizes = [mod for mod in modules if mod.get("bundle_size_kb") and mod.get("target_bundle_kb")]
    if modules_with_sizes:
        total_original = sum(mod.get("bundle_size_kb", 0) for mod in modules_with_sizes)
        total_target = sum(mod.get("target_bundle_kb", 0) for mod in modules_with_sizes)
        if total_original > 0:
            bundle_size_reduction = ((total_original - total_target) / total_original) * 100
        else:
            bundle_size_reduction = None
    else:
        bundle_size_reduction = None
    
    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "average_coverage": average_coverage,
        "total_test_suites": total_test_suites,
        "bundle_size_reduction": bundle_size_reduction
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if collections are empty
    if store[_MODULES_COLLECTION] or store[_COMPONENTS_COLLECTION] or store[_TEST_SUITES_COLLECTION]:
        return  # Already seeded

    # Create sample modules
    auth_module = create_module(store, ModuleRequest(
        name="Authentication Module",
        angular_module_path="src/app/auth/auth.module.ts",
        react_module_path="src/modules/auth/index.ts",
        microfrontend="Auth",
        component_count=8,
        status="in_progress",
        bundle_size_kb=245,
        target_bundle_kb=180
    ))

    dashboard_module = create_module(store, ModuleRequest(
        name="Main Dashboard",
        angular_module_path="src/app/dashboard/dashboard.module.ts",
        microfrontend="Dashboard",
        component_count=15,
        status="not_started",
        bundle_size_kb=420,
        target_bundle_kb=320
    ))

    policy_module = create_module(store, ModuleRequest(
        name="Policy Management",
        angular_module_path="src/app/policy/policy.module.ts",
        react_module_path="src/modules/policy/index.ts",
        microfrontend="Policy",
        component_count=22,
        status="completed",
        bundle_size_kb=380,
        target_bundle_kb=280
    ))

    # Create sample components
    login_component = create_component(store, ComponentRequest(
        name="Login Component",
        angular_path="src/app/auth/login/login.component.ts",
        react_path="src/components/auth/Login.tsx",
        module_id=auth_module["id"],
        priority="P1",
        complexity="medium",
        status="completed",
        memory_leak_issue=False,
        has_onpush=True,
        notes="Migrated with enhanced form validation"
    ))

    signup_component = create_component(store, ComponentRequest(
        name="Signup Form",
        angular_path="src/app/auth/signup/signup.component.ts",
        module_id=auth_module["id"],
        priority="P1",
        complexity="high",
        status="in_progress",
        memory_leak_issue=True,
        has_onpush=False,
        notes="Complex form validation needs attention"
    ))

    dashboard_header = create_component(store, ComponentRequest(
        name="Dashboard Header",
        angular_path="src/app/dashboard/header/header.component.ts",
        module_id=dashboard_module["id"],
        priority="P2",
        complexity="low",
        status="pending",
        memory_leak_issue=False,
        has_onpush=True
    ))

    policy_list = create_component(store, ComponentRequest(
        name="Policy List View",
        angular_path="src/app/policy/list/policy-list.component.ts",
        react_path="src/components/policy/PolicyList.tsx",
        module_id=policy_module["id"],
        priority="P1",
        complexity="high",
        status="completed",
        memory_leak_issue=False,
        has_onpush=True,
        notes="Successfully migrated with improved performance"
    ))

    policy_editor = create_component(store, ComponentRequest(
        name="Policy Editor",
        angular_path="src/app/policy/editor/policy-editor.component.ts",
        module_id=policy_module["id"],
        priority="P2",
        complexity="high",
        status="blocked",
        memory_leak_issue=True,
        has_onpush=False,
        notes="Blocked due to complex nested form dependencies"
    ))

    # Create sample test suites
    create_test_suite(store, TestSuiteRequest(
        name="Login Component Unit Tests",
        type="unit",
        component_id=login_component["id"],
        status="completed",
        coverage_percent=95,
        test_count=12,
        passing_tests=12,
        framework="Jest + React Testing Library"
    ))

    create_test_suite(store, TestSuiteRequest(
        name="Login Integration Tests",
        type="integration",
        component_id=login_component["id"],
        status="completed",
        coverage_percent=88,
        test_count=6,
        passing_tests=6,
        framework="Cypress"
    ))

    create_test_suite(store, TestSuiteRequest(
        name="Signup Unit Tests",
        type="unit",
        component_id=signup_component["id"],
        status="in_progress",
        coverage_percent=65,
        test_count=15,
        passing_tests=10,
        framework="Jest + React Testing Library"
    ))

    create_test_suite(store, TestSuiteRequest(
        name="Policy List E2E Tests",
        type="e2e",
        component_id=policy_list["id"],
        status="completed",
        coverage_percent=92,
        test_count=8,
        passing_tests=8,
        framework="Playwright"
    ))

    create_test_suite(store, TestSuiteRequest(
        name="Dashboard Header Unit Tests",
        type="unit",
        component_id=dashboard_header["id"],
        status="not_started",
        test_count=0,
        passing_tests=0
    ))