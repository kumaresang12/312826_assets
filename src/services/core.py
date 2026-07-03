import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from src.schemas import ProjectCreate, ProjectUpdate, ComponentCreate, ComponentUpdate, TeamCreate, TeamUpdate
from src.database import get_store

_PROJECTS_COLLECTION = "projects"
_COMPONENTS_COLLECTION = "components"
_TEAMS_COLLECTION = "teams"

# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_count": 0,
        "completion_percentage": Decimal("0.0"),
        "created_at": now,
        "updated_at": now,
    }
    # Convert date to string for JSON serialization
    if record.get("start_date"):
        record["start_date"] = record["start_date"].isoformat()
    if record.get("end_date"):
        record["end_date"] = record["end_date"].isoformat()
    
    store[_PROJECTS_COLLECTION][record_id] = record
    return record

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if project:
        # Recalculate computed fields
        project = _compute_project_fields(store, project.copy())
    return project

def get_projects(store: dict[str, Any], status: str = None, phase: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROJECTS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    # Compute fields for each project
    items = [_compute_project_fields(store, item) for item in items]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[_PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Convert dates to strings
    if "start_date" in update_data and update_data["start_date"]:
        update_data["start_date"] = update_data["start_date"].isoformat()
    if "end_date" in update_data and update_data["end_date"]:
        update_data["end_date"] = update_data["end_date"].isoformat()
    
    # Phase and created_at are immutable - remove them if present
    update_data.pop("phase", None)
    update_data.pop("created_at", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate computed fields
    record = _compute_project_fields(store, record)
    return record

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS_COLLECTION]:
        return False
    
    # Delete all components in this project
    components_to_delete = [
        comp_id for comp_id, comp in store[_COMPONENTS_COLLECTION].items()
        if comp.get("project_id") == project_id
    ]
    for comp_id in components_to_delete:
        delete_component(store, comp_id)
    
    del store[_PROJECTS_COLLECTION][project_id]
    return True

def _compute_project_fields(store: dict[str, Any], project: dict) -> dict:
    """Compute component_count and completion_percentage for a project"""
    project_id = project["id"]
    components = [comp for comp in store[_COMPONENTS_COLLECTION].values() 
                 if comp.get("project_id") == project_id]
    
    project["component_count"] = len(components)
    
    if len(components) > 0:
        completed = sum(1 for comp in components if comp.get("status") == "completed")
        project["completion_percentage"] = Decimal(str(round((completed / len(components)) * 100, 2)))
    else:
        project["completion_percentage"] = Decimal("0.0")
    
    return project

# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS_COLLECTION][record_id] = record
    return record

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS_COLLECTION].get(component_id)

def get_components(store: dict[str, Any], project_id: str = None, status: str = None,
                  complexity: str = None, assignee: str = None, search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())
    
    # Apply filters
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("path", "")).lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "components": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # project_id and created_at are immutable
    update_data.pop("project_id", None)
    update_data.pop("created_at", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS_COLLECTION]:
        return False
    
    # Remove from other components' dependencies
    for comp in store[_COMPONENTS_COLLECTION].values():
        if "dependencies" in comp and component_id in comp["dependencies"]:
            comp["dependencies"].remove(component_id)
    
    del store[_COMPONENTS_COLLECTION][component_id]
    return True

# Team functions
def create_team(store: dict[str, Any], data: TeamCreate) -> dict:
    # Check name uniqueness
    for team in store[_TEAMS_COLLECTION].values():
        if team.get("name") == data.name:
            raise ValueError("Team name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "utilization": Decimal("0.0"),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAMS_COLLECTION][record_id] = record
    return record

def get_team(store: dict[str, Any], team_id: str) -> Optional[dict]:
    team = store[_TEAMS_COLLECTION].get(team_id)
    if team:
        team = _compute_team_fields(store, team.copy())
    return team

def get_teams(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TEAMS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("lead", "")).lower() or
                any(search_lower in str(member).lower() for member in i.get("members", []))]
    
    # Compute fields for each team
    items = [_compute_team_fields(store, item) for item in items]
    
    # Sort by name asc
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "teams": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_team(store: dict[str, Any], team_id: str, data: TeamUpdate) -> Optional[dict]:
    record = store[_TEAMS_COLLECTION].get(team_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        for tid, team in store[_TEAMS_COLLECTION].items():
            if tid != team_id and team.get("name") == update_data["name"]:
                raise ValueError("Team name must be unique")
    
    # created_at is immutable
    update_data.pop("created_at", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate utilization
    record = _compute_team_fields(store, record)
    return record

def delete_team(store: dict[str, Any], team_id: str) -> bool:
    if team_id not in store[_TEAMS_COLLECTION]:
        return False
    
    team = store[_TEAMS_COLLECTION][team_id]
    team_members = team.get("members", [])
    team_members.append(team.get("lead", ""))
    
    # Set assignee=null for components assigned to team members
    for comp in store[_COMPONENTS_COLLECTION].values():
        if comp.get("assignee") in team_members:
            comp["assignee"] = None
    
    del store[_TEAMS_COLLECTION][team_id]
    return True

def _compute_team_fields(store: dict[str, Any], team: dict) -> dict:
    """Compute utilization for a team"""
    team_members = team.get("members", [])
    team_members.append(team.get("lead", ""))
    
    # Sum actual_hours from components assigned to team members
    total_actual_hours = 0
    for comp in store[_COMPONENTS_COLLECTION].values():
        if comp.get("assignee") in team_members and comp.get("actual_hours"):
            total_actual_hours += comp["actual_hours"]
    
    capacity = team.get("capacity_hours", 1)
    utilization = min(100.0, (total_actual_hours / capacity) * 100)
    team["utilization"] = Decimal(str(round(utilization, 2)))
    
    return team

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS_COLLECTION].values())
    projects = list(store[_PROJECTS_COLLECTION].values())
    
    total_components = len(components)
    completed_components = sum(1 for comp in components if comp.get("status") == "completed")
    in_progress_components = sum(1 for comp in components if comp.get("status") == "in_progress")
    blocked_components = sum(1 for comp in components if comp.get("status") == "blocked")
    
    active_projects = sum(1 for proj in projects if proj.get("status") in ["planning", "in_progress"])
    
    completion_percentage = Decimal("0.0")
    if total_components > 0:
        completion_percentage = Decimal(str(round((completed_components / total_components) * 100, 2)))
    
    # Find most common phase
    phases = [proj.get("phase", "0") for proj in projects if proj.get("status") != "completed"]
    current_phase = max(set(phases) if phases else ["0"], key=phases.count if phases else lambda x: 0)
    
    # Estimate weeks remaining (simple calculation)
    weeks_remaining = max(0, int((total_components - completed_components) / 5))  # Assume 5 components per week
    
    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "blocked_components": blocked_components,
        "active_projects": active_projects,
        "completion_percentage": completion_percentage,
        "current_phase": current_phase,
        "weeks_remaining": weeks_remaining
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed projects
    if not store[_PROJECTS_COLLECTION]:
        from datetime import date, timedelta
        
        today = date.today()
        
        projects = [
            {
                "name": "Customer Portal Migration",
                "description": "Migrate customer-facing portal from Angular to React",
                "phase": "2",
                "status": "in_progress",
                "start_date": today - timedelta(days=30),
                "end_date": today + timedelta(days=90),
                "budget": Decimal("150000.00"),
                "team_size": 8
            },
            {
                "name": "Admin Dashboard Rewrite",
                "description": "Complete rewrite of admin dashboard using React and TypeScript",
                "phase": "1a",
                "status": "planning",
                "start_date": today + timedelta(days=14),
                "end_date": today + timedelta(days=120),
                "budget": Decimal("200000.00"),
                "team_size": 6
            },
            {
                "name": "Mobile App Components",
                "description": "Migrate mobile-responsive components to React Native Web",
                "phase": "3",
                "status": "in_progress",
                "start_date": today - timedelta(days=45),
                "end_date": today + timedelta(days=60),
                "budget": Decimal("75000.00"),
                "team_size": 4
            },
            {
                "name": "Legacy Forms Migration",
                "description": "Convert legacy Angular forms to React Hook Form",
                "phase": "1b",
                "status": "completed",
                "start_date": today - timedelta(days=90),
                "end_date": today - timedelta(days=15),
                "budget": Decimal("50000.00"),
                "team_size": 3
            }
        ]
        
        project_ids = []
        for proj_data in projects:
            from src.schemas import ProjectCreate
            project = create_project(store, ProjectCreate(**proj_data))
            project_ids.append(project["id"])
    
    # Seed teams
    if not store[_TEAMS_COLLECTION]:
        teams = [
            {
                "name": "Frontend Core Team",
                "lead": "Sarah Johnson",
                "members": ["Mike Chen", "Lisa Rodriguez", "James Wilson"],
                "skills": ["React", "TypeScript", "Angular", "CSS", "JavaScript"],
                "capacity_hours": 160
            },
            {
                "name": "Migration Specialists",
                "lead": "David Kumar",
                "members": ["Emily Davis", "Robert Taylor"],
                "skills": ["Angular", "React", "Migration Tools", "Testing"],
                "capacity_hours": 120
            },
            {
                "name": "UI/UX Development",
                "lead": "Amanda Foster",
                "members": ["Chris Martinez", "Jessica Brown"],
                "skills": ["React", "SCSS", "Design Systems", "Accessibility"],
                "capacity_hours": 100
            }
        ]
        
        for team_data in teams:
            from src.schemas import TeamCreate
            create_team(store, TeamCreate(**team_data))
    
    # Seed components
    if not store[_COMPONENTS_COLLECTION]:
        project_ids = list(store[_PROJECTS_COLLECTION].keys())
        if project_ids:
            components = [
                {
                    "project_id": project_ids[0],
                    "name": "UserProfile",
                    "path": "src/components/user/UserProfile.tsx",
                    "status": "completed",
                    "complexity": "medium",
                    "estimated_hours": 16,
                    "assignee": "Mike Chen",
                    "notes": "Migrated with full test coverage",
                    "dependencies": [],
                    "actual_hours": 18,
                    "test_coverage": Decimal("95.0")
                },
                {
                    "project_id": project_ids[0],
                    "name": "OrderHistory",
                    "path": "src/components/orders/OrderHistory.tsx",
                    "status": "in_progress",
                    "complexity": "high",
                    "estimated_hours": 24,
                    "assignee": "Lisa Rodriguez",
                    "notes": "Complex data table with filtering",
                    "dependencies": [],
                    "actual_hours": 12,
                    "test_coverage": None
                },
                {
                    "project_id": project_ids[0],
                    "name": "PaymentForm",
                    "path": "src/components/payment/PaymentForm.tsx",
                    "status": "not_started",
                    "complexity": "high",
                    "estimated_hours": 32,
                    "assignee": None,
                    "notes": "Requires security review",
                    "dependencies": []
                },
                {
                    "project_id": project_ids[1],
                    "name": "Dashboard",
                    "path": "src/components/admin/Dashboard.tsx",
                    "status": "blocked",
                    "complexity": "high",
                    "estimated_hours": 40,
                    "assignee": "David Kumar",
                    "notes": "Waiting for API specifications",
                    "dependencies": []
                },
                {
                    "project_id": project_ids[2],
                    "name": "MobileNavigation",
                    "path": "src/components/nav/MobileNavigation.tsx",
                    "status": "testing",
                    "complexity": "medium",
                    "estimated_hours": 20,
                    "assignee": "Emily Davis",
                    "notes": "Testing responsive behavior",
                    "dependencies": [],
                    "actual_hours": 22,
                    "test_coverage": Decimal("88.0")
                }
            ]
            
            for comp_data in components:
                from src.schemas import ComponentCreate
                create_component(store, ComponentCreate(**comp_data))