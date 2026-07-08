import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    ModuleCreate, ModuleUpdate,
    DashboardMetrics
)
from src.database import get_store

_WAVES_COLLECTION = "waves"
_COMPONENTS_COLLECTION = "components"
_MODULES_COLLECTION = "modules"

# Wave CRUD operations
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate date range
    if data.start_date > data.end_date:
        raise HTTPException(status_code=422, detail="Start date must be before or equal to end date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_count": 0,
        "completion_percentage": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES_COLLECTION][record_id] = record
    return record

def get_waves(store: dict[str, Any], status: str = None, priority: str = None, 
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_WAVES_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Calculate computed fields for each wave
    for item in items:
        item["component_count"] = _calculate_component_count(store, item["id"])
        item["completion_percentage"] = _calculate_completion_percentage(store, item["id"])
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store[_WAVES_COLLECTION].get(wave_id)
    if wave:
        wave["component_count"] = _calculate_component_count(store, wave_id)
        wave["completion_percentage"] = _calculate_completion_percentage(store, wave_id)
    return wave

def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[_WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate date constraints if dates are being updated
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=422, detail="Start date must be before or equal to end date")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate computed fields
    record["component_count"] = _calculate_component_count(store, wave_id)
    record["completion_percentage"] = _calculate_completion_percentage(store, wave_id)
    
    return record

def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[_WAVES_COLLECTION]:
        return False
    
    # Cascade delete all associated components
    components_to_delete = [
        comp_id for comp_id, comp in store[_COMPONENTS_COLLECTION].items()
        if comp.get("wave_id") == wave_id
    ]
    for comp_id in components_to_delete:
        del store[_COMPONENTS_COLLECTION][comp_id]
    
    del store[_WAVES_COLLECTION][wave_id]
    return True

# Component CRUD operations
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Validate wave_id exists
    if data.wave_id not in store[_WAVES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Wave not found")
    
    # Validate framework constraint
    if data.current_framework == data.target_framework:
        raise HTTPException(status_code=422, detail="Current and target framework cannot be the same")
    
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

def get_components(store: dict[str, Any], wave_id: str = None, status: str = None,
                   framework: str = None, search: str = None, page: int = 1, 
                   page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())
    
    # Apply filters
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if framework:
        items = [i for i in items if i.get("current_framework") == framework or i.get("target_framework") == framework]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("file_path", "")).lower()
        )]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS_COLLECTION].get(component_id)

def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate wave_id if being changed
    if "wave_id" in update_data and update_data["wave_id"] not in store[_WAVES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Wave not found")
    
    # Validate status transitions (components can only move forward)
    status_order = ["not_started", "in_progress", "testing", "completed"]
    if "status" in update_data:
        current_status = record.get("status")
        new_status = update_data["status"]
        if current_status in status_order and new_status in status_order:
            if status_order.index(new_status) < status_order.index(current_status):
                raise HTTPException(status_code=422, detail="Cannot move component status backwards")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS_COLLECTION]:
        return False
    
    del store[_COMPONENTS_COLLECTION][component_id]
    return True

# Module CRUD operations
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    # Check name uniqueness
    for module in store[_MODULES_COLLECTION].values():
        if module.get("name") == data.name:
            raise HTTPException(status_code=422, detail="Module name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "exposed_modules": data.exposed_modules or [],
        "shared_dependencies": data.shared_dependencies or {},
        "rollback_version": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES_COLLECTION][record_id] = record
    return record

def get_modules(store: dict[str, Any], status: str = None, type: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MODULES_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if type:
        items = [i for i in items if i.get("type") == type]
    
    # Sort by name asc
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_MODULES_COLLECTION].get(module_id)

def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    record = store[_MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        for mod_id, module in store[_MODULES_COLLECTION].items():
            if mod_id != module_id and module.get("name") == update_data["name"]:
                raise HTTPException(status_code=422, detail="Module name must be unique")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES_COLLECTION]:
        return False
    
    del store[_MODULES_COLLECTION][module_id]
    return True

# Dashboard metrics
def get_dashboard_metrics(store: dict[str, Any]) -> DashboardMetrics:
    waves = list(store[_WAVES_COLLECTION].values())
    components = list(store[_COMPONENTS_COLLECTION].values())
    
    total_components = len(components)
    completed_components = len([c for c in components if c.get("status") == "completed"])
    active_waves = len([w for w in waves if w.get("status") == "in_progress"])
    
    overall_progress = (completed_components / total_components * 100) if total_components > 0 else 0
    
    # Calculate sprint velocity (completed components per week - simplified)
    sprint_velocity = completed_components / 2.0  # Simplified calculation
    
    # LCP improvement (mock calculation)
    lcp_improvement = 25.5 if completed_components > 0 else 0
    
    # Test coverage average
    components_with_coverage = [c for c in components if c.get("test_coverage") is not None]
    test_coverage = (
        sum(c["test_coverage"] for c in components_with_coverage) / len(components_with_coverage)
        if components_with_coverage else 0
    )
    
    # Waves by status
    waves_by_status = {}
    for wave in waves:
        status = wave.get("status", "unknown")
        waves_by_status[status] = waves_by_status.get(status, 0) + 1
    
    # Components by framework
    components_by_framework = {}
    for component in components:
        framework = component.get("current_framework", "unknown")
        components_by_framework[framework] = components_by_framework.get(framework, 0) + 1
    
    return DashboardMetrics(
        total_components=total_components,
        completed_components=completed_components,
        active_waves=active_waves,
        overall_progress=overall_progress,
        sprint_velocity=sprint_velocity,
        lcp_improvement=lcp_improvement,
        test_coverage=test_coverage,
        waves_by_status=waves_by_status,
        components_by_framework=components_by_framework
    )

# Helper functions
def _calculate_component_count(store: dict[str, Any], wave_id: str) -> int:
    return len([c for c in store[_COMPONENTS_COLLECTION].values() if c.get("wave_id") == wave_id])

def _calculate_completion_percentage(store: dict[str, Any], wave_id: str) -> float:
    wave_components = [c for c in store[_COMPONENTS_COLLECTION].values() if c.get("wave_id") == wave_id]
    if not wave_components:
        return 0.0
    
    completed_count = len([c for c in wave_components if c.get("status") == "completed"])
    return (completed_count / len(wave_components)) * 100

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_WAVES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample waves
    wave1_data = WaveCreate(
        name="Core Components Migration",
        phase="phase_1a",
        status="in_progress",
        priority="high",
        description="Migration of core UI components from Angular to React",
        start_date=today,
        end_date=today + timedelta(days=30)
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Dashboard Components",
        phase="phase_1b",
        status="planning",
        priority="medium",
        description="Migration of dashboard and analytics components",
        start_date=today + timedelta(days=15),
        end_date=today + timedelta(days=45)
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Admin Panel Migration",
        phase="phase_2",
        status="blocked",
        priority="low",
        description="Migration of admin panel components",
        start_date=today + timedelta(days=60),
        end_date=today + timedelta(days=90)
    )
    wave3 = create_wave(store, wave3_data)
    
    # Create sample components
    comp1_data = ComponentCreate(
        name="HeaderComponent",
        current_framework="angular",
        target_framework="react",
        status="completed",
        wave_id=wave1["id"],
        file_path="/src/components/header/header.component.ts",
        complexity="low",
        estimated_hours=8
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        name="NavigationComponent",
        current_framework="angular",
        target_framework="react",
        status="in_progress",
        wave_id=wave1["id"],
        file_path="/src/components/nav/navigation.component.ts",
        complexity="medium",
        estimated_hours=16
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreate(
        name="ChartComponent",
        current_framework="angular",
        target_framework="react",
        status="not_started",
        wave_id=wave2["id"],
        file_path="/src/components/charts/chart.component.ts",
        complexity="high",
        estimated_hours=32
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        name="TableComponent",
        current_framework="angular",
        target_framework="react",
        status="testing",
        wave_id=wave1["id"],
        file_path="/src/components/table/table.component.ts",
        complexity="medium",
        estimated_hours=20
    )
    comp4 = create_component(store, comp4_data)
    
    # Update component with test coverage
    update_component(store, comp1["id"], ComponentUpdate(actual_hours=10, test_coverage=95.0))
    update_component(store, comp4["id"], ComponentUpdate(actual_hours=18, test_coverage=88.0))
    
    # Create sample modules
    mod1_data = ModuleCreate(
        name="shell-app",
        type="shell",
        status="active",
        remote_entry="http://localhost:3000/remoteEntry.js",
        version="1.2.0",
        exposed_modules=["./App"],
        shared_dependencies={"react": "^18.0.0", "react-dom": "^18.0.0"},
        health_check_url="http://localhost:3000/health"
    )
    mod1 = create_module(store, mod1_data)
    
    mod2_data = ModuleCreate(
        name="header-remote",
        type="remote",
        status="deployed",
        remote_entry="http://localhost:3001/remoteEntry.js",
        version="1.0.3",
        exposed_modules=["./Header", "./Navigation"],
        shared_dependencies={"react": "^18.0.0"},
        health_check_url="http://localhost:3001/health"
    )
    mod2 = create_module(store, mod2_data)
    
    mod3_data = ModuleCreate(
        name="shared-components",
        type="shared",
        status="configured",
        remote_entry="http://localhost:3002/remoteEntry.js",
        version="2.1.0",
        exposed_modules=["./Button", "./Input", "./Modal"],
        shared_dependencies={"react": "^18.0.0", "styled-components": "^5.3.0"}
    )
    mod3 = create_module(store, mod3_data)