import uuid
from datetime import datetime
from typing import Any, Optional
from decimal import Decimal
from src.schemas import MigrationProjectRequest, ComponentRequest, TestCaseRequest

# Migration Projects
_PROJECTS_COLLECTION = "migration_projects"

def create_migration_project(store: dict[str, Any], data: MigrationProjectRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "progress_percentage": Decimal("0.0"),
        "created_at": now,
        "updated_at": now,
    }
    store[_PROJECTS_COLLECTION][record_id] = record
    return record

def get_migration_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if project:
        project = dict(project)
        project["progress_percentage"] = _calculate_project_progress(store, project_id)
    return project

def get_migration_projects(store: dict[str, Any], search: str = None,
                          status: list[str] = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROJECTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Calculate progress for each project
    for item in items:
        item["progress_percentage"] = _calculate_project_progress(store, item["id"])
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "migration_projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_migration_project(store: dict[str, Any], project_id: str, data: MigrationProjectRequest) -> Optional[dict]:
    record = store[_PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["progress_percentage"] = _calculate_project_progress(store, project_id)
    
    return record

def delete_migration_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete components and test cases
    components_to_delete = [comp for comp in store["components"].values() 
                           if comp.get("project_id") == project_id]
    
    for component in components_to_delete:
        delete_component(store, component["id"])
    
    del store[_PROJECTS_COLLECTION][project_id]
    return True

def _calculate_project_progress(store: dict[str, Any], project_id: str) -> Decimal:
    components = [comp for comp in store["components"].values() 
                 if comp.get("project_id") == project_id]
    
    if not components:
        return Decimal("0.0")
    
    completed_count = sum(1 for comp in components if comp.get("status") == "completed")
    return Decimal(str(round((completed_count / len(components)) * 100, 2)))

# Components
_COMPONENTS_COLLECTION = "components"

def create_component(store: dict[str, Any], data: ComponentRequest) -> dict:
    # Validate project exists
    if data.project_id not in store[_PROJECTS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Project not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "test_coverage_percentage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS_COLLECTION][record_id] = record
    
    # Add project_name
    project = store[_PROJECTS_COLLECTION][data.project_id]
    record["project_name"] = project["name"]
    
    return record

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[_COMPONENTS_COLLECTION].get(component_id)
    if component:
        component = dict(component)
        # Add project_name
        project = store[_PROJECTS_COLLECTION].get(component["project_id"])
        if project:
            component["project_name"] = project["name"]
        
        # Calculate test coverage
        component["test_coverage_percentage"] = _calculate_test_coverage(store, component_id)
    
    return component

def get_components(store: dict[str, Any], project_ids: list[str] = None,
                  status: list[str] = None, complexity: list[str] = None,
                  search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())
    
    # Project filter
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Complexity filter
    if complexity:
        items = [i for i in items if i.get("complexity") in complexity]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Add project names and test coverage
    for item in items:
        project = store[_PROJECTS_COLLECTION].get(item["project_id"])
        if project:
            item["project_name"] = project["name"]
        item["test_coverage_percentage"] = _calculate_test_coverage(store, item["id"])
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "components": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_component(store: dict[str, Any], component_id: str, data: ComponentRequest) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    # Validate project exists if project_id is being changed
    if data.project_id != record["project_id"]:
        if data.project_id not in store[_PROJECTS_COLLECTION]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Project not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["test_coverage_percentage"] = _calculate_test_coverage(store, component_id)
    
    # Update project_name
    project = store[_PROJECTS_COLLECTION][record["project_id"]]
    record["project_name"] = project["name"]
    
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete test cases
    test_cases_to_delete = [tc for tc in store["test_cases"].values() 
                           if tc.get("component_id") == component_id]
    
    for test_case in test_cases_to_delete:
        del store["test_cases"][test_case["id"]]
    
    del store[_COMPONENTS_COLLECTION][component_id]
    return True

def _calculate_test_coverage(store: dict[str, Any], component_id: str) -> Optional[Decimal]:
    test_cases = [tc for tc in store["test_cases"].values() 
                 if tc.get("component_id") == component_id]
    
    if not test_cases:
        return None
    
    passed_count = sum(1 for tc in test_cases if tc.get("status") == "passed")
    return Decimal(str(round((passed_count / len(test_cases)) * 100, 2)))

# Test Cases
_TEST_CASES_COLLECTION = "test_cases"

def create_test_case(store: dict[str, Any], data: TestCaseRequest) -> dict:
    # Validate component exists
    if data.component_id not in store[_COMPONENTS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Component not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_CASES_COLLECTION][record_id] = record
    
    # Add component_name and project_name
    component = store[_COMPONENTS_COLLECTION][data.component_id]
    project = store[_PROJECTS_COLLECTION][component["project_id"]]
    record["component_name"] = component["name"]
    record["project_name"] = project["name"]
    
    return record

def get_test_case(store: dict[str, Any], test_case_id: str) -> Optional[dict]:
    test_case = store[_TEST_CASES_COLLECTION].get(test_case_id)
    if test_case:
        test_case = dict(test_case)
        # Add component_name and project_name
        component = store[_COMPONENTS_COLLECTION].get(test_case["component_id"])
        if component:
            test_case["component_name"] = component["name"]
            project = store[_PROJECTS_COLLECTION].get(component["project_id"])
            if project:
                test_case["project_name"] = project["name"]
    
    return test_case

def get_test_cases(store: dict[str, Any], component_ids: list[str] = None,
                  project_ids: list[str] = None, test_type: list[str] = None,
                  status: list[str] = None, search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TEST_CASES_COLLECTION].values())
    
    # Component filter
    if component_ids:
        items = [i for i in items if i.get("component_id") in component_ids]
    
    # Project filter
    if project_ids:
        valid_component_ids = [comp["id"] for comp in store[_COMPONENTS_COLLECTION].values() 
                              if comp.get("project_id") in project_ids]
        items = [i for i in items if i.get("component_id") in valid_component_ids]
    
    # Test type filter
    if test_type:
        items = [i for i in items if i.get("test_type") in test_type]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Add component names and project names
    for item in items:
        component = store[_COMPONENTS_COLLECTION].get(item["component_id"])
        if component:
            item["component_name"] = component["name"]
            project = store[_PROJECTS_COLLECTION].get(component["project_id"])
            if project:
                item["project_name"] = project["name"]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "test_cases": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_test_case(store: dict[str, Any], test_case_id: str, data: TestCaseRequest) -> Optional[dict]:
    record = store[_TEST_CASES_COLLECTION].get(test_case_id)
    if not record:
        return None
    
    old_status = record.get("status")
    
    # Validate component exists if component_id is being changed
    if data.component_id != record["component_id"]:
        if data.component_id not in store[_COMPONENTS_COLLECTION]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Component not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update last_run_at if status changed from pending
    new_status = record.get("status")
    if old_status == "pending" and new_status in ["passed", "failed", "skipped"]:
        record["last_run_at"] = datetime.utcnow()
    
    # Update component_name and project_name
    component = store[_COMPONENTS_COLLECTION][record["component_id"]]
    project = store[_PROJECTS_COLLECTION][component["project_id"]]
    record["component_name"] = component["name"]
    record["project_name"] = project["name"]
    
    return record

def delete_test_case(store: dict[str, Any], test_case_id: str) -> bool:
    if test_case_id not in store[_TEST_CASES_COLLECTION]:
        return False
    
    del store[_TEST_CASES_COLLECTION][test_case_id]
    return True

# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any], project_id: Optional[str] = None) -> dict:
    projects = list(store[_PROJECTS_COLLECTION].values())
    components = list(store[_COMPONENTS_COLLECTION].values())
    test_cases = list(store[_TEST_CASES_COLLECTION].values())
    
    if project_id:
        projects = [p for p in projects if p["id"] == project_id]
        project_ids = [project_id]
        components = [c for c in components if c.get("project_id") in project_ids]
        component_ids = [c["id"] for c in components]
        test_cases = [tc for tc in test_cases if tc.get("component_id") in component_ids]
    
    total_projects = len(projects)
    active_projects = len([p for p in projects if p.get("status") in ["in-progress", "testing"]])
    completed_projects = len([p for p in projects if p.get("status") == "completed"])
    
    total_components = len(components)
    completed_components = len([c for c in components if c.get("status") == "completed"])
    
    # Average component completion time
    completed_comps_with_hours = [c for c in components 
                                 if c.get("status") == "completed" and c.get("actual_hours")]
    avg_completion_time = None
    if completed_comps_with_hours:
        total_hours = sum(float(c["actual_hours"]) for c in completed_comps_with_hours)
        avg_completion_time = Decimal(str(round(total_hours / len(completed_comps_with_hours), 2)))
    
    total_test_cases = len(test_cases)
    passed_test_cases = len([tc for tc in test_cases if tc.get("status") == "passed"])
    
    # Overall test coverage
    overall_test_coverage = None
    if total_test_cases > 0:
        overall_test_coverage = Decimal(str(round((passed_test_cases / total_test_cases) * 100, 2)))
    
    # Average bundle size reduction
    projects_with_metrics = [p for p in projects 
                           if p.get("current_bundle_size_kb") and p.get("target_bundle_size_kb")]
    avg_bundle_reduction = None
    if projects_with_metrics:
        reductions = []
        for p in projects_with_metrics:
            current = float(p["current_bundle_size_kb"])
            target = float(p["target_bundle_size_kb"])
            if current > 0:
                reduction = ((current - target) / current) * 100
                reductions.append(reduction)
        if reductions:
            avg_bundle_reduction = Decimal(str(round(sum(reductions) / len(reductions), 2)))
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "total_components": total_components,
        "completed_components": completed_components,
        "average_component_completion_time": avg_completion_time,
        "total_test_cases": total_test_cases,
        "passed_test_cases": passed_test_cases,
        "overall_test_coverage": overall_test_coverage,
        "average_bundle_size_reduction": avg_bundle_reduction
    }

# Seed Data
from src.database import get_store
from datetime import date, timedelta

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PROJECTS_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample projects
    projects_data = [
        {
            "name": "E-commerce Platform Migration",
            "description": "Migrating the main e-commerce application from Angular 12 to React 18",
            "status": "in-progress",
            "target_bundle_size_kb": 800,
            "target_load_time_ms": 2500,
            "current_bundle_size_kb": 1200,
            "current_load_time_ms": 4000,
            "start_date": today - timedelta(days=30),
            "end_date": today + timedelta(days=90)
        },
        {
            "name": "Admin Dashboard Overhaul",
            "description": "Complete rewrite of the admin dashboard with modern React patterns",
            "status": "planning",
            "target_bundle_size_kb": 600,
            "target_load_time_ms": 2000,
            "current_bundle_size_kb": None,
            "current_load_time_ms": None,
            "start_date": today + timedelta(days=14),
            "end_date": today + timedelta(days=120)
        },
        {
            "name": "Mobile App Migration",
            "description": "Converting mobile-specific components to React Native compatible format",
            "status": "testing",
            "target_bundle_size_kb": 500,
            "target_load_time_ms": 1800,
            "current_bundle_size_kb": 650,
            "current_load_time_ms": 2200,
            "start_date": today - timedelta(days=60),
            "end_date": today + timedelta(days=30)
        }
    ]
    
    project_ids = []
    for project_data in projects_data:
        from src.schemas import MigrationProjectRequest
        project_req = MigrationProjectRequest(**project_data)
        project = create_migration_project(store, project_req)
        project_ids.append(project["id"])
    
    # Create sample components
    components_data = [
        {
            "project_id": project_ids[0],
            "name": "ProductList Component",
            "angular_file_path": "src/app/products/product-list/product-list.component.ts",
            "react_file_path": "src/components/ProductList/ProductList.tsx",
            "complexity": "medium",
            "estimated_hours": 16.0,
            "actual_hours": 18.5,
            "status": "completed",
            "assignee": "Alice Johnson",
            "notes": "Successfully migrated with improved performance"
        },
        {
            "project_id": project_ids[0],
            "name": "ShoppingCart Component",
            "angular_file_path": "src/app/cart/shopping-cart/shopping-cart.component.ts",
            "react_file_path": None,
            "complexity": "high",
            "estimated_hours": 24.0,
            "actual_hours": None,
            "status": "in-progress",
            "assignee": "Bob Smith",
            "notes": "Complex state management needs refactoring"
        },
        {
            "project_id": project_ids[1],
            "name": "UserManagement Dashboard",
            "angular_file_path": "src/app/admin/users/user-management.component.ts",
            "react_file_path": None,
            "complexity": "high",
            "estimated_hours": 32.0,
            "actual_hours": None,
            "status": "not-started",
            "assignee": None,
            "notes": None
        },
        {
            "project_id": project_ids[2],
            "name": "MobileNavigation Component",
            "angular_file_path": "src/app/mobile/navigation/nav.component.ts",
            "react_file_path": "src/mobile/components/Navigation/Navigation.tsx",
            "complexity": "low",
            "estimated_hours": 8.0,
            "actual_hours": 7.0,
            "status": "completed",
            "assignee": "Carol Davis",
            "notes": "Simple conversion, works well on mobile"
        }
    ]
    
    component_ids = []
    for component_data in components_data:
        from src.schemas import ComponentRequest
        component_req = ComponentRequest(**component_data)
        component = create_component(store, component_req)
        component_ids.append(component["id"])
    
    # Create sample test cases
    test_cases_data = [
        {
            "component_id": component_ids[0],
            "name": "Should render product list correctly",
            "description": "Verify that all products are displayed with correct information",
            "test_type": "unit",
            "test_code": "it('renders product list', () => { expect(component).toBeTruthy(); });",
            "expected_result": "All products displayed with name, price, and image",
            "status": "passed",
            "error_message": None
        },
        {
            "component_id": component_ids[0],
            "name": "Should handle empty product list",
            "description": "Test behavior when no products are available",
            "test_type": "unit",
            "test_code": "it('handles empty list', () => { expect(emptyList).toShow('No products'); });",
            "expected_result": "Shows 'No products available' message",
            "status": "passed",
            "error_message": None
        },
        {
            "component_id": component_ids[1],
            "name": "Should add item to cart",
            "description": "Integration test for adding products to shopping cart",
            "test_type": "integration",
            "test_code": None,
            "expected_result": "Cart count increases and item appears in cart",
            "status": "pending",
            "error_message": None
        },
        {
            "component_id": component_ids[1],
            "name": "Should handle cart persistence",
            "description": "Test cart state persistence across page reloads",
            "test_type": "e2e",
            "test_code": None,
            "expected_result": "Cart contents preserved after page refresh",
            "status": "failed",
            "error_message": "Cart state not persisting correctly in localStorage"
        },
        {
            "component_id": component_ids[3],
            "name": "Should navigate on mobile devices",
            "description": "Test mobile navigation functionality",
            "test_type": "e2e",
            "test_code": None,
            "expected_result": "Navigation works smoothly on mobile viewport",
            "status": "passed",
            "error_message": None
        }
    ]
    
    for test_case_data in test_cases_data:
        from src.schemas import TestCaseRequest
        test_case_req = TestCaseRequest(**test_case_data)
        create_test_case(store, test_case_req)