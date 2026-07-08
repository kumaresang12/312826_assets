import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from fastapi import HTTPException
from src.schemas import (
    ProjectRequest, ProjectUpdate,
    ComponentRequest, ComponentUpdate,
    TeamMemberRequest, TeamMemberUpdate
)
from src.database import get_store

# Collection names
PROJECTS_COLLECTION = "projects"
COMPONENTS_COLLECTION = "components"
TEAM_MEMBERS_COLLECTION = "team_members"

# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberRequest) -> dict:
    # Check email uniqueness
    for member in store[TEAM_MEMBERS_COLLECTION].values():
        if member["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    member_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    member = {
        "id": member_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "is_active": data.is_active,
        "hourly_rate": float(data.hourly_rate) if data.hourly_rate else None,
        "skills": data.skills or [],
        "assigned_components_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEAM_MEMBERS_COLLECTION][member_id] = member
    return member

def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not member:
        return None
    
    # Calculate assigned components count
    assigned_count = sum(1 for comp in store[COMPONENTS_COLLECTION].values() 
                        if comp.get("assigned_to") == member_id)
    member = member.copy()
    member["assigned_components_count"] = assigned_count
    
    return member

def get_team_members(store: dict[str, Any], role: str = None, is_active: bool = None, search: str = None) -> List[dict]:
    members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Filter by role
    if role:
        members = [m for m in members if m.get("role") == role]
    
    # Filter by is_active
    if is_active is not None:
        members = [m for m in members if m.get("is_active") == is_active]
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        members = [m for m in members if 
                  search_lower in m.get("name", "").lower() or 
                  search_lower in m.get("email", "").lower()]
    
    # Add assigned components count for each member
    for member in members:
        assigned_count = sum(1 for comp in store[COMPONENTS_COLLECTION].values() 
                           if comp.get("assigned_to") == member["id"])
        member["assigned_components_count"] = assigned_count
    
    return members

def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberRequest) -> Optional[dict]:
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not member:
        return None
    
    # Check email uniqueness if email is being changed
    if data.email != member["email"]:
        for other_member in store[TEAM_MEMBERS_COLLECTION].values():
            if other_member["id"] != member_id and other_member["email"] == data.email:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    member.update({
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "is_active": data.is_active,
        "hourly_rate": float(data.hourly_rate) if data.hourly_rate else None,
        "skills": data.skills or [],
        "updated_at": datetime.utcnow(),
    })
    
    # Calculate assigned components count
    assigned_count = sum(1 for comp in store[COMPONENTS_COLLECTION].values() 
                        if comp.get("assigned_to") == member_id)
    member["assigned_components_count"] = assigned_count
    
    return member

def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set assigned components to None
    for component in store[COMPONENTS_COLLECTION].values():
        if component.get("assigned_to") == member_id:
            component["assigned_to"] = None
            component["updated_at"] = datetime.utcnow()
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True

# Project functions
def create_project(store: dict[str, Any], data: ProjectRequest) -> dict:
    # Validate PM exists if provided
    if data.pm_id and data.pm_id not in store[TEAM_MEMBERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project manager not found")
    
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "target_completion_date": data.target_completion_date.isoformat(),
        "budget": float(data.budget),
        "status": data.status,
        "priority": data.priority,
        "pm_id": data.pm_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[PROJECTS_COLLECTION][project_id] = project
    return _enrich_project(store, project)

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    
    return _enrich_project(store, project)

def get_projects(store: dict[str, Any], status: str = None, priority: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    projects = list(store[PROJECTS_COLLECTION].values())
    
    # Filter by status
    if status:
        projects = [p for p in projects if p.get("status") == status]
    
    # Filter by priority
    if priority:
        projects = [p for p in projects if p.get("priority") == priority]
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if 
                   search_lower in p.get("name", "").lower() or 
                   search_lower in p.get("description", "").lower()]
    
    # Sort by created_at desc
    projects.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=True)
    
    # Enrich with computed fields
    enriched_projects = [_enrich_project(store, p) for p in projects]
    
    # Paginate
    total = len(enriched_projects)
    start = (page - 1) * page_size
    paginated = enriched_projects[start:start + page_size]
    
    return {
        "projects": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_project(store: dict[str, Any], project_id: str, data: ProjectRequest) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    
    # Validate PM exists if provided
    if data.pm_id and data.pm_id not in store[TEAM_MEMBERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project manager not found")
    
    # Update fields
    project.update({
        "name": data.name,
        "description": data.description,
        "target_completion_date": data.target_completion_date.isoformat(),
        "budget": float(data.budget),
        "status": data.status,
        "priority": data.priority,
        "pm_id": data.pm_id,
        "updated_at": datetime.utcnow(),
    })
    
    return _enrich_project(store, project)

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Delete all associated components
    components_to_delete = [comp_id for comp_id, comp in store[COMPONENTS_COLLECTION].items() 
                           if comp.get("project_id") == project_id]
    for comp_id in components_to_delete:
        del store[COMPONENTS_COLLECTION][comp_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True

def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to a project"""
    project = project.copy()
    
    # Add PM name
    pm_name = None
    if project.get("pm_id"):
        pm = store[TEAM_MEMBERS_COLLECTION].get(project["pm_id"])
        if pm:
            pm_name = pm["name"]
    project["pm_name"] = pm_name
    
    # Count components
    project_components = [c for c in store[COMPONENTS_COLLECTION].values() 
                         if c.get("project_id") == project["id"]]
    component_count = len(project_components)
    completed_components = sum(1 for c in project_components if c.get("status") == "completed")
    
    project["component_count"] = component_count
    project["completed_components"] = completed_components
    project["progress_percentage"] = int((completed_components / component_count * 100)) if component_count > 0 else 0
    
    return project

# Component functions
def create_component(store: dict[str, Any], data: ComponentRequest) -> dict:
    # Validate project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee exists if provided
    if data.assigned_to and data.assigned_to not in store[TEAM_MEMBERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    component_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    component = {
        "id": component_id,
        "project_id": data.project_id,
        "name": data.name,
        "description": data.description,
        "component_type": data.component_type,
        "priority": data.priority,
        "status": data.status,
        "assigned_to": data.assigned_to,
        "estimated_hours": data.estimated_hours,
        "actual_hours": data.actual_hours,
        "react_path": data.react_path,
        "angular_path": data.angular_path,
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS_COLLECTION][component_id] = component
    return _enrich_component(store, component)

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return None
    
    return _enrich_component(store, component)

def get_components(store: dict[str, Any], project_id: str = None, status: str = None,
                  priority: int = None, assigned_to: str = None, search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    
    # Filter by project_id
    if project_id:
        components = [c for c in components if c.get("project_id") == project_id]
    
    # Filter by status
    if status:
        components = [c for c in components if c.get("status") == status]
    
    # Filter by priority
    if priority:
        components = [c for c in components if c.get("priority") == priority]
    
    # Filter by assigned_to
    if assigned_to:
        components = [c for c in components if c.get("assigned_to") == assigned_to]
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        components = [c for c in components if 
                     search_lower in c.get("name", "").lower() or 
                     search_lower in (c.get("description") or "").lower()]
    
    # Sort by created_at desc
    components.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    
    # Enrich with computed fields
    enriched_components = [_enrich_component(store, c) for c in components]
    
    # Paginate
    total = len(enriched_components)
    start = (page - 1) * page_size
    paginated = enriched_components[start:start + page_size]
    
    return {
        "components": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_project_components(store: dict[str, Any], project_id: str, status: str = None,
                          priority: int = None, assigned_to: str = None, search: str = None) -> List[dict]:
    components = [c for c in store[COMPONENTS_COLLECTION].values() 
                 if c.get("project_id") == project_id]
    
    # Filter by status
    if status:
        components = [c for c in components if c.get("status") == status]
    
    # Filter by priority
    if priority:
        components = [c for c in components if c.get("priority") == priority]
    
    # Filter by assigned_to
    if assigned_to:
        components = [c for c in components if c.get("assigned_to") == assigned_to]
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        components = [c for c in components if 
                     search_lower in c.get("name", "").lower() or 
                     search_lower in (c.get("description") or "").lower()]
    
    # Sort by priority then created_at
    components.sort(key=lambda c: (c.get("priority", 999), c.get("created_at") or datetime.min))
    
    return [_enrich_component(store, c) for c in components]

def update_component(store: dict[str, Any], component_id: str, data: ComponentRequest) -> Optional[dict]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return None
    
    # Validate project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee exists if provided
    if data.assigned_to and data.assigned_to not in store[TEAM_MEMBERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    # Update fields
    component.update({
        "project_id": data.project_id,
        "name": data.name,
        "description": data.description,
        "component_type": data.component_type,
        "priority": data.priority,
        "status": data.status,
        "assigned_to": data.assigned_to,
        "estimated_hours": data.estimated_hours,
        "actual_hours": data.actual_hours,
        "react_path": data.react_path,
        "angular_path": data.angular_path,
        "updated_at": datetime.utcnow(),
    })
    
    return _enrich_component(store, component)

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True

def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    """Add computed fields to a component"""
    component = component.copy()
    
    # Add project name
    project = store[PROJECTS_COLLECTION].get(component.get("project_id"))
    component["project_name"] = project["name"] if project else "Unknown Project"
    
    # Add assignee name
    assignee_name = None
    if component.get("assigned_to"):
        assignee = store[TEAM_MEMBERS_COLLECTION].get(component["assigned_to"])
        if assignee:
            assignee_name = assignee["name"]
    component["assignee_name"] = assignee_name
    
    return component

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed team members first (needed for project PMs and component assignments)
    if not store[TEAM_MEMBERS_COLLECTION]:
        today = date.today()
        
        # Create team members
        members_data = [
            {
                "name": "Sarah Chen",
                "email": "sarah.chen@company.com",
                "role": "architect",
                "is_active": True,
                "hourly_rate": Decimal("150.00"),
                "skills": ["React", "Angular", "TypeScript", "System Design"]
            },
            {
                "name": "Mike Rodriguez",
                "email": "mike.rodriguez@company.com", 
                "role": "pm",
                "is_active": True,
                "hourly_rate": Decimal("120.00"),
                "skills": ["Project Management", "Agile", "Stakeholder Management"]
            },
            {
                "name": "Emily Johnson",
                "email": "emily.johnson@company.com",
                "role": "lead_engineer",
                "is_active": True,
                "hourly_rate": Decimal("130.00"),
                "skills": ["React", "Angular", "Node.js", "Mentoring"]
            },
            {
                "name": "David Kim",
                "email": "david.kim@company.com",
                "role": "engineer",
                "is_active": True,
                "hourly_rate": Decimal("100.00"),
                "skills": ["React", "JavaScript", "CSS", "Testing"]
            },
            {
                "name": "Lisa Thompson",
                "email": "lisa.thompson@company.com",
                "role": "qa",
                "is_active": False,
                "hourly_rate": Decimal("80.00"),
                "skills": ["Manual Testing", "Automation", "Cypress", "Jest"]
            }
        ]
        
        created_members = []
        for member_data in members_data:
            member = create_team_member(store, TeamMemberRequest(**member_data))
            created_members.append(member)
    
    # Seed projects
    if not store[PROJECTS_COLLECTION]:
        pm_id = None
        architect_id = None
        
        # Find PM and architect IDs
        for member in store[TEAM_MEMBERS_COLLECTION].values():
            if member["role"] == "pm":
                pm_id = member["id"]
            elif member["role"] == "architect":
                architect_id = member["id"]
        
        projects_data = [
            {
                "name": "E-commerce Platform Migration",
                "description": "Migrate the main e-commerce platform from React to Angular, including product catalog, shopping cart, and checkout flows.",
                "target_completion_date": date.today() + timedelta(days=180),
                "budget": Decimal("250000.00"),
                "status": "in_progress",
                "priority": "high",
                "pm_id": pm_id
            },
            {
                "name": "Admin Dashboard Conversion",
                "description": "Convert the legacy React admin dashboard to Angular with improved performance and new features.",
                "target_completion_date": date.today() + timedelta(days=90),
                "budget": Decimal("150000.00"),
                "status": "planning",
                "priority": "medium",
                "pm_id": pm_id
            },
            {
                "name": "Mobile App Integration",
                "description": "Create Angular components that integrate with the existing mobile application APIs.",
                "target_completion_date": date.today() + timedelta(days=120),
                "budget": Decimal("80000.00"),
                "status": "not_started",
                "priority": "low",
                "pm_id": None
            }
        ]
        
        created_projects = []
        for project_data in projects_data:
            project = create_project(store, ProjectRequest(**project_data))
            created_projects.append(project)
    
    # Seed components
    if not store[COMPONENTS_COLLECTION]:
        # Get project and team member IDs
        project_ids = list(store[PROJECTS_COLLECTION].keys())
        engineer_ids = [m["id"] for m in store[TEAM_MEMBERS_COLLECTION].values() 
                       if m["role"] in ["lead_engineer", "engineer"]]
        
        if project_ids and engineer_ids:
            components_data = [
                {
                    "project_id": project_ids[0],
                    "name": "Product Card Component",
                    "description": "Convert React product card to Angular with hover effects and quick actions.",
                    "component_type": "ui_component",
                    "priority": 1,
                    "status": "completed",
                    "assigned_to": engineer_ids[0] if len(engineer_ids) > 0 else None,
                    "estimated_hours": 16,
                    "actual_hours": 14,
                    "react_path": "/src/components/ProductCard.jsx",
                    "angular_path": "/src/app/components/product-card/product-card.component.ts"
                },
                {
                    "project_id": project_ids[0],
                    "name": "Shopping Cart Service",
                    "description": "Migrate cart management logic from React context to Angular service.",
                    "component_type": "service",
                    "priority": 1,
                    "status": "in_progress",
                    "assigned_to": engineer_ids[1] if len(engineer_ids) > 1 else engineer_ids[0],
                    "estimated_hours": 24,
                    "actual_hours": 18,
                    "react_path": "/src/contexts/CartContext.js",
                    "angular_path": "/src/app/services/cart.service.ts"
                },
                {
                    "project_id": project_ids[0],
                    "name": "Checkout Flow Pages",
                    "description": "Convert multi-step checkout process from React to Angular with form validation.",
                    "component_type": "page",
                    "priority": 2,
                    "status": "not_started",
                    "assigned_to": None,
                    "estimated_hours": 40,
                    "actual_hours": None,
                    "react_path": "/src/pages/Checkout/",
                    "angular_path": "/src/app/pages/checkout/"
                },
                {
                    "project_id": project_ids[1],
                    "name": "Data Grid Component",
                    "description": "Replace React data table with Angular Material data grid for admin dashboard.",
                    "component_type": "ui_component",
                    "priority": 1,
                    "status": "testing",
                    "assigned_to": engineer_ids[0] if len(engineer_ids) > 0 else None,
                    "estimated_hours": 32,
                    "actual_hours": 35,
                    "react_path": "/src/components/DataTable.jsx",
                    "angular_path": "/src/app/components/data-grid/data-grid.component.ts"
                },
                {
                    "project_id": project_ids[1],
                    "name": "Authentication Guard",
                    "description": "Implement Angular route guards to replace React protected route components.",
                    "component_type": "service",
                    "priority": 1,
                    "status": "not_started",
                    "assigned_to": engineer_ids[1] if len(engineer_ids) > 1 else None,
                    "estimated_hours": 12,
                    "actual_hours": None,
                    "react_path": "/src/components/ProtectedRoute.jsx",
                    "angular_path": "/src/app/guards/auth.guard.ts"
                }
            ]
            
            for component_data in components_data:
                create_component(store, ComponentRequest(**component_data))