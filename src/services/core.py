import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    PipelineCreate,
    PipelineUpdate,
    EnvironmentCreate,
    EnvironmentUpdate,
    TriggerBuildRequest,
)
from src.database import get_store

_PIPELINES = "pipelines"
_BUILDS = "builds"
_ENVIRONMENTS = "environments"


# Helper functions
def _get_environment_name(store: dict[str, Any], environment_id: Optional[str]) -> Optional[str]:
    if not environment_id:
        return None
    env = store[_ENVIRONMENTS].get(environment_id)
    return env["name"] if env else None


def _get_pipeline_name(store: dict[str, Any], pipeline_id: str) -> Optional[str]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    return pipeline["name"] if pipeline else None


def _get_pipeline_count_for_environment(store: dict[str, Any], environment_id: str) -> int:
    count = 0
    for pipeline in store[_PIPELINES].values():
        if pipeline.get("environment_id") == environment_id:
            count += 1
    return count


def _check_pipeline_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for pipeline_id, pipeline in store[_PIPELINES].items():
        if pipeline["name"].lower() == name_lower:
            if exclude_id and pipeline_id == exclude_id:
                continue
            return False
    return True


def _check_environment_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for env_id, env in store[_ENVIRONMENTS].items():
        if env["name"].lower() == name_lower:
            if exclude_id and env_id == exclude_id:
                continue
            return False
    return True


def _get_next_build_number(store: dict[str, Any], pipeline_id: str) -> int:
    max_num = 0
    for build in store[_BUILDS].values():
        if build["pipeline_id"] == pipeline_id:
            if build["build_number"] > max_num:
                max_num = build["build_number"]
    return max_num + 1


def _enrich_pipeline(store: dict[str, Any], pipeline: dict) -> dict:
    enriched = pipeline.copy()
    enriched["environment_name"] = _get_environment_name(store, pipeline.get("environment_id"))
    return enriched


def _enrich_build(store: dict[str, Any], build: dict) -> dict:
    enriched = build.copy()
    enriched["pipeline_name"] = _get_pipeline_name(store, build["pipeline_id"])
    return enriched


def _enrich_environment(store: dict[str, Any], environment: dict) -> dict:
    enriched = environment.copy()
    enriched["pipeline_count"] = _get_pipeline_count_for_environment(store, environment["id"])
    return enriched


# Pipeline functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> Optional[dict]:
    if not _check_pipeline_name_unique(store, data.name):
        return {"error": "duplicate"}
    
    if data.environment_id:
        if data.environment_id not in store[_ENVIRONMENTS]:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "repository_url": data.repository_url,
        "branch": data.branch,
        "build_command": data.build_command,
        "test_command": data.test_command,
        "environment_id": data.environment_id,
        "auto_deploy": data.auto_deploy,
        "status": "active",
        "last_run_at": None,
        "last_build_status": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES][record_id] = record
    return _enrich_pipeline(store, record)


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None
    return _enrich_pipeline(store, pipeline)


def get_pipelines(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    environment_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_PIPELINES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if environment_id:
        items = [i for i in items if i.get("environment_id") == environment_id]
    
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) and sort_by in ["name", "status"] else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_pipeline(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        if not _check_pipeline_name_unique(store, update_data["name"], exclude_id=pipeline_id):
            return {"error": "duplicate"}
    
    if "environment_id" in update_data and update_data["environment_id"] is not None:
        if update_data["environment_id"] not in store[_ENVIRONMENTS]:
            return {"error": "env_not_found"}
    
    for field, value in update_data.items():
        pipeline[field] = value
    
    pipeline["updated_at"] = datetime.utcnow()
    return _enrich_pipeline(store, pipeline)


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store[_PIPELINES]:
        return False
    
    del store[_PIPELINES][pipeline_id]
    
    builds_to_delete = [
        bid for bid, build in store[_BUILDS].items()
        if build["pipeline_id"] == pipeline_id
    ]
    for bid in builds_to_delete:
        del store[_BUILDS][bid]
    
    return True


def trigger_pipeline(
    store: dict[str, Any],
    pipeline_id: str,
    data: Optional[TriggerBuildRequest] = None,
) -> Optional[dict]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None
    
    build_number = _get_next_build_number(store, pipeline_id)
    now = datetime.utcnow()
    
    branch = data.branch if data and data.branch else pipeline["branch"]
    commit_sha = data.commit_sha if data and data.commit_sha else None
    
    build_id = str(uuid.uuid4())
    build = {
        "id": build_id,
        "pipeline_id": pipeline_id,
        "build_number": build_number,
        "branch": branch,
        "commit_sha": commit_sha,
        "commit_message": None,
        "status": "pending",
        "started_at": None,
        "finished_at": None,
        "duration_seconds": None,
        "logs": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_BUILDS][build_id] = build
    
    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now
    
    return _enrich_build(store, build)


# Build functions
def get_build(store: dict[str, Any], build_id: str) -> Optional[dict]:
    build = store[_BUILDS].get(build_id)
    if not build:
        return None
    return _enrich_build(store, build)


def get_builds(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    status: Optional[str] = None,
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
    
    reverse = order == "desc"
    
    def sort_key(item):
        if sort_by == "duration":
            val = item.get("duration_seconds")
            return val if val is not None else -1
        val = item.get(sort_by)
        if val is None:
            return "" if sort_by == "status" else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_build(store, b) for b in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def cancel_build(store: dict[str, Any], build_id: str) -> Optional[dict]:
    build = store[_BUILDS].get(build_id)
    if not build:
        return None
    
    if build["status"] not in ["pending", "running"]:
        return {"error": "invalid_status"}
    
    now = datetime.utcnow()
    build["status"] = "cancelled"
    build["finished_at"] = now
    build["updated_at"] = now
    
    if build["started_at"]:
        delta = now - build["started_at"]
        build["duration_seconds"] = int(delta.total_seconds())
    
    pipeline = store[_PIPELINES].get(build["pipeline_id"])
    if pipeline:
        pipeline["last_build_status"] = "cancelled"
        pipeline["updated_at"] = now
    
    return _enrich_build(store, build)


# Environment functions
def create_environment(store: dict[str, Any], data: EnvironmentCreate) -> dict:
    if not _check_environment_name_unique(store, data.name):
        return {"error": "duplicate"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "type": data.type,
        "url": data.url,
        "variables": data.variables,
        "created_at": now,
        "updated_at": now,
    }
    store[_ENVIRONMENTS][record_id] = record
    return _enrich_environment(store, record)


def get_environment(store: dict[str, Any], environment_id: str) -> Optional[dict]:
    env = store[_ENVIRONMENTS].get(environment_id)
    if not env:
        return None
    return _enrich_environment(store, env)


def get_environments(
    store: dict[str, Any],
    search: Optional[str] = None,
    env_type: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ENVIRONMENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if env_type:
        items = [i for i in items if i.get("type") == env_type]
    
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if sort_by in ["name", "type"] else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_environment(store, e) for e in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_environment(store: dict[str, Any], environment_id: str, data: EnvironmentUpdate) -> Optional[dict]:
    env = store[_ENVIRONMENTS].get(environment_id)
    if not env:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        if not _check_environment_name_unique(store, update_data["name"], exclude_id=environment_id):
            return {"error": "duplicate"}
    
    for field, value in update_data.items():
        env[field] = value
    
    env["updated_at"] = datetime.utcnow()
    return _enrich_environment(store, env)


def delete_environment(store: dict[str, Any], environment_id: str) -> bool:
    if environment_id not in store[_ENVIRONMENTS]:
        return False
    
    del store[_ENVIRONMENTS][environment_id]
    
    for pipeline in store[_PIPELINES].values():
        if pipeline.get("environment_id") == environment_id:
            pipeline["environment_id"] = None
            pipeline["updated_at"] = datetime.utcnow()
    
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_ENVIRONMENTS]:
        return
    
    env1_id = str(uuid.uuid4())
    env2_id = str(uuid.uuid4())
    env3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[_ENVIRONMENTS][env1_id] = {
        "id": env1_id,
        "name": "Development",
        "description": "Development environment for testing new features",
        "type": "development",
        "url": "https://dev.example.com",
        "variables": {"DEBUG": "true", "LOG_LEVEL": "debug"},
        "created_at": now,
        "updated_at": now,
    }
    
    store[_ENVIRONMENTS][env2_id] = {
        "id": env2_id,
        "name": "Staging",
        "description": "Pre-production environment for QA testing",
        "type": "staging",
        "url": "https://staging.example.com",
        "variables": {"DEBUG": "false", "LOG_LEVEL": "info"},
        "created_at": now,
        "updated_at": now,
    }
    
    store[_ENVIRONMENTS][env3_id] = {
        "id": env3_id,
        "name": "Production",
        "description": "Live production environment",
        "type": "production",
        "url": "https://www.example.com",
        "variables": {"DEBUG": "false", "LOG_LEVEL": "warn"},
        "created_at": now,
        "updated_at": now,
    }
    
    pipeline1_id = str(uuid.uuid4())
    pipeline2_id = str(uuid.uuid4())
    pipeline3_id = str(uuid.uuid4())
    
    store[_PIPELINES][pipeline1_id] = {
        "id": pipeline1_id,
        "name": "Frontend Web App",
        "description": "React frontend application build pipeline",
        "repository_url": "https://github.com/example/frontend-app",
        "branch": "main",
        "build_command": "npm run build",
        "test_command": "npm test",
        "environment_id": env2_id,
        "auto_deploy": True,
        "status": "active",
        "last_run_at": now,
        "last_build_status": "success",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PIPELINES][pipeline2_id] = {
        "id": pipeline2_id,
        "name": "Backend API Service",
        "description": "Python FastAPI backend service pipeline",
        "repository_url": "https://github.com/example/backend-api",
        "branch": "develop",
        "build_command": "python -m build",
        "test_command": "pytest",
        "environment_id": env1_id,
        "auto_deploy": False,
        "status": "active",
        "last_run_at": None,
        "last_build_status": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PIPELINES][pipeline3_id] = {
        "id": pipeline3_id,
        "name": "Mobile App",
        "description": "React Native mobile application pipeline",
        "repository_url": "https://github.com/example/mobile-app",
        "branch": "main",
        "build_command": "npx react-native build",
        "test_command": "npm test",
        "environment_id": None,
        "auto_deploy": False,
        "status": "inactive",
        "last_run_at": None,
        "last_build_status": None,
        "created_at": now,
        "updated_at": now,
    }
    
    build1_id = str(uuid.uuid4())
    build2_id = str(uuid.uuid4())
    build3_id = str(uuid.uuid4())
    
    store[_BUILDS][build1_id] = {
        "id": build1_id,
        "pipeline_id": pipeline1_id,
        "build_number": 1,
        "branch": "main",
        "commit_sha": "a1b2c3d4e5f6789012345678901234567890abcd",
        "commit_message": "feat: Add new dashboard component",
        "status": "success",
        "started_at": now,
        "finished_at": now,
        "duration_seconds": 145,
        "logs": "Build started...\nInstalling dependencies...\nRunning tests...\nBuild completed successfully.",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_BUILDS][build2_id] = {
        "id": build2_id,
        "pipeline_id": pipeline1_id,
        "build_number": 2,
        "branch": "feature/auth",
        "commit_sha": "b2c3d4e5f67890123456789012345678901abcde",
        "commit_message": "feat: Implement OAuth2 login",
        "status": "running",
        "started_at": now,
        "finished_at": None,
        "duration_seconds": None,
        "logs": "Build started...\nInstalling dependencies...",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_BUILDS][build3_id] = {
        "id": build3_id,
        "pipeline_id": pipeline1_id,
        "build_number": 3,
        "branch": "main",
        "commit_sha": "c3d4e5f678901234567890123456789012abcdef",
        "commit_message": "fix: Resolve memory leak in cache",
        "status": "pending",
        "started_at": None,
        "finished_at": None,
        "duration_seconds": None,
        "logs": None,
        "created_at": now,
        "updated_at": now,
    }