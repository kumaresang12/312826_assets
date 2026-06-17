import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    PipelineCreate,
    EnvironmentCreate, EnvironmentUpdate
)


# Collection keys
PROJECTS_COLLECTION = "projects"
PIPELINES_COLLECTION = "pipelines"
ENVIRONMENTS_COLLECTION = "environments"


# Helper to generate pipeline number
def _next_pipeline_number(store: dict[str, Any]) -> str:
    count = len(store[PIPELINES_COLLECTION])
    return f"BLD-{count + 1:04d}"


# Helper to get project name
def _get_project_name(store: dict[str, Any], project_id: str) -> Optional[str]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    return project.get("name") if project else None


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Check for unique name
    for project in store[PROJECTS_COLLECTION].values():
        if project.get("name") == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store[PROJECTS_COLLECTION].get(project_id)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    framework: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by framework
    if framework:
        items = [i for i in items if i.get("framework") == framework]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[Union[dict, str]]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if changing
    if "name" in update_data and update_data["name"] != record.get("name"):
        for project in store[PROJECTS_COLLECTION].values():
            if project.get("name") == update_data["name"] and project.get("id") != project_id:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete pipelines
    pipelines_to_delete = [
        pid for pid, p in store[PIPELINES_COLLECTION].items()
        if p.get("project_id") == project_id
    ]
    for pid in pipelines_to_delete:
        del store[PIPELINES_COLLECTION][pid]
    
    # Cascade delete environments
    envs_to_delete = [
        eid for eid, e in store[ENVIRONMENTS_COLLECTION].items()
        if e.get("project_id") == project_id
    ]
    for eid in envs_to_delete:
        del store[ENVIRONMENTS_COLLECTION][eid]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Pipeline Functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> Optional[dict]:
    # Verify project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project_name = _get_project_name(store, data.project_id)
    
    record = {
        "id": record_id,
        "project_id": data.project_id,
        "project_name": project_name,
        "pipeline_number": _next_pipeline_number(store),
        "branch": data.branch,
        "commit_sha": data.commit_sha,
        "commit_message": data.commit_message,
        "status": "pending",
        "trigger_type": data.trigger_type,
        "duration_seconds": None,
        "started_at": None,
        "finished_at": None,
        "logs": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PIPELINES_COLLECTION][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    record = store[PIPELINES_COLLECTION].get(pipeline_id)
    if record:
        # Add project_name
        record["project_name"] = _get_project_name(store, record.get("project_id"))
    return record


def get_pipelines(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    trigger_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PIPELINES_COLLECTION].values())
    
    # Add project_name to each item
    for item in items:
        item["project_name"] = _get_project_name(store, item.get("project_id"))
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by trigger_type
    if trigger_type:
        items = [i for i in items if i.get("trigger_type") == trigger_type]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store[PIPELINES_COLLECTION]:
        return False
    
    # Update environments referencing this pipeline
    for env in store[ENVIRONMENTS_COLLECTION].values():
        if env.get("last_deployed_pipeline_id") == pipeline_id:
            env["last_deployed_pipeline_id"] = None
    
    del store[PIPELINES_COLLECTION][pipeline_id]
    return True


def cancel_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[Union[dict, str]]:
    record = store[PIPELINES_COLLECTION].get(pipeline_id)
    if not record:
        return None
    
    if record.get("status") not in ["pending", "running"]:
        return "invalid_status"
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    record["finished_at"] = datetime.utcnow()
    
    # Calculate duration if started
    if record.get("started_at"):
        started = record["started_at"]
        finished = record["finished_at"]
        record["duration_seconds"] = int((finished - started).total_seconds())
    
    record["project_name"] = _get_project_name(store, record.get("project_id"))
    return record


def retry_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[Union[dict, str]]:
    record = store[PIPELINES_COLLECTION].get(pipeline_id)
    if not record:
        return None
    
    if record.get("status") not in ["failed", "cancelled"]:
        return "invalid_status"
    
    # Create new pipeline with same configuration
    new_record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project_name = _get_project_name(store, record.get("project_id"))
    
    new_record = {
        "id": new_record_id,
        "project_id": record.get("project_id"),
        "project_name": project_name,
        "pipeline_number": _next_pipeline_number(store),
        "branch": record.get("branch"),
        "commit_sha": record.get("commit_sha"),
        "commit_message": record.get("commit_message"),
        "status": "pending",
        "trigger_type": record.get("trigger_type"),
        "duration_seconds": None,
        "started_at": None,
        "finished_at": None,
        "logs": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PIPELINES_COLLECTION][new_record_id] = new_record
    return new_record


