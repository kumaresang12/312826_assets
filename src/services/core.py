import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from fastapi import HTTPException
from src.schemas import (
    MigrationProjectCreate, MigrationProjectUpdate,
    MigrationPhaseCreate, MigrationPhaseUpdate,
    ComponentCreate, ComponentUpdate
)
from src.database import get_store

_PROJECTS_COLLECTION = "migration_projects"
_PHASES_COLLECTION = "migration_phases"
_COMPONENTS_COLLECTION = "components"

# Migration Project Functions
def create_migration_project(store: dict[str, Any], data: MigrationProjectCreate) -> dict:
    # Validate target completion date is in the future
    if data.target_completion_date <= date.today():
        raise HTTPException(status_code=422, detail="Target completion date must be in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    # Convert Decimal to float for JSON serialization
    if record.get("budget"):
        record["budget"] = float(record["budget"])
    
    store[_PROJECTS_COLLECTION][record_id] = record
    return record

def get_migration_projects(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROJECTS_COLLECTION].values())
    
    # Apply status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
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
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_migration_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if project:
        project["progress_percentage"] = _calculate_project_progress(store, project_id)
    return project

def update_migration_project(store: dict[str, Any], project_id: str, data: MigrationProjectUpdate) -> Optional[dict]:
    record = store[_PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate target completion date if provided
    if "target_completion_date" in update_data:
        if update_data["target_completion_date"] <= date.today():
            raise HTTPException(status_code=422, detail="Target completion date must be in the future")
    
    # Update fields
    for field, value in update_data.items():
        if field == "budget" and value is not None:
            record[field] = float(value)  # Convert Decimal to float
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["progress_percentage"] = _calculate_project_progress(store, project_id)
    return record

def delete_migration_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS_COLLECTION]:
        return False
    
    project = store[_PROJECTS_COLLECTION][project_id]
    
    # Check if project is in progress
    if project.get("status") == "in_progress":
        raise HTTPException(status_code=422, detail="Cannot delete project with status 'in_progress'")
    
    # Cascade delete phases and components
    phases_to_delete = [p["id"] for p in store[_PHASES_COLLECTION].values() if p["project_id"] == project_id]
    components_to_delete = [c["id"] for c in store[_COMPONENTS_COLLECTION].values() if c["project_id"] == project_id]
    
    for phase_id in phases_to_delete:
        del store[_PHASES_COLLECTION][phase_id]
    
    for component_id in components_to_delete:
        del store[_COMPONENTS_COLLECTION][component_id]
    
    del store[_PROJECTS_COLLECTION][project_id]
    return True

