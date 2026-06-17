import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    WorkflowCreate, WorkflowUpdate,
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate
)

WORKFLOWS_COLLECTION = "workflows"
COMPONENTS_COLLECTION = "components"
DEFECTS_COLLECTION = "defects"


# --- Workflow Functions ---

def create_workflow(store: dict[str, Any], data: WorkflowCreate) -> Optional[dict]:
    # Check name uniqueness (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[WORKFLOWS_COLLECTION].values():
        if existing.get("name", "").lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "tier": data.tier,
        "category": data.category,
        "status": "not_started",
        "priority": data.priority,
        "progress": 0,
        "angular_screens": data.angular_screens,
        "react_screens": 0,
        "assignee": data.assignee,
        "created_at": now,
        "updated_at": now,
    }
    store[WORKFLOWS_COLLECTION][record_id] = record
    return record


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store[WORKFLOWS_COLLECTION].get(workflow_id)


def get_workflows(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    tier: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[WORKFLOWS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by tier
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "progress":
        items.sort(key=lambda i: i.get("progress", 0), reverse=reverse)
    elif sort_by == "priority":
        items.sort(key=lambda i: i.get("priority", 50), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdate) -> Optional[dict]:
    record = store[WORKFLOWS_COLLECTION].get(workflow_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    # Name is immutable after creation - remove if present
    update_data.pop("name", None)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store[WORKFLOWS_COLLECTION]:
        return False
    
    # Set linked defects' workflow_id to NULL (cascade behavior)
    for defect in store[DEFECTS_COLLECTION].values():
        if defect.get("workflow_id") == workflow_id:
            defect["workflow_id"] = None
            defect["workflow_name"] = None
    
    del store[WORKFLOWS_COLLECTION][workflow_id]
    return True


# --- Component Functions ---

def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check name uniqueness (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[COMPONENTS_COLLECTION].values():
        if existing.get("name", "").lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "type": data.type,
        "status": "draft",
        "props_schema": data.props_schema,
        "usage_example": data.usage_example,
        "figma_link": data.figma_link,
        "usage_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[COMPONENTS_COLLECTION].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by type
    if component_type:
        items = [i for i in items if i.get("type") == component_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# --- Defect Functions ---

def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[DEFECTS_COLLECTION])
    return f"DEF-{count + 1:03d}"


def _get_workflow_name(store: dict[str, Any], workflow_id: Optional[str]) -> Optional[str]:
    if not workflow_id:
        return None
    workflow = store[WORKFLOWS_COLLECTION].get(workflow_id)
    return workflow.get("name") if workflow else None


def create_defect(store: dict[str, Any], data: DefectCreate) -> Union[dict, str]:
    # Validate workflow_id if provided
    if data.workflow_id:
        if data.workflow_id not in store[WORKFLOWS_COLLECTION]:
            return "workflow_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    workflow_name = _get_workflow_name(store, data.workflow_id)
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "workflow_id": data.workflow_id,
        "workflow_name": workflow_name,
        "steps_to_reproduce": data.steps_to_reproduce,
        "expected_behavior": data.expected_behavior,
        "actual_behavior": data.actual_behavior,
        "resolution": None,
        "assignee": data.assignee,
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS_COLLECTION][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[DEFECTS_COLLECTION].get(defect_id)
    if defect:
        # Update workflow_name in case it changed
        defect["workflow_name"] = _get_workflow_name(store, defect.get("workflow_id"))
    return defect


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    workflow_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DEFECTS_COLLECTION].values())
    
    # Update workflow_name for each defect
    for item in items:
        item["workflow_name"] = _get_workflow_name(store, item.get("workflow_id"))
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by workflow_id
    if workflow_id:
        items = [i for i in items if i.get("workflow_id") == workflow_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "severity":
        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        items.sort(key=lambda i: severity_order.get(i.get("severity", "low"), 4), reverse=reverse)
    elif sort_by == "status":
        status_order = {"open": 0, "in_progress": 1, "resolved": 2, "verified": 3, "closed": 4}
        items.sort(key=lambda i: status_order.get(i.get("status", "open"), 5), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Union[Optional[dict], str]:
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate workflow_id if being updated
    if "workflow_id" in update_data and update_data["workflow_id"]:
        if update_data["workflow_id"] not in store[WORKFLOWS_COLLECTION]:
            return "workflow_not_found"
    
    # defect_number is immutable - remove if present
    update_data.pop("defect_number", None)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Update workflow_name
    record["workflow_name"] = _get_workflow_name(store, record.get("workflow_id"))
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[DEFECTS_COLLECTION]:
        return False
    del store[DEFECTS_COLLECTION][defect_id]
    return True


# --- Dashboard Functions ---

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    workflows = list(store[WORKFLOWS_COLLECTION].values())
    components = list(store[COMPONENTS_COLLECTION].values())
    defects = list(store[DEFECTS_COLLECTION].values())
    
    total_workflows = len(workflows)
    completed_workflows = sum(1 for w in workflows if w.get("status") == "completed")
    in_progress_workflows = sum(1 for w in workflows if w.get("status") == "in_progress")
    blocked_workflows = sum(1 for w in workflows if w.get("status") == "blocked")
    
    # Calculate overall progress
    if total_workflows > 0:
        overall_progress = sum(w.get("progress", 0) for w in workflows) // total_workflows
    else:
        overall_progress = 0
    
    # Calculate tier-specific progress
    tier1_workflows = [w for w in workflows if w.get("tier") == "tier_1"]
    tier2_workflows = [w for w in workflows if w.get("tier") == "tier_2"]
    tier3_workflows = [w for w in workflows if w.get("tier") == "tier_3"]
    
    tier1_progress = (sum(w.get("progress", 0) for w in tier1_workflows) // len(tier1_workflows)) if tier1_workflows else 0
    tier2_progress = (sum(w.get("progress", 0) for w in tier2_workflows) // len(tier2_workflows)) if tier2_workflows else 0
    tier3_progress = (sum(w.get("progress", 0) for w in tier3_workflows) // len(tier3_workflows)) if tier3_workflows else 0
    
    total_components = len(components)
    published_components = sum(1 for c in components if c.get("status") == "published")
    
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical" and d.get("status") not in ["resolved", "verified", "closed"])
    
    return {
        "total_workflows": total_workflows,
        "completed_workflows": completed_workflows,
        "in_progress_workflows": in_progress_workflows,
        "blocked_workflows": blocked_workflows,
        "overall_progress": overall_progress,
        "total_components": total_components,
        "published_components": published_components,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "tier1_progress": tier1_progress,
        "tier2_progress": tier2_progress,
        "tier3_progress": tier3_progress,
    }


# --- Seed Data ---

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[WORKFLOWS_COLLECTION]:
        return  # Already seeded
    
    # Create sample workflows
    from src.schemas import WorkflowCreate, ComponentCreate, DefectCreate
    
    workflow1 = create_workflow(store, WorkflowCreate(
        name="User Authentication Flow",
        description="Migration of login, logout, and password reset functionality",
        tier="tier_1",
        category="authentication",
        priority=95,
        angular_screens=8,
        assignee="John Smith"
    ))
    
    workflow2 = create_workflow(store, WorkflowCreate(
        name="Main Dashboard",
        description="Dashboard overview with key metrics and charts",
        tier="tier_1",
        category="dashboard",
        priority=90,
        angular_screens=5,
        assignee="Jane Doe"
    ))
    
    workflow3 = create_workflow(store, WorkflowCreate(
        name="Transaction History",
        description="List and details of all user transactions",
        tier="tier_2",
        category="transactions",
        priority=75,
        angular_screens=12,
        assignee="Bob Wilson"
    ))
    
    workflow4 = create_workflow(store, WorkflowCreate(
        name="Advanced Search",
        description="Global search with filters and saved searches",
        tier="tier_2",
        category="search",
        priority=70,
        angular_screens=6,
        assignee="Alice Johnson"
    ))
    
    workflow5 = create_workflow(store, WorkflowCreate(
        name="Monthly Reports",
        description="Generate and export monthly reports",
        tier="tier_3",
        category="reporting",
        priority=50,
        angular_screens=4,
    ))
    
    # Update some workflows to have progress
    if workflow1:
        update_workflow(store, workflow1["id"], WorkflowUpdate(status="in_progress", progress=65, react_screens=5))
    if workflow2:
        update_workflow(store, workflow2["id"], WorkflowUpdate(status="testing", progress=90, react_screens=5))
    if workflow3:
        update_workflow(store, workflow3["id"], WorkflowUpdate(status="in_progress", progress=30, react_screens=4))
    
    # Create sample components
    create_component(store, ComponentCreate(
        name="Button",
        description="Primary button component with multiple variants",
        type="atom",
        props_schema='{"variant": "primary|secondary|danger", "size": "sm|md|lg", "disabled": "boolean"}',
        usage_example='<Button variant="primary" size="md">Click me</Button>',
        figma_link="https://figma.com/file/xxx/button"
    ))
    
    create_component(store, ComponentCreate(
        name="SearchInput",
        description="Search input with debounce and clear functionality",
        type="molecule",
        props_schema='{"placeholder": "string", "onSearch": "function", "debounceMs": "number"}',
        usage_example='<SearchInput placeholder="Search..." onSearch={handleSearch} />',
        figma_link="https://figma.com/file/xxx/search-input"
    ))
    
    create_component(store, ComponentCreate(
        name="DataTable",
        description="Sortable and paginated data table",
        type="organism",
        props_schema='{"columns": "Column[]", "data": "any[]", "onSort": "function", "pageSize": "number"}',
        usage_example='<DataTable columns={cols} data={rows} pageSize={20} />',
        figma_link="https://figma.com/file/xxx/data-table"
    ))
    
    create_component(store, ComponentCreate(
        name="DashboardLayout",
        description="Main dashboard layout with sidebar and header",
        type="template",
        props_schema='{"sidebar": "ReactNode", "header": "ReactNode", "children": "ReactNode"}',
        usage_example='<DashboardLayout sidebar={<Sidebar />} header={<Header />}>{content}</DashboardLayout>',
    ))
    
    # Update some components
    components = list(store[COMPONENTS_COLLECTION].values())
    if len(components) >= 2:
        update_component(store, components[0]["id"], ComponentUpdate(status="published", usage_count=45))
        update_component(store, components[1]["id"], ComponentUpdate(status="published", usage_count=23))
        update_component(store, components[2]["id"], ComponentUpdate(status="review", usage_count=8))
    
    # Create sample defects
    if workflow1:
        create_defect(store, DefectCreate(
            title="Login button not responsive on mobile",
            description="The login button does not respond to taps on iOS Safari",
            severity="high",
            workflow_id=workflow1["id"],
            steps_to_reproduce="1. Open app on iOS Safari\n2. Navigate to login page\n3. Tap login button",
            expected_behavior="Button should trigger login flow",
            actual_behavior="Nothing happens on tap",
            assignee="John Smith"
        ))
    
    if workflow2:
        create_defect(store, DefectCreate(
            title="Chart data not loading",
            description="Dashboard charts show loading spinner indefinitely",
            severity="critical",
            workflow_id=workflow2["id"],
            steps_to_reproduce="1. Navigate to dashboard\n2. Wait for charts to load",
            expected_behavior="Charts should display data within 3 seconds",
            actual_behavior="Loading spinner shows forever",
            assignee="Jane Doe"
        ))
    
    create_defect(store, DefectCreate(
        title="Styling inconsistency in headers",
        description="H2 headers have different font weights across pages",
        severity="low",
        steps_to_reproduce="1. Compare headers on different pages",
        expected_behavior="All H2 headers should have font-weight: 600",
        actual_behavior="Some pages have font-weight: 500",
    ))
    
    if workflow3:
        create_defect(store, DefectCreate(
            title="Transaction filter not persisting",
            description="Selected filters reset when navigating back to transaction list",
            severity="medium",
            workflow_id=workflow3["id"],
            steps_to_reproduce="1. Set filters\n2. Click on a transaction\n3. Go back",
            expected_behavior="Filters should be preserved",
            actual_behavior="Filters are reset to default",
            assignee="Bob Wilson"
        ))