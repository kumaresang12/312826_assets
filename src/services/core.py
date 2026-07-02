import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    ComponentCreateRequest, ComponentUpdateRequest,
    TestSuiteCreateRequest, TestSuiteUpdateRequest
)

_PROJECTS_COLLECTION = "projects"
_COMPONENTS_COLLECTION = "components"
_TEST_SUITES_COLLECTION = "test_suites"

# Project CRUD operations
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planning",
        "progress_percentage": 0,
        "component_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PROJECTS_COLLECTION][record_id] = record
    return record

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if project:
        # Calculate component count
        components = [c for c in store[_COMPONENTS_COLLECTION].values() 
                     if c.get("project_id") == project_id]
        project["component_count"] = len(components)
    return project

def get_projects(store: dict[str, Any], status: str = None, search: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROJECTS_COLLECTION].values())
    
    # Add component count to each project
    for item in items:
        components = [c for c in store[_COMPONENTS_COLLECTION].values() 
                     if c.get("project_id") == item["id"]]
        item["component_count"] = len(components)
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Sort by updated_at desc
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "projects": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store[_PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate progress from component completion rates
    components = [c for c in store[_COMPONENTS_COLLECTION].values() 
                 if c.get("project_id") == project_id]
    if components:
        completed = len([c for c in components if c.get("status") == "completed"])
        record["progress_percentage"] = int((completed / len(components)) * 100)
    
    # Add component count
    record["component_count"] = len(components)
    
    return record

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete components and test suites
    components_to_delete = [c["id"] for c in store[_COMPONENTS_COLLECTION].values() 
                          if c.get("project_id") == project_id]
    
    for component_id in components_to_delete:
        # Delete test suites for this component
        test_suites_to_delete = [t["id"] for t in store[_TEST_SUITES_COLLECTION].values() 
                               if t.get("component_id") == component_id]
        for test_suite_id in test_suites_to_delete:
            del store[_TEST_SUITES_COLLECTION][test_suite_id]
        
        # Delete component
        del store[_COMPONENTS_COLLECTION][component_id]
    
    # Delete project
    del store[_PROJECTS_COLLECTION][project_id]
    return True

# Component CRUD operations
def create_component(store: dict[str, Any], data: ComponentCreateRequest) -> dict:
    # Validate project exists
    if data.project_id not in store[_PROJECTS_COLLECTION]:
        raise ValueError("Project not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get project info for response
    project = store[_PROJECTS_COLLECTION][data.project_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "priority": data.priority or "medium",
        "actual_hours": 0,
        "test_coverage": 0.0,
        "notes": "",
        "project_name": project["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS_COLLECTION][record_id] = record
    
    # Update project progress
    _update_project_progress(store, data.project_id)
    
    return record

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[_COMPONENTS_COLLECTION].get(component_id)
    if component:
        # Add project name
        project = store[_PROJECTS_COLLECTION].get(component["project_id"])
        if project:
            component["project_name"] = project["name"]
        
        # Calculate test coverage
        test_suites = [t for t in store[_TEST_SUITES_COLLECTION].values() 
                      if t.get("component_id") == component_id]
        if test_suites:
            coverages = [t.get("last_coverage", 0) for t in test_suites if t.get("last_coverage")]
            component["test_coverage"] = sum(coverages) / len(coverages) if coverages else 0.0
        else:
            component["test_coverage"] = 0.0
    
    return component

def get_components(store: dict[str, Any], project_id: str = None, status: str = None, 
                  priority: str = None, search: str = None, page: int = 1, 
                  page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())
    
    # Add project names and test coverage
    for item in items:
        project = store[_PROJECTS_COLLECTION].get(item["project_id"])
        item["project_name"] = project["name"] if project else "Unknown"
        
        # Calculate test coverage
        test_suites = [t for t in store[_TEST_SUITES_COLLECTION].values() 
                      if t.get("component_id") == item["id"]]
        if test_suites:
            coverages = [t.get("last_coverage", 0) for t in test_suites if t.get("last_coverage")]
            item["test_coverage"] = sum(coverages) / len(coverages) if coverages else 0.0
        else:
            item["test_coverage"] = 0.0
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Sort by priority desc, then updated_at desc
    priority_order = {"critical": 3, "high": 2, "medium": 1, "low": 0}
    items.sort(key=lambda i: (
        priority_order.get(i.get("priority", "medium"), 1),
        i.get("updated_at") or datetime.min
    ), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "components": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdateRequest) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    project_id = record["project_id"]
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add project name
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if project:
        record["project_name"] = project["name"]
    
    # Calculate test coverage
    test_suites = [t for t in store[_TEST_SUITES_COLLECTION].values() 
                  if t.get("component_id") == component_id]
    if test_suites:
        coverages = [t.get("last_coverage", 0) for t in test_suites if t.get("last_coverage")]
        record["test_coverage"] = sum(coverages) / len(coverages) if coverages else 0.0
    else:
        record["test_coverage"] = 0.0
    
    # Update project progress if status changed
    _update_project_progress(store, project_id)
    
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS_COLLECTION]:
        return False
    
    component = store[_COMPONENTS_COLLECTION][component_id]
    project_id = component["project_id"]
    
    # Cascade delete test suites
    test_suites_to_delete = [t["id"] for t in store[_TEST_SUITES_COLLECTION].values() 
                           if t.get("component_id") == component_id]
    for test_suite_id in test_suites_to_delete:
        del store[_TEST_SUITES_COLLECTION][test_suite_id]
    
    # Delete component
    del store[_COMPONENTS_COLLECTION][component_id]
    
    # Update project progress
    _update_project_progress(store, project_id)
    
    return True

# Test Suite CRUD operations
def create_test_suite(store: dict[str, Any], data: TestSuiteCreateRequest) -> dict:
    # Validate component exists
    if data.component_id not in store[_COMPONENTS_COLLECTION]:
        raise ValueError("Component not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get component info for response
    component = store[_COMPONENTS_COLLECTION][data.component_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "expected_coverage": None,
        "last_coverage": None,
        "last_run_at": None,
        "component_name": component["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_SUITES_COLLECTION][record_id] = record
    return record

def get_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    test_suite = store[_TEST_SUITES_COLLECTION].get(test_suite_id)
    if test_suite:
        # Add component name
        component = store[_COMPONENTS_COLLECTION].get(test_suite["component_id"])
        if component:
            test_suite["component_name"] = component["name"]
    
    return test_suite

def get_test_suites(store: dict[str, Any], component_id: str = None, type: str = None,
                   status: str = None, search: str = None, page: int = 1, 
                   page_size: int = 20) -> dict:
    items = list(store[_TEST_SUITES_COLLECTION].values())
    
    # Add component names
    for item in items:
        component = store[_COMPONENTS_COLLECTION].get(item["component_id"])
        item["component_name"] = component["name"] if component else "Unknown"
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by type
    if type:
        items = [i for i in items if i.get("type") == type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Sort by type, then name
    items.sort(key=lambda i: (i.get("type", ""), i.get("name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "test_suites": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_test_suite(store: dict[str, Any], test_suite_id: str, data: TestSuiteUpdateRequest) -> Optional[dict]:
    record = store[_TEST_SUITES_COLLECTION].get(test_suite_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add component name
    component = store[_COMPONENTS_COLLECTION].get(record["component_id"])
    if component:
        record["component_name"] = component["name"]
    
    return record

def delete_test_suite(store: dict[str, Any], test_suite_id: str) -> bool:
    if test_suite_id not in store[_TEST_SUITES_COLLECTION]:
        return False
    
    test_suite = store[_TEST_SUITES_COLLECTION][test_suite_id]
    component_id = test_suite["component_id"]
    
    # Delete test suite
    del store[_TEST_SUITES_COLLECTION][test_suite_id]
    
    # Update component test coverage
    _update_component_coverage(store, component_id)
    
    return True

def run_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    test_suite = store[_TEST_SUITES_COLLECTION].get(test_suite_id)
    if not test_suite:
        return None
    
    if test_suite["status"] != "active":
        return {"error": "Test suite is not active"}
    
    # Simulate test execution
    execution_id = str(uuid.uuid4())
    
    # Update last run time and simulate coverage result
    now = datetime.utcnow()
    test_suite["last_run_at"] = now
    test_suite["last_coverage"] = 85.5  # Simulated coverage result
    test_suite["updated_at"] = now
    
    # Update component test coverage
    _update_component_coverage(store, test_suite["component_id"])
    
    return {
        "execution_id": execution_id,
        "status": "running"
    }

# Helper functions
def _update_project_progress(store: dict[str, Any], project_id: str) -> None:
    """Recalculate and update project progress based on component completion."""
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if not project:
        return
    
    components = [c for c in store[_COMPONENTS_COLLECTION].values() 
                 if c.get("project_id") == project_id]
    
    if components:
        completed = len([c for c in components if c.get("status") == "completed"])
        project["progress_percentage"] = int((completed / len(components)) * 100)
    else:
        project["progress_percentage"] = 0
    
    project["updated_at"] = datetime.utcnow()

def _update_component_coverage(store: dict[str, Any], component_id: str) -> None:
    """Recalculate component test coverage based on test suite results."""
    component = store[_COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return
    
    test_suites = [t for t in store[_TEST_SUITES_COLLECTION].values() 
                  if t.get("component_id") == component_id]
    
    if test_suites:
        coverages = [t.get("last_coverage", 0) for t in test_suites if t.get("last_coverage")]
        component["test_coverage"] = sum(coverages) / len(coverages) if coverages else 0.0
    else:
        component["test_coverage"] = 0.0
    
    component["updated_at"] = datetime.utcnow()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Check if already seeded
    if store[_PROJECTS_COLLECTION]:
        return
    
    # Seed projects
    today = date.today()
    
    project1_data = ProjectCreateRequest(
        name="Legacy E-commerce Platform Migration",
        description="Migrate our Laravel-based e-commerce platform to Jakarta EE with microservices architecture",
        php_framework="laravel",
        target_version="Jakarta EE 10",
        start_date=today,
        end_date=today + timedelta(days=180)
    )
    project1 = create_project(store, project1_data)
    
    project2_data = ProjectCreateRequest(
        name="Customer Portal Modernization",
        description="Transform Symfony customer portal to modern Jakarta EE application with REST APIs",
        php_framework="symfony", 
        target_version="Jakarta EE 9.1",
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=150)
    )
    project2 = create_project(store, project2_data)
    
    project3_data = ProjectCreateRequest(
        name="Internal CRM System Upgrade",
        description="Modernize CodeIgniter-based CRM system to Jakarta EE with improved performance and security",
        php_framework="codeigniter",
        target_version="Jakarta EE 10",
        start_date=today + timedelta(days=60),
        end_date=today + timedelta(days=240)
    )
    project3 = create_project(store, project3_data)
    
    # Update some project statuses
    store[_PROJECTS_COLLECTION][project1["id"]]["status"] = "active"
    store[_PROJECTS_COLLECTION][project2["id"]]["status"] = "planning"
    
    # Seed components for project1
    comp1_data = ComponentCreateRequest(
        project_id=project1["id"],
        name="User Authentication Controller",
        description="Handles user login, registration, and authentication logic",
        php_path="app/Http/Controllers/AuthController.php",
        jakarta_path="src/main/java/com/ecommerce/auth/AuthController.java",
        component_type="controller",
        priority="high",
        estimated_hours=24
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreateRequest(
        project_id=project1["id"],
        name="Product Service Layer",
        description="Business logic for product management, catalog operations",
        php_path="app/Services/ProductService.php",
        jakarta_path="src/main/java/com/ecommerce/product/ProductService.java",
        component_type="service",
        priority="critical",
        estimated_hours=40
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreateRequest(
        project_id=project1["id"],
        name="Order Processing Repository",
        description="Data access layer for order management and persistence",
        php_path="app/Repositories/OrderRepository.php",
        jakarta_path="src/main/java/com/ecommerce/order/OrderRepository.java",
        component_type="repository",
        priority="high",
        estimated_hours=32
    )
    comp3 = create_component(store, comp3_data)
    
    # Update component statuses
    store[_COMPONENTS_COLLECTION][comp1["id"]]["status"] = "in-progress"
    store[_COMPONENTS_COLLECTION][comp1["id"]]["actual_hours"] = 16
    
    store[_COMPONENTS_COLLECTION][comp2["id"]]["status"] = "completed"
    store[_COMPONENTS_COLLECTION][comp2["id"]]["actual_hours"] = 38
    
    # Seed components for project2
    comp4_data = ComponentCreateRequest(
        project_id=project2["id"],
        name="Customer Dashboard Controller",
        description="Main dashboard interface for customer portal",
        php_path="src/Controller/DashboardController.php", 
        jakarta_path="src/main/java/com/portal/dashboard/DashboardController.java",
        component_type="controller",
        priority="medium",
        estimated_hours=20
    )
    comp4 = create_component(store, comp4_data)
    
    # Seed test suites
    ts1_data = TestSuiteCreateRequest(
        component_id=comp1["id"],
        name="Authentication Unit Tests",
        description="Unit tests for login, logout, and token validation",
        type="unit",
        test_framework="JUnit 5",
        test_command="mvn test -Dtest=AuthControllerTest"
    )
    ts1 = create_test_suite(store, ts1_data)
    
    ts2_data = TestSuiteCreateRequest(
        component_id=comp2["id"],
        name="Product Service Integration Tests", 
        description="Integration tests for product CRUD operations and catalog management",
        type="integration",
        test_framework="JUnit 5 + Testcontainers",
        test_command="mvn test -Dtest=ProductServiceIntegrationTest"
    )
    ts2 = create_test_suite(store, ts2_data)
    
    ts3_data = TestSuiteCreateRequest(
        component_id=comp1["id"],
        name="Authentication Security Tests",
        description="Security testing for authentication endpoints and JWT handling",
        type="security",
        test_framework="OWASP ZAP + Custom Scripts",
        test_command="mvn test -Dtest=AuthSecurityTest"
    )
    ts3 = create_test_suite(store, ts3_data)
    
    # Update test suite statuses and add some execution results
    store[_TEST_SUITES_COLLECTION][ts1["id"]]["status"] = "active"
    store[_TEST_SUITES_COLLECTION][ts1["id"]]["expected_coverage"] = 90.0
    store[_TEST_SUITES_COLLECTION][ts1["id"]]["last_coverage"] = 87.5
    store[_TEST_SUITES_COLLECTION][ts1["id"]]["last_run_at"] = datetime.utcnow() - timedelta(hours=2)
    
    store[_TEST_SUITES_COLLECTION][ts2["id"]]["status"] = "active" 
    store[_TEST_SUITES_COLLECTION][ts2["id"]]["expected_coverage"] = 85.0
    store[_TEST_SUITES_COLLECTION][ts2["id"]]["last_coverage"] = 92.3
    store[_TEST_SUITES_COLLECTION][ts2["id"]]["last_run_at"] = datetime.utcnow() - timedelta(hours=6)
    
    store[_TEST_SUITES_COLLECTION][ts3["id"]]["status"] = "draft"
    
    # Update component test coverages
    _update_component_coverage(store, comp1["id"])
    _update_component_coverage(store, comp2["id"])
    
    # Update project progress
    _update_project_progress(store, project1["id"])
    _update_project_progress(store, project2["id"])