# Migration Phase Functions
def create_migration_phase(store: dict[str, Any], data: MigrationPhaseCreate) -> dict:
    # Validate project exists
    if data.project_id not in store[_PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate date range
    if data.end_date < data.start_date:
        raise HTTPException(status_code=422, detail="End date must be >= start date")
    
    # Check for unique phase number within project
    existing_phases = [p for p in store[_PHASES_COLLECTION].values() if p["project_id"] == data.project_id]
    if any(p["phase_number"] == data.phase_number for p in existing_phases):
        raise HTTPException(status_code=422, detail="Phase number must be unique within project")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "progress_percentage": 0,
        "component_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PHASES_COLLECTION][record_id] = record
    return record

def get_migration_phases(store: dict[str, Any], project_id: str, status: str = None) -> list[dict]:
    # Validate project exists
    if project_id not in store[_PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    items = [p for p in store[_PHASES_COLLECTION].values() if p["project_id"] == project_id]
    
    # Apply status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Calculate progress and component count for each phase
    for item in items:
        item["progress_percentage"] = _calculate_phase_progress(store, item["id"])
        item["component_count"] = _get_phase_component_count(store, item["id"])
    
    # Sort by phase_number
    items.sort(key=lambda i: i.get("phase_number", 0))
    
    return items

def update_migration_phase(store: dict[str, Any], phase_id: str, data: MigrationPhaseUpdate) -> Optional[dict]:
    record = store[_PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate project exists if project_id is being updated
    if "project_id" in update_data and update_data["project_id"] not in store[_PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate date range if dates are provided
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if start_date and end_date and end_date < start_date:
        raise HTTPException(status_code=422, detail="End date must be >= start date")
    
    # Check phase number uniqueness if being updated
    if "phase_number" in update_data and "project_id" in update_data:
        project_id = update_data["project_id"]
        phase_number = update_data["phase_number"]
        existing_phases = [p for p in store[_PHASES_COLLECTION].values() 
                          if p["project_id"] == project_id and p["id"] != phase_id]
        if any(p["phase_number"] == phase_number for p in existing_phases):
            raise HTTPException(status_code=422, detail="Phase number must be unique within project")
    
    # Update fields
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["progress_percentage"] = _calculate_phase_progress(store, phase_id)
    record["component_count"] = _get_phase_component_count(store, phase_id)
    return record

# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Validate project exists
    if data.project_id not in store[_PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate phase exists and belongs to same project if provided
    if data.phase_id:
        phase = store[_PHASES_COLLECTION].get(data.phase_id)
        if not phase:
            raise HTTPException(status_code=404, detail="Phase not found")
        if phase["project_id"] != data.project_id:
            raise HTTPException(status_code=422, detail="Phase must belong to the same project")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS_COLLECTION][record_id] = record
    
    # Update project progress
    _update_project_progress(store, data.project_id)
    
    return record

def get_components(store: dict[str, Any], project_id: str = None, phase_id: str = None, 
                  status: str = None, complexity: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())
    
    # Apply filters
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS_COLLECTION].get(component_id)

def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate project exists if being updated
    if "project_id" in update_data and update_data["project_id"] not in store[_PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate phase exists and belongs to same project if being updated
    if "phase_id" in update_data and update_data["phase_id"]:
        phase = store[_PHASES_COLLECTION].get(update_data["phase_id"])
        if not phase:
            raise HTTPException(status_code=404, detail="Phase not found")
        
        project_id = update_data.get("project_id", record.get("project_id"))
        if phase["project_id"] != project_id:
            raise HTTPException(status_code=422, detail="Phase must belong to the same project")
    
    # Update fields (project_id is immutable after creation, but allow it for validation)
    for field, value in update_data.items():
        if field == "project_id" and record.get("project_id") != value:
            raise HTTPException(status_code=422, detail="Cannot change project_id after creation")
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update project progress
    _update_project_progress(store, record["project_id"])
    
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS_COLLECTION]:
        return False
    
    component = store[_COMPONENTS_COLLECTION][component_id]
    project_id = component["project_id"]
    
    del store[_COMPONENTS_COLLECTION][component_id]
    
    # Update project progress
    _update_project_progress(store, project_id)
    
    return True

# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any], project_id: str = None) -> dict:
    projects = list(store[_PROJECTS_COLLECTION].values())
    components = list(store[_COMPONENTS_COLLECTION].values())
    phases = list(store[_PHASES_COLLECTION].values())
    
    # Filter by project if specified
    if project_id:
        projects = [p for p in projects if p["id"] == project_id]
        components = [c for c in components if c["project_id"] == project_id]
        phases = [ph for ph in phases if ph["project_id"] == project_id]
    
    # Project stats
    total_projects = len(projects)
    active_projects = len([p for p in projects if p.get("status") in ["planning", "in_progress"]])
    completed_projects = len([p for p in projects if p.get("status") == "completed"])
    
    # Component stats
    total_components = len(components)
    migrated_components = len([c for c in components if c.get("status") == "completed"])
    in_progress_components = len([c for c in components if c.get("status") == "in_progress"])
    
    # Overall progress
    overall_progress = 0
    if total_components > 0:
        overall_progress = int((migrated_components / total_components) * 100)
    
    # Phases by status
    phases_by_status = {
        "not_started": len([ph for ph in phases if ph.get("status") == "not_started"]),
        "in_progress": len([ph for ph in phases if ph.get("status") == "in_progress"]),
        "completed": len([ph for ph in phases if ph.get("status") == "completed"]),
        "blocked": len([ph for ph in phases if ph.get("status") == "blocked"])
    }
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "in_progress_components": in_progress_components,
        "overall_progress": overall_progress,
        "phases_by_status": phases_by_status
    }

# Helper Functions
def _calculate_project_progress(store: dict[str, Any], project_id: str) -> int:
    components = [c for c in store[_COMPONENTS_COLLECTION].values() if c["project_id"] == project_id]
    if not components:
        return 0
    
    completed_components = len([c for c in components if c.get("status") == "completed"])
    return int((completed_components / len(components)) * 100)

def _calculate_phase_progress(store: dict[str, Any], phase_id: str) -> int:
    components = [c for c in store[_COMPONENTS_COLLECTION].values() if c.get("phase_id") == phase_id]
    if not components:
        return 0
    
    completed_components = len([c for c in components if c.get("status") == "completed"])
    return int((completed_components / len(components)) * 100)

def _get_phase_component_count(store: dict[str, Any], phase_id: str) -> int:
    return len([c for c in store[_COMPONENTS_COLLECTION].values() if c.get("phase_id") == phase_id])

def _update_project_progress(store: dict[str, Any], project_id: str) -> None:
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if project:
        project["progress_percentage"] = _calculate_project_progress(store, project_id)
        
        # Auto-update project status to completed if all components are completed
        components = [c for c in store[_COMPONENTS_COLLECTION].values() if c["project_id"] == project_id]
        if components and all(c.get("status") == "completed" for c in components):
            project["status"] = "completed"

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PROJECTS_COLLECTION]:
        return  # Already seeded
    
    from src.schemas import MigrationProjectCreate, MigrationPhaseCreate, ComponentCreate
    
    # Create sample projects
    today = date.today()
    
    project1_data = MigrationProjectCreate(
        name="E-Commerce Platform Migration",
        description="Migrate legacy e-commerce platform from Angular 8 to React 18",
        status="in_progress",
        target_completion_date=today + timedelta(days=120),
        budget=Decimal("75000.00"),
        team_size=6
    )
    project1 = create_migration_project(store, project1_data)
    
    project2_data = MigrationProjectCreate(
        name="Admin Dashboard Modernization",
        description="Convert Angular admin dashboard to modern React with TypeScript",
        status="planning",
        target_completion_date=today + timedelta(days=90),
        budget=Decimal("45000.00"),
        team_size=4
    )
    project2 = create_migration_project(store, project2_data)
    
    project3_data = MigrationProjectCreate(
        name="Customer Portal Upgrade",
        description="Migrate customer-facing portal components to React with improved UX",
        status="completed",
        target_completion_date=today + timedelta(days=60),
        budget=Decimal("30000.00"),
        team_size=3
    )
    project3 = create_migration_project(store, project3_data)
    
    # Create sample phases
    phase1_data = MigrationPhaseCreate(
        project_id=project1["id"],
        name="Foundation Setup",
        description="Setup React project structure and core dependencies",
        phase_number=1,
        status="completed",
        start_date=today - timedelta(days=30),
        end_date=today - timedelta(days=15)
    )
    phase1 = create_migration_phase(store, phase1_data)
    
    phase2_data = MigrationPhaseCreate(
        project_id=project1["id"],
        name="Component Migration Phase 1",
        description="Migrate core UI components and shared utilities",
        phase_number=2,
        status="in_progress",
        start_date=today - timedelta(days=15),
        end_date=today + timedelta(days=30)
    )
    phase2 = create_migration_phase(store, phase2_data)
    
    phase3_data = MigrationPhaseCreate(
        project_id=project2["id"],
        name="Analysis and Planning",
        description="Analyze existing Angular components and plan migration strategy",
        phase_number=1,
        status="not_started",
        start_date=today + timedelta(days=7),
        end_date=today + timedelta(days=21)
    )
    phase3 = create_migration_phase(store, phase3_data)
    
    # Create sample components
    components_data = [
        ComponentCreate(
            project_id=project1["id"],
            phase_id=phase1["id"],
            name="ProductCardComponent",
            component_type="component",
            complexity="medium",
            status="completed",
            angular_path="src/app/components/product-card/product-card.component.ts",
            react_path="src/components/ProductCard/ProductCard.tsx",
            estimated_hours=16,
            actual_hours=14,
            assigned_developer="Alice Johnson",
            notes="Successfully migrated with improved TypeScript types"
        ),
        ComponentCreate(
            project_id=project1["id"],
            phase_id=phase2["id"],
            name="ShoppingCartService",
            component_type="service",
            complexity="high",
            status="in_progress",
            angular_path="src/app/services/shopping-cart.service.ts",
            react_path="src/hooks/useShoppingCart.ts",
            estimated_hours=24,
            actual_hours=18,
            assigned_developer="Bob Smith",
            notes="Converting to React hooks pattern with Redux integration"
        ),
        ComponentCreate(
            project_id=project1["id"],
            phase_id=phase2["id"],
            name="CurrencyPipe",
            component_type="pipe",
            complexity="low",
            status="completed",
            angular_path="src/app/pipes/currency.pipe.ts",
            react_path="src/utils/formatCurrency.ts",
            estimated_hours=4,
            actual_hours=3,
            assigned_developer="Carol Davis",
            notes="Simple utility function conversion"
        ),
        ComponentCreate(
            project_id=project2["id"],
            phase_id=None,
            name="UserManagementModule",
            component_type="module",
            complexity="high",
            status="not_started",
            angular_path="src/app/modules/user-management/user-management.module.ts",
            react_path="src/modules/UserManagement/index.tsx",
            estimated_hours=40,
            actual_hours=0,
            assigned_developer="David Wilson",
            notes="Complex module with multiple components and routing"
        ),
        ComponentCreate(
            project_id=project2["id"],
            phase_id=None,
            name="FormValidationDirective",
            component_type="directive",
            complexity="medium",
            status="not_started",
            angular_path="src/app/directives/form-validation.directive.ts",
            react_path="src/hooks/useFormValidation.ts",
            estimated_hours=12,
            actual_hours=0,
            assigned_developer="Eve Brown",
            notes="Convert directive to custom React hook"
        )
    ]
    
    for component_data in components_data:
        create_component(store, component_data)