# Environment Functions
def create_environment(store: dict[str, Any], data: EnvironmentCreate) -> Optional[Union[dict, str]]:
    # Verify project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        return None
    
    # Check for unique (project_id, name) combination
    for env in store[ENVIRONMENTS_COLLECTION].values():
        if env.get("project_id") == data.project_id and env.get("name") == data.name:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project_name = _get_project_name(store, data.project_id)
    
    record = {
        "id": record_id,
        "project_id": data.project_id,
        "project_name": project_name,
        "name": data.name,
        "type": data.type,
        "url": data.url,
        "current_version": None,
        "last_deployed_at": None,
        "last_deployed_pipeline_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ENVIRONMENTS_COLLECTION][record_id] = record
    return record


def get_environment(store: dict[str, Any], environment_id: str) -> Optional[dict]:
    record = store[ENVIRONMENTS_COLLECTION].get(environment_id)
    if record:
        record["project_name"] = _get_project_name(store, record.get("project_id"))
    return record


def get_environments(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    env_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ENVIRONMENTS_COLLECTION].values())
    
    # Add project_name to each item
    for item in items:
        item["project_name"] = _get_project_name(store, item.get("project_id"))
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by type
    if env_type:
        items = [i for i in items if i.get("type") == env_type]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_environment(store: dict[str, Any], environment_id: str, data: EnvironmentUpdate) -> Optional[Union[dict, str]]:
    record = store[ENVIRONMENTS_COLLECTION].get(environment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique (project_id, name) if changing name
    if "name" in update_data and update_data["name"] != record.get("name"):
        for env in store[ENVIRONMENTS_COLLECTION].values():
            if (env.get("project_id") == record.get("project_id") 
                and env.get("name") == update_data["name"] 
                and env.get("id") != environment_id):
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["project_name"] = _get_project_name(store, record.get("project_id"))
    return record


def delete_environment(store: dict[str, Any], environment_id: str) -> bool:
    if environment_id not in store[ENVIRONMENTS_COLLECTION]:
        return False
    del store[ENVIRONMENTS_COLLECTION][environment_id]
    return True


def deploy_to_environment(store: dict[str, Any], environment_id: str, pipeline_id: str) -> Optional[Union[dict, str]]:
    record = store[ENVIRONMENTS_COLLECTION].get(environment_id)
    if not record:
        return None
    
    pipeline = store[PIPELINES_COLLECTION].get(pipeline_id)
    if not pipeline:
        return "pipeline_not_found"
    
    if pipeline.get("status") != "success":
        return "pipeline_not_success"
    
    now = datetime.utcnow()
    record["current_version"] = pipeline.get("commit_sha")
    record["last_deployed_at"] = now
    record["last_deployed_pipeline_id"] = pipeline_id
    record["updated_at"] = now
    record["project_name"] = _get_project_name(store, record.get("project_id"))
    return record


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[PROJECTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample projects
    from src.schemas import ProjectCreate, PipelineCreate, EnvironmentCreate
    
    # Project 1: React E-commerce Platform
    project1_data = ProjectCreate(
        name="E-commerce Platform",
        description="Modern e-commerce platform built with React and TypeScript",
        framework="react",
        node_version="18.17.0",
        repository_url="https://github.com/acme/ecommerce-platform",
        status="active",
        build_command="npm run build",
        output_directory="dist"
    )
    project1 = create_project(store, project1_data)
    
    # Project 2: Vue Admin Dashboard
    project2_data = ProjectCreate(
        name="Admin Dashboard",
        description="Internal admin dashboard for managing business operations",
        framework="vue",
        node_version="20.10.0",
        repository_url="https://github.com/acme/admin-dashboard",
        status="active",
        build_command="npm run build",
        output_directory="dist"
    )
    project2 = create_project(store, project2_data)
    
    # Project 3: Next.js Marketing Site
    project3_data = ProjectCreate(
        name="Marketing Website",
        description="Company marketing website with SEO optimization",
        framework="nextjs",
        node_version="20.10.0",
        repository_url="https://github.com/acme/marketing-site",
        status="active",
        build_command="npm run build",
        output_directory=".next"
    )
    project3 = create_project(store, project3_data)
    
    # Project 4: Angular Internal Tool (draft)
    project4_data = ProjectCreate(
        name="Internal Analytics Tool",
        description="Analytics dashboard for internal metrics",
        framework="angular",
        node_version="18.17.0",
        repository_url="https://github.com/acme/analytics-tool",
        status="draft",
        build_command="ng build --configuration=production",
        output_directory="dist/analytics"
    )
    project4 = create_project(store, project4_data)
    
    # Create sample pipelines
    # Successful pipeline for project1
    pipeline1_data = PipelineCreate(
        project_id=project1["id"],
        branch="main",
        commit_sha="a1b2c3d4e5f6789012345678901234567890abcd",
        commit_message="feat: Add shopping cart functionality",
        trigger_type="push"
    )
    pipeline1 = create_pipeline(store, pipeline1_data)
    # Mark as success
    pipeline1["status"] = "success"
    pipeline1["started_at"] = datetime.utcnow()
    pipeline1["finished_at"] = datetime.utcnow()
    pipeline1["duration_seconds"] = 245
    pipeline1["logs"] = "Build completed successfully.\nAll tests passed.\nDeployment ready."
    
    # Running pipeline for project1
    pipeline2_data = PipelineCreate(
        project_id=project1["id"],
        branch="feature/payment-integration",
        commit_sha="b2c3d4e5f67890123456789012345678901abcde",
        commit_message="feat: Integrate Stripe payment gateway",
        trigger_type="pull_request"
    )
    pipeline2 = create_pipeline(store, pipeline2_data)
    pipeline2["status"] = "running"
    pipeline2["started_at"] = datetime.utcnow()
    pipeline2["logs"] = "Installing dependencies...\nRunning tests..."
    
    # Failed pipeline for project2
    pipeline3_data = PipelineCreate(
        project_id=project2["id"],
        branch="main",
        commit_sha="c3d4e5f678901234567890123456789012abcdef",
        commit_message="fix: Resolve authentication bug",
        trigger_type="manual"
    )
    pipeline3 = create_pipeline(store, pipeline3_data)
    pipeline3["status"] = "failed"
    pipeline3["started_at"] = datetime.utcnow()
    pipeline3["finished_at"] = datetime.utcnow()
    pipeline3["duration_seconds"] = 89
    pipeline3["logs"] = "Build started...\nError: Test suite failed.\n3 tests failing."
    
    # Successful pipeline for project3
    pipeline4_data = PipelineCreate(
        project_id=project3["id"],
        branch="main",
        commit_sha="d4e5f6789012345678901234567890123abcdefg",
        commit_message="chore: Update dependencies",
        trigger_type="scheduled"
    )
    pipeline4 = create_pipeline(store, pipeline4_data)
    pipeline4["status"] = "success"
    pipeline4["started_at"] = datetime.utcnow()
    pipeline4["finished_at"] = datetime.utcnow()
    pipeline4["duration_seconds"] = 312
    pipeline4["logs"] = "Build completed.\nAll 156 tests passed.\nBundle size: 1.2MB"
    
    # Create sample environments
    # Environments for project1
    env1_data = EnvironmentCreate(
        project_id=project1["id"],
        name="Development",
        type="development",
        url="https://dev.ecommerce.acme.com"
    )
    env1 = create_environment(store, env1_data)
    
    env2_data = EnvironmentCreate(
        project_id=project1["id"],
        name="Staging",
        type="staging",
        url="https://staging.ecommerce.acme.com"
    )
    env2 = create_environment(store, env2_data)
    env2["current_version"] = pipeline1["commit_sha"]
    env2["last_deployed_at"] = datetime.utcnow()
    env2["last_deployed_pipeline_id"] = pipeline1["id"]
    
    env3_data = EnvironmentCreate(
        project_id=project1["id"],
        name="Production",
        type="production",
        url="https://shop.acme.com"
    )
    create_environment(store, env3_data)
    
    # Environments for project2
    env4_data = EnvironmentCreate(
        project_id=project2["id"],
        name="Development",
        type="development",
        url="https://dev-admin.acme.internal"
    )
    create_environment(store, env4_data)
    
    env5_data = EnvironmentCreate(
        project_id=project2["id"],
        name="Production",
        type="production",
        url="https://admin.acme.internal"
    )
    create_environment(store, env5_data)
    
    # Environments for project3
    env6_data = EnvironmentCreate(
        project_id=project3["id"],
        name="Preview",
        type="staging",
        url="https://preview.acme.com"
    )
    env6 = create_environment(store, env6_data)
    env6["current_version"] = pipeline4["commit_sha"]
    env6["last_deployed_at"] = datetime.utcnow()
    env6["last_deployed_pipeline_id"] = pipeline4["id"]
    
    env7_data = EnvironmentCreate(
        project_id=project3["id"],
        name="Production",
        type="production",
        url="https://www.acme.com"
    )
    create_environment(store, env7_data)