import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    PipelineCreate, PipelineUpdate,
    EnvironmentCreate, EnvironmentUpdate,
    TriggerPipelineRequest
)

_PIPELINES = "pipelines"
_BUILDS = "builds"
_ENVIRONMENTS = "environments"


def _next_build_number(store: dict[str, Any]) -> str:
    count = len(store[_BUILDS])
    return f"BLD-{count + 1:03d}"


def _get_environment_name(store: dict[str, Any], environment_id: str) -> Optional[str]:
    env = store[_ENVIRONMENTS].get(environment_id)
    return env["name"] if env else None


def _get_pipeline_name(store: dict[str, Any], pipeline_id: str) -> Optional[str]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    return pipeline["name"] if pipeline else None


def _compute_pipeline_stats(store: dict[str, Any], pipeline_id: str) -> dict:
    builds = [b for b in store[_BUILDS].values() if b.get("pipeline_id") == pipeline_id]
    total_builds = len(builds)
    success_builds = len([b for b in builds if b.get("status") == "success"])
    success_rate = (success_builds / total_builds * 100) if total_builds > 0 else 0.0
    return {"total_builds": total_builds, "success_rate": round(success_rate, 2)}


def _compute_pipeline_count(store: dict[str, Any], environment_id: str) -> int:
    return len([p for p in store[_PIPELINES].values() if p.get("environment_id") == environment_id])


def _enrich_pipeline(store: dict[str, Any], pipeline: dict) -> dict:
    stats = _compute_pipeline_stats(store, pipeline["id"])
    return {
        **pipeline,
        "environment_name": _get_environment_name(store, pipeline.get("environment_id", "")),
        "total_builds": stats["total_builds"],
        "success_rate": stats["success_rate"],
    }


def _enrich_build(store: dict[str, Any], build: dict) -> dict:
    return {
        **build,
        "pipeline_name": _get_pipeline_name(store, build.get("pipeline_id", "")),
    }


def _enrich_environment(store: dict[str, Any], environment: dict) -> dict:
    return {
        **environment,
        "pipeline_count": _compute_pipeline_count(store, environment["id"]),
    }


# Environment CRUD
def create_environment(store: dict[str, Any], data: EnvironmentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_ENVIRONMENTS][record_id] = record
    return _enrich_environment(store, record)


def get_environment(store: dict[str, Any], environment_id: str) -> Optional[dict]:
    record = store[_ENVIRONMENTS].get(environment_id)
    if not record:
        return None
    return _enrich_environment(store, record)


def get_environments(
    store: dict[str, Any],
    search: str = None,
    env_type: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ENVIRONMENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if env_type:
        items = [i for i in items if i.get("type") == env_type]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_environment(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_environment(store: dict[str, Any], environment_id: str, data: EnvironmentUpdate) -> Optional[dict]:
    record = store[_ENVIRONMENTS].get(environment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_environment(store, record)


def delete_environment(store: dict[str, Any], environment_id: str) -> Optional[bool]:
    if environment_id not in store[_ENVIRONMENTS]:
        return None
    pipeline_count = _compute_pipeline_count(store, environment_id)
    if pipeline_count > 0:
        return "has_pipelines"
    del store[_ENVIRONMENTS][environment_id]
    return True


# Pipeline CRUD
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> Optional[dict]:
    if data.environment_id not in store[_ENVIRONMENTS]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES][record_id] = record
    return _enrich_pipeline(store, record)


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None
    return _enrich_pipeline(store, record)


def get_pipelines(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    environment_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_PIPELINES].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if environment_id:
        items = [i for i in items if i.get("environment_id") == environment_id]

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val

    reverse = order == "desc"
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_pipeline(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    if "environment_id" in update_data and update_data["environment_id"] not in store[_ENVIRONMENTS]:
        return "env_not_found"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_pipeline(store, record)


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store[_PIPELINES]:
        return False

    builds_to_delete = [b_id for b_id, b in store[_BUILDS].items() if b.get("pipeline_id") == pipeline_id]
    for build_id in builds_to_delete:
        del store[_BUILDS][build_id]

    del store[_PIPELINES][pipeline_id]
    return True


# Build Operations
def trigger_pipeline(store: dict[str, Any], pipeline_id: str, data: Optional[TriggerPipelineRequest]) -> Optional[dict]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None

    branch = pipeline.get("branch", "main")
    if data and data.branch:
        branch = data.branch

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    build_number = _next_build_number(store)

    record = {
        "id": record_id,
        "build_number": build_number,
        "pipeline_id": pipeline_id,
        "branch": branch,
        "commit_sha": None,
        "status": "pending",
        "duration_seconds": None,
        "started_at": None,
        "finished_at": None,
        "logs": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_BUILDS][record_id] = record

    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now

    return _enrich_build(store, record)


def get_build(store: dict[str, Any], build_id: str) -> Optional[dict]:
    record = store[_BUILDS].get(build_id)
    if not record:
        return None
    return _enrich_build(store, record)


def get_builds(
    store: dict[str, Any],
    pipeline_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_BUILDS].values())

    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val

    reverse = order == "desc"
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_build(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def cancel_build(store: dict[str, Any], build_id: str) -> Optional[dict]:
    record = store[_BUILDS].get(build_id)
    if not record:
        return None

    if record.get("status") not in ["pending", "running"]:
        return "invalid_status"

    now = datetime.utcnow()
    record["status"] = "cancelled"
    record["finished_at"] = now
    record["updated_at"] = now

    return _enrich_build(store, record)


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    pipelines = list(store[_PIPELINES].values())
    builds = list(store[_BUILDS].values())

    total_pipelines = len(pipelines)
    active_pipelines = len([p for p in pipelines if p.get("status") == "active"])

    today = date.today()
    today_builds = [b for b in builds if b.get("created_at") and b["created_at"].date() == today]
    total_builds_today = len(today_builds)
    failed_builds_today = len([b for b in today_builds if b.get("status") == "failed"])

    running_builds = len([b for b in builds if b.get("status") == "running"])

    total_completed = len([b for b in builds if b.get("status") in ["success", "failed"]])
    success_count = len([b for b in builds if b.get("status") == "success"])
    success_rate = (success_count / total_completed * 100) if total_completed > 0 else 0.0

    sorted_builds = sorted(builds, key=lambda b: b.get("created_at") or datetime.min, reverse=True)
    recent_builds = [_enrich_build(store, b) for b in sorted_builds[:5]]

    return {
        "total_pipelines": total_pipelines,
        "active_pipelines": active_pipelines,
        "total_builds_today": total_builds_today,
        "success_rate": round(success_rate, 2),
        "running_builds": running_builds,
        "failed_builds_today": failed_builds_today,
        "recent_builds": recent_builds,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store[_ENVIRONMENTS]:
        return

    # Create environments
    env_dev = create_environment(store, EnvironmentCreate(
        name="Development",
        description="Development environment for feature testing",
        type="development",
        url="https://dev.example.com",
        variables={"DEBUG": "true", "LOG_LEVEL": "debug"}
    ))

    env_staging = create_environment(store, EnvironmentCreate(
        name="Staging",
        description="Staging environment for QA testing",
        type="staging",
        url="https://staging.example.com",
        variables={"DEBUG": "false", "LOG_LEVEL": "info"}
    ))

    env_prod = create_environment(store, EnvironmentCreate(
        name="Production",
        description="Production environment for live deployments",
        type="production",
        url="https://app.example.com",
        variables={"DEBUG": "false", "LOG_LEVEL": "warn"}
    ))

    # Create pipelines
    pipeline1 = create_pipeline(store, PipelineCreate(
        name="Frontend Application",
        description="React frontend build and deploy pipeline",
        repository_url="https://github.com/acme/frontend",
        branch="main",
        build_command="npm run build",
        test_command="npm test",
        environment_id=env_dev["id"],
        auto_deploy=True
    ))

    pipeline2 = create_pipeline(store, PipelineCreate(
        name="Backend API",
        description="Python FastAPI backend pipeline",
        repository_url="https://github.com/acme/backend-api",
        branch="develop",
        build_command="pip install -r requirements.txt && pytest",
        test_command="pytest --cov",
        environment_id=env_staging["id"],
        auto_deploy=False
    ))

    pipeline3 = create_pipeline(store, PipelineCreate(
        name="Mobile App",
        description="React Native mobile application pipeline",
        repository_url="https://github.com/acme/mobile-app",
        branch="main",
        build_command="npm install && npm run build:ios && npm run build:android",
        test_command="npm test",
        environment_id=env_prod["id"],
        auto_deploy=False
    ))

    pipeline4 = create_pipeline(store, PipelineCreate(
        name="Data Pipeline",
        description="ETL data processing pipeline",
        repository_url="https://github.com/acme/data-pipeline",
        branch="main",
        build_command="python setup.py build",
        test_command="pytest tests/",
        environment_id=env_dev["id"],
        auto_deploy=True
    ))

    # Create some builds
    if pipeline1:
        trigger_pipeline(store, pipeline1["id"], TriggerPipelineRequest(branch="main"))
        trigger_pipeline(store, pipeline1["id"], TriggerPipelineRequest(branch="feature/new-ui"))

    if pipeline2:
        trigger_pipeline(store, pipeline2["id"], TriggerPipelineRequest(branch="develop"))

    if pipeline3:
        trigger_pipeline(store, pipeline3["id"], TriggerPipelineRequest(branch="main"))

    # Update some build statuses for variety
    builds = list(store[_BUILDS].values())
    if len(builds) >= 1:
        builds[0]["status"] = "success"
        builds[0]["started_at"] = datetime.utcnow()
        builds[0]["finished_at"] = datetime.utcnow()
        builds[0]["duration_seconds"] = 125

    if len(builds) >= 2:
        builds[1]["status"] = "running"
        builds[1]["started_at"] = datetime.utcnow()

    if len(builds) >= 3:
        builds[2]["status"] = "failed"
        builds[2]["started_at"] = datetime.utcnow()
        builds[2]["finished_at"] = datetime.utcnow()
        builds[2]["duration_seconds"] = 45
        builds[2]["error_message"] = "Test suite failed: 3 tests failed"