import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    WaveCreate, WaveUpdate,
    ValidationCreate
)
from src.database import get_store

# Default target scores by validation type
DEFAULT_TARGET_SCORES = {
    "test_coverage": 85.0,
    "type_hints": 90.0,
    "pylint_score": 80.0,
    "performance": 80.0,
}


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planning",
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store["projects"].get(project_id)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["projects"].values())

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) and sort_by != "created_at" else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        # Only update mutable fields
        if field in ["name", "description", "status", "repository_url", "target_completion_date"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate completion percentage based on completed waves
    _recalculate_project_completion(store, project_id)
    
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete waves (which will cascade delete validations)
    wave_ids = [w["id"] for w in store["waves"].values() if w.get("project_id") == project_id]
    for wave_id in wave_ids:
        delete_wave(store, wave_id)
    
    del store["projects"][project_id]
    return True


def _recalculate_project_completion(store: dict[str, Any], project_id: str) -> None:
    project = store["projects"].get(project_id)
    if not project:
        return
    
    waves = [w for w in store["waves"].values() if w.get("project_id") == project_id]
    if not waves:
        project["completion_percentage"] = 0
        return
    
    completed_waves = sum(1 for w in waves if w.get("status") == "completed")
    project["completion_percentage"] = int((completed_waves / len(waves)) * 100)


# Wave Functions
def create_wave(store: dict[str, Any], project_id: str, data: WaveCreate) -> Optional[dict]:
    # Check sequence_order uniqueness within project
    existing_orders = [
        w.get("sequence_order")
        for w in store["waves"].values()
        if w.get("project_id") == project_id
    ]
    if data.sequence_order in existing_orders:
        return None
    
    # Validate dates
    if data.planned_start_date and data.planned_end_date:
        if data.planned_end_date < data.planned_start_date:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "project_id": project_id,
        **data.model_dump(),
        "status": "pending",
        "actual_start_date": None,
        "actual_end_date": None,
        "notes": None,
        "validation_passed": False,
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    
    # Recalculate project completion
    _recalculate_project_completion(store, project_id)
    
    return record


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    return store["waves"].get(wave_id)


def get_waves(
    store: dict[str, Any],
    project_id: str,
    status: Optional[str] = None
) -> dict:
    items = [w for w in store["waves"].values() if w.get("project_id") == project_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by sequence_order ascending
    items.sort(key=lambda i: i.get("sequence_order", 0))

    return {
        "items": items,
        "total": len(items),
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # wave_type and sequence_order are immutable - remove if present
    update_data.pop("wave_type", None)
    update_data.pop("sequence_order", None)
    
    # Validate date constraints
    planned_start = update_data.get("planned_start_date", record.get("planned_start_date"))
    planned_end = update_data.get("planned_end_date", record.get("planned_end_date"))
    if planned_start and planned_end and planned_end < planned_start:
        return None
    
    actual_start = update_data.get("actual_start_date", record.get("actual_start_date"))
    actual_end = update_data.get("actual_end_date", record.get("actual_end_date"))
    if actual_start and actual_end and actual_end < actual_start:
        return None
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate project completion when status changes
    _recalculate_project_completion(store, record["project_id"])
    
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    wave = store["waves"].get(wave_id)
    if not wave:
        return False
    
    project_id = wave.get("project_id")
    
    # Cascade delete validations
    validation_ids = [v["id"] for v in store["validations"].values() if v.get("wave_id") == wave_id]
    for validation_id in validation_ids:
        del store["validations"][validation_id]
    
    del store["waves"][wave_id]
    
    # Recalculate project completion
    if project_id:
        _recalculate_project_completion(store, project_id)
    
    return True


def _recalculate_wave_validation(store: dict[str, Any], wave_id: str) -> None:
    wave = store["waves"].get(wave_id)
    if not wave:
        return
    
    validations = [v for v in store["validations"].values() if v.get("wave_id") == wave_id]
    if not validations:
        wave["validation_passed"] = False
        return
    
    wave["validation_passed"] = all(v.get("passed", False) for v in validations)


# Validation Functions
def create_validation(store: dict[str, Any], wave_id: str, data: ValidationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Use default target score if not provided
    target_score = data.target_score
    if target_score is None:
        target_score = DEFAULT_TARGET_SCORES.get(data.validation_type, 80.0)
    
    # Compute passed
    passed = data.score >= target_score
    
    record = {
        "id": record_id,
        "wave_id": wave_id,
        "validation_type": data.validation_type,
        "score": data.score,
        "target_score": target_score,
        "passed": passed,
        "details": data.details,
        "created_at": now,
    }
    store["validations"][record_id] = record
    
    # Update wave's validation_passed
    _recalculate_wave_validation(store, wave_id)
    
    return record


def get_validations(
    store: dict[str, Any],
    wave_id: str,
    validation_type: Optional[str] = None
) -> dict:
    items = [v for v in store["validations"].values() if v.get("wave_id") == wave_id]

    # Filter by validation_type
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]

    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)

    return {
        "items": items,
        "total": len(items),
    }


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    validation = store["validations"].get(validation_id)
    if not validation:
        return False
    
    wave_id = validation.get("wave_id")
    
    del store["validations"][validation_id]
    
    # Recalculate wave's validation_passed
    if wave_id:
        _recalculate_wave_validation(store, wave_id)
    
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store["projects"].values())
    waves = list(store["waves"].values())
    validations = list(store["validations"].values())
    
    total_projects = len(projects)
    projects_in_progress = sum(1 for p in projects if p.get("status") == "in_progress")
    projects_completed = sum(1 for p in projects if p.get("status") == "completed")
    
    total_waves = len(waves)
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    
    # Calculate average completion percentage
    if total_projects > 0:
        avg_completion = sum(p.get("completion_percentage", 0) for p in projects) / total_projects
    else:
        avg_completion = 0.0
    
    validations_passed = sum(1 for v in validations if v.get("passed", False))
    validations_failed = sum(1 for v in validations if not v.get("passed", True))
    
    return {
        "total_projects": total_projects,
        "projects_in_progress": projects_in_progress,
        "projects_completed": projects_completed,
        "total_waves": total_waves,
        "waves_completed": waves_completed,
        "average_completion_percentage": round(avg_completion, 2),
        "validations_passed": validations_passed,
        "validations_failed": validations_failed,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["projects"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample projects
    project1_data = ProjectCreate(
        name="Legacy ERP Migration",
        description="Migration of the legacy Java ERP system to Python FastAPI microservices",
        java_version="8",
        target_python_version="3.8",
        estimated_lines_of_code=45000,
        repository_url="https://github.com/company/erp-migration",
        target_completion_date=today + timedelta(days=180),
    )
    project1 = create_project(store, project1_data)
    project1["status"] = "in_progress"
    project1["updated_at"] = datetime.utcnow()
    
    project2_data = ProjectCreate(
        name="Payment Gateway Service",
        description="Converting Java Spring payment processing service to Python",
        java_version="11",
        target_python_version="3.8",
        estimated_lines_of_code=12000,
        repository_url="https://github.com/company/payment-service",
        target_completion_date=today + timedelta(days=90),
    )
    project2 = create_project(store, project2_data)
    project2["status"] = "planning"
    project2["updated_at"] = datetime.utcnow()
    
    project3_data = ProjectCreate(
        name="Inventory Management API",
        description="Small Java inventory service migration",
        java_version="11",
        target_python_version="3.7",
        estimated_lines_of_code=8000,
        target_completion_date=today + timedelta(days=60),
    )
    project3 = create_project(store, project3_data)
    project3["status"] = "completed"
    project3["completion_percentage"] = 100
    project3["updated_at"] = datetime.utcnow()
    
    # Create waves for project 1
    wave1_data = WaveCreate(
        name="Foundation Setup",
        wave_type="foundation",
        sequence_order=1,
        description="Setup Python project structure, CI/CD, and development environment",
        planned_start_date=today - timedelta(days=30),
        planned_end_date=today - timedelta(days=15),
    )
    wave1 = create_wave(store, project1["id"], wave1_data)
    wave1["status"] = "completed"
    wave1["actual_start_date"] = today - timedelta(days=30)
    wave1["actual_end_date"] = today - timedelta(days=14)
    wave1["validation_passed"] = True
    wave1["updated_at"] = datetime.utcnow()
    
    wave2_data = WaveCreate(
        name="Core Data Layer",
        wave_type="core_layer",
        sequence_order=2,
        description="Migrate database models and data access layer",
        planned_start_date=today - timedelta(days=14),
        planned_end_date=today + timedelta(days=7),
    )
    wave2 = create_wave(store, project1["id"], wave2_data)
    wave2["status"] = "in_progress"
    wave2["actual_start_date"] = today - timedelta(days=14)
    wave2["updated_at"] = datetime.utcnow()
    
    wave3_data = WaveCreate(
        name="Business Logic Migration",
        wave_type="business_logic",
        sequence_order=3,
        description="Convert business services and domain logic",
        planned_start_date=today + timedelta(days=8),
        planned_end_date=today + timedelta(days=45),
    )
    create_wave(store, project1["id"], wave3_data)
    
    # Create waves for project 3 (completed)
    wave4_data = WaveCreate(
        name="Foundation",
        wave_type="foundation",
        sequence_order=1,
        description="Initial setup",
        planned_start_date=today - timedelta(days=60),
        planned_end_date=today - timedelta(days=50),
    )
    wave4 = create_wave(store, project3["id"], wave4_data)
    wave4["status"] = "completed"
    wave4["validation_passed"] = True
    wave4["updated_at"] = datetime.utcnow()
    
    wave5_data = WaveCreate(
        name="Core Implementation",
        wave_type="core_layer",
        sequence_order=2,
        description="Core logic migration",
        planned_start_date=today - timedelta(days=49),
        planned_end_date=today - timedelta(days=20),
    )
    wave5 = create_wave(store, project3["id"], wave5_data)
    wave5["status"] = "completed"
    wave5["validation_passed"] = True
    wave5["updated_at"] = datetime.utcnow()
    
    # Create validations for completed waves
    validation1_data = ValidationCreate(
        validation_type="test_coverage",
        score=92.5,
        target_score=85.0,
        details="All unit tests passing with high coverage",
    )
    create_validation(store, wave1["id"], validation1_data)
    
    validation2_data = ValidationCreate(
        validation_type="type_hints",
        score=95.0,
        target_score=90.0,
        details="Full type annotation coverage",
    )
    create_validation(store, wave1["id"], validation2_data)
    
    validation3_data = ValidationCreate(
        validation_type="pylint_score",
        score=88.0,
        target_score=80.0,
        details="Code quality meets standards",
    )
    create_validation(store, wave1["id"], validation3_data)
    
    validation4_data = ValidationCreate(
        validation_type="test_coverage",
        score=78.0,
        target_score=85.0,
        details="Some edge cases still need tests",
    )
    create_validation(store, wave2["id"], validation4_data)
    
    # Recalculate project completion percentages
    _recalculate_project_completion(store, project1["id"])
    _recalculate_project_completion(store, project3["id"])