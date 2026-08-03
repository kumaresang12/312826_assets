import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    DefectCreate, DefectUpdate,
)
from src.database import get_store

_COMPONENTS = "components"
_TEAM_MEMBERS = "team_members"
_DEFECTS = "defects"


# Helper functions
def _get_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    if not member_id:
        return None
    member = store[_TEAM_MEMBERS].get(member_id)
    return member["name"] if member else None


def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


def _count_components_assigned(store: dict[str, Any], member_id: str) -> int:
    return sum(
        1 for c in store[_COMPONENTS].values()
        if c.get("assigned_to") == member_id
    )


def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def _check_component_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    for comp_id, comp in store[_COMPONENTS].items():
        if comp["name"].lower() == name.lower() and comp_id != exclude_id:
            return False
    return True


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for member_id, member in store[_TEAM_MEMBERS].items():
        if member["email"].lower() == email.lower() and member_id != exclude_id:
            return False
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    if not _check_component_name_unique(store, data.name):
        return {"error": True, "status_code": 400, "message": "Component name must be unique"}
    
    if data.assigned_to:
        if data.assigned_to not in store[_TEAM_MEMBERS]:
            return {"error": True, "status_code": 404, "message": "Assigned team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    
    result = {**record}
    result["assigned_member_name"] = _get_member_name(store, record.get("assigned_to"))
    return result


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    priority_order = {"P0": 0, "P1": 1, "P2": 2, "P3": 3, "P4": 4}
    
    reverse = (order == "desc")
    if sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority", "P4"), 99), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    results = []
    for item in paginated:
        result = {**item}
        result["assigned_member_name"] = _get_member_name(store, item.get("assigned_to"))
        results.append(result)
    
    return {
        "items": results,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    result = {**record}
    result["assigned_member_name"] = _get_member_name(store, record.get("assigned_to"))
    return result


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"]:
        if not _check_component_name_unique(store, update_data["name"], component_id):
            return {"error": True, "status_code": 400, "message": "Component name must be unique"}
    
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[_TEAM_MEMBERS]:
            return {"error": True, "status_code": 404, "message": "Assigned team member not found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = {**record}
    result["assigned_member_name"] = _get_member_name(store, record.get("assigned_to"))
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    defects_to_delete = [
        d_id for d_id, d in store[_DEFECTS].items()
        if d.get("component_id") == component_id
    ]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    del store[_COMPONENTS][component_id]
    return True


# TeamMember Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    if not _check_email_unique(store, data.email):
        return {"error": True, "status_code": 400, "message": "Email must be unique"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    
    result = {**record}
    result["components_assigned"] = 0
    return result


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEAM_MEMBERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    items.sort(key=lambda i: i.get("name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    results = []
    for item in paginated:
        result = {**item}
        result["components_assigned"] = _count_components_assigned(store, item["id"])
        results.append(result)
    
    return {
        "items": results,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    result = {**record}
    result["components_assigned"] = _count_components_assigned(store, member_id)
    return result


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"]:
        if not _check_email_unique(store, update_data["email"], member_id):
            return {"error": True, "status_code": 400, "message": "Email must be unique"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = {**record}
    result["components_assigned"] = _count_components_assigned(store, member_id)
    return result


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    for comp in store[_COMPONENTS].values():
        if comp.get("assigned_to") == member_id:
            comp["assigned_to"] = None
            comp["updated_at"] = datetime.utcnow()
    
    del store[_TEAM_MEMBERS][member_id]
    return True


# Defect Functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return {"error": True, "status_code": 404, "message": "Component not found"}
    
    if component.get("status") == "pending":
        return {"error": True, "status_code": 400, "message": "Cannot create defect for a component with status pending"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    
    result = {**record}
    result["component_name"] = _get_component_name(store, record["component_id"])
    return result


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DEFECTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    severity_order = {"critical": 0, "major": 1, "minor": 2, "trivial": 3}
    
    reverse = (order == "desc")
    if sort_by == "severity":
        items.sort(key=lambda i: severity_order.get(i.get("severity", "trivial"), 99), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    results = []
    for item in paginated:
        result = {**item}
        result["component_name"] = _get_component_name(store, item.get("component_id"))
        results.append(result)
    
    return {
        "items": results,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    result = {**record}
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    return result


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return {"error": True, "status_code": 404, "message": "Component not found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = {**record}
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    return result


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    
    total_components = len(components)
    components_migrated = sum(1 for c in components if c.get("status") in ["migrated", "deployed"])
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_pending = sum(1 for c in components if c.get("status") == "pending")
    
    migration_percentage = (components_migrated / total_components * 100) if total_components > 0 else 0.0
    
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")
    
    test_coverages = [
        c.get("test_coverage") for c in components
        if c.get("test_coverage") is not None
    ]
    average_test_coverage = (sum(test_coverages) / len(test_coverages)) if test_coverages else None
    
    total_estimated_hours = sum(c.get("estimated_hours", 0) for c in components)
    total_actual_hours = sum(c.get("actual_hours", 0) or 0 for c in components)
    
    return {
        "total_components": total_components,
        "components_migrated": components_migrated,
        "components_in_progress": components_in_progress,
        "components_pending": components_pending,
        "migration_percentage": round(migration_percentage, 2),
        "total_defects": total_defects,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "average_test_coverage": round(average_test_coverage, 2) if average_test_coverage is not None else None,
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_TEAM_MEMBERS]:
        return
    
    member1_id = str(uuid.uuid4())
    member2_id = str(uuid.uuid4())
    member3_id = str(uuid.uuid4())
    member4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_TEAM_MEMBERS][member1_id] = {
        "id": member1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "role": "tech_lead",
        "skills": "React, TypeScript, Angular, Architecture Design",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "Marcus Johnson",
        "email": "marcus.johnson@company.com",
        "role": "react_expert",
        "skills": "React, Redux, Testing Library, Performance Optimization",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Emily Rodriguez",
        "email": "emily.rodriguez@company.com",
        "role": "junior_developer",
        "skills": "React, JavaScript, CSS, HTML",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member4_id] = {
        "id": member4_id,
        "name": "David Kim",
        "email": "david.kim@company.com",
        "role": "qa_engineer",
        "skills": "Test Automation, Cypress, Jest, Performance Testing",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    comp1_id = str(uuid.uuid4())
    comp2_id = str(uuid.uuid4())
    comp3_id = str(uuid.uuid4())
    comp4_id = str(uuid.uuid4())
    comp5_id = str(uuid.uuid4())
    
    store[_COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "UserDashboard",
        "description": "Main user dashboard component with analytics widgets and data visualization",
        "priority": "P0",
        "status": "in_progress",
        "complexity": "high",
        "estimated_hours": 40,
        "actual_hours": 25,
        "test_coverage": None,
        "assigned_to": member2_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "NavigationMenu",
        "description": "Primary navigation menu with responsive design and accessibility features",
        "priority": "P1",
        "status": "migrated",
        "complexity": "medium",
        "estimated_hours": 24,
        "actual_hours": 28,
        "test_coverage": 85.5,
        "assigned_to": member3_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "DataTable",
        "description": "Reusable data table component with sorting, filtering, and pagination",
        "priority": "P0",
        "status": "testing",
        "complexity": "high",
        "estimated_hours": 32,
        "actual_hours": 35,
        "test_coverage": 92.0,
        "assigned_to": member2_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "FormBuilder",
        "description": "Dynamic form builder with validation and custom field types",
        "priority": "P2",
        "status": "pending",
        "complexity": "high",
        "estimated_hours": 48,
        "actual_hours": None,
        "test_coverage": None,
        "assigned_to": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp5_id] = {
        "id": comp5_id,
        "name": "NotificationCenter",
        "description": "Notification center with real-time updates and user preferences",
        "priority": "P1",
        "status": "deployed",
        "complexity": "medium",
        "estimated_hours": 20,
        "actual_hours": 18,
        "test_coverage": 88.0,
        "assigned_to": member1_id,
        "created_at": now,
        "updated_at": now,
    }
    
    defect1_id = str(uuid.uuid4())
    defect2_id = str(uuid.uuid4())
    defect3_id = str(uuid.uuid4())
    
    store[_DEFECTS][defect1_id] = {
        "id": defect1_id,
        "defect_number": "DEF-001",
        "title": "DataTable sorting not working for date columns",
        "description": "When clicking on date column headers, the sorting does not properly order the dates chronologically. Dates appear to be sorted as strings instead of date objects.",
        "severity": "major",
        "status": "in_progress",
        "component_id": comp3_id,
        "reported_by": "David Kim",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DEFECTS][defect2_id] = {
        "id": defect2_id,
        "defect_number": "DEF-002",
        "title": "NavigationMenu dropdown not closing on outside click",
        "description": "The dropdown submenu in the navigation menu does not close when clicking outside of it. Users have to click on another menu item to close it.",
        "severity": "minor",
        "status": "resolved",
        "component_id": comp2_id,
        "reported_by": "Emily Rodriguez",
        "resolution_notes": "Added click outside handler using useRef and useEffect hooks",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DEFECTS][defect3_id] = {
        "id": defect3_id,
        "defect_number": "DEF-003",
        "title": "NotificationCenter memory leak on unmount",
        "description": "The NotificationCenter component has a memory leak where WebSocket connections are not properly closed when the component unmounts, causing performance degradation over time.",
        "severity": "critical",
        "status": "open",
        "component_id": comp5_id,
        "reported_by": "Sarah Chen",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }