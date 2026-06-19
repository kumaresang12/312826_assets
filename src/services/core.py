import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ResourceCreate, ResourceUpdate,
    PipelineCreate, PipelineUpdate,
)

RESOURCES_COLLECTION = "resources"
PIPELINES_COLLECTION = "pipelines"
EXECUTIONS_COLLECTION = "executions"


# =====================
# Resource Functions
# =====================

def create_resource(store: dict[str, Any], data: ResourceCreate) -> dict:
    # Check for duplicate name in same environment
    for existing in store[RESOURCES_COLLECTION].values():
        if existing["name"] == data.name and existing["environment"] == data.environment:
            return {"error": f"Resource with name '{data.name}' already exists in {data.environment} environment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "resource_type": data.resource_type,
        "environment": data.environment,
        "description": data.description,
        "configuration": data.configuration,
        "tags": data.tags or [],
        "status": "provisioning",
        "created_at": now,
        "updated_at": now,
    }
    store[RESOURCES_COLLECTION][record_id] = record
    return record


def get_resource(store: dict[str, Any], resource_id: str) -> Optional[dict]:
    return store[RESOURCES_COLLECTION].get(resource_id)


def get_resources(
    store: dict[str, Any],
    search: str = None,
    resource_type: str = None,
    status: str = None,
    environment: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[RESOURCES_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by resource_type
    if resource_type:
        items = [i for i in items if i.get("resource_type") == resource_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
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
    }


def update_resource(store: dict[str, Any], resource_id: str, data: ResourceUpdate) -> Optional[dict]:
    record = store[RESOURCES_COLLECTION].get(resource_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_resource(store: dict[str, Any], resource_id: str) -> bool:
    if resource_id not in store[RESOURCES_COLLECTION]:
        return False
    del store[RESOURCES_COLLECTION][resource_id]
    return True


# =====================
# Pipeline Functions
# =====================

def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> dict:
    # Check for duplicate name
    for existing in store[PIPELINES_COLLECTION].values():
        if existing["name"] == data.name:
            return {"error": f"Pipeline with name '{data.name}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "target_environment": data.target_environment,
        "iac_framework": data.iac_framework,
        "repository_url": data.repository_url,
        "auto_deploy": data.auto_deploy,
        "status": "idle",
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PIPELINES_COLLECTION][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store[PIPELINES_COLLECTION].get(pipeline_id)


def get_pipelines(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    environment: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[PIPELINES_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by target_environment
    if environment:
        items = [i for i in items if i.get("target_environment") == environment]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "last_run_at":
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    else:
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
    }


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    record = store[PIPELINES_COLLECTION].get(pipeline_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store[PIPELINES_COLLECTION]:
        return False
    
    # Cascade delete related executions
    executions_to_delete = [
        exec_id for exec_id, exec_data in store[EXECUTIONS_COLLECTION].items()
        if exec_data.get("pipeline_id") == pipeline_id
    ]
    for exec_id in executions_to_delete:
        del store[EXECUTIONS_COLLECTION][exec_id]
    
    del store[PIPELINES_COLLECTION][pipeline_id]
    return True


def _next_execution_number(store: dict[str, Any]) -> str:
    count = len(store[EXECUTIONS_COLLECTION])
    return f"EXE-{count + 1:03d}"


def trigger_pipeline(store: dict[str, Any], pipeline_id: str) -> dict:
    pipeline = store[PIPELINES_COLLECTION].get(pipeline_id)
    if not pipeline:
        return {"error": "Pipeline not found", "status_code": 404}
    
    if pipeline["status"] == "running":
        return {"error": "Pipeline is already running", "status_code": 422}
    
    # Create execution
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    execution = {
        "id": record_id,
        "execution_number": _next_execution_number(store),
        "pipeline_id": pipeline_id,
        "pipeline_name": pipeline["name"],
        "status": "pending",
        "started_at": now,
        "finished_at": None,
        "duration_seconds": None,
        "logs": None,
        "created_at": now,
        "updated_at": now,
    }
    store[EXECUTIONS_COLLECTION][record_id] = execution
    
    # Update pipeline status
    pipeline["status"] = "running"
    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now
    
    return execution


# =====================
# Execution Functions
# =====================

def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    execution = store[EXECUTIONS_COLLECTION].get(execution_id)
    if not execution:
        return None
    
    # Ensure pipeline_name is included
    pipeline = store[PIPELINES_COLLECTION].get(execution.get("pipeline_id"))
    if pipeline:
        execution["pipeline_name"] = pipeline["name"]
    
    return execution


def get_executions(
    store: dict[str, Any],
    pipeline_id: str = None,
    status: str = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[EXECUTIONS_COLLECTION].values())
    
    # Ensure pipeline_name is included
    for item in items:
        pipeline = store[PIPELINES_COLLECTION].get(item.get("pipeline_id"))
        if pipeline:
            item["pipeline_name"] = pipeline["name"]
    
    # Filter by pipeline_id
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["started_at", "finished_at"]:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    else:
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
    }


def cancel_execution(store: dict[str, Any], execution_id: str) -> dict:
    execution = store[EXECUTIONS_COLLECTION].get(execution_id)
    if not execution:
        return {"error": "Execution not found", "status_code": 404}
    
    if execution["status"] not in ["pending", "running"]:
        return {"error": f"Cannot cancel execution in '{execution['status']}' status", "status_code": 422}
    
    now = datetime.utcnow()
    execution["status"] = "cancelled"
    execution["finished_at"] = now
    execution["updated_at"] = now
    
    # Calculate duration
    if execution.get("started_at"):
        duration = (now - execution["started_at"]).total_seconds()
        execution["duration_seconds"] = int(duration)
    
    # Ensure pipeline_name is included
    pipeline = store[PIPELINES_COLLECTION].get(execution.get("pipeline_id"))
    if pipeline:
        execution["pipeline_name"] = pipeline["name"]
    
    return execution


# =====================
# Dashboard Functions
# =====================

def get_dashboard_summary(store: dict[str, Any]) -> dict:
    resources = list(store[RESOURCES_COLLECTION].values())
    pipelines = list(store[PIPELINES_COLLECTION].values())
    executions = list(store[EXECUTIONS_COLLECTION].values())
    
    # Resource counts
    total_resources = len(resources)
    active_resources = sum(1 for r in resources if r.get("status") == "active")
    failed_resources = sum(1 for r in resources if r.get("status") == "failed")
    
    # Resources by type
    resources_by_type = {
        "network": sum(1 for r in resources if r.get("resource_type") == "network"),
        "compute": sum(1 for r in resources if r.get("resource_type") == "compute"),
        "storage": sum(1 for r in resources if r.get("resource_type") == "storage"),
        "security": sum(1 for r in resources if r.get("resource_type") == "security"),
    }
    
    # Pipeline counts
    total_pipelines = len(pipelines)
    running_pipelines = sum(1 for p in pipelines if p.get("status") == "running")
    
    # Recent executions (last 5, sorted by started_at desc)
    # Ensure pipeline_name is included
    for exec_item in executions:
        pipeline = store[PIPELINES_COLLECTION].get(exec_item.get("pipeline_id"))
        if pipeline:
            exec_item["pipeline_name"] = pipeline["name"]
    
    sorted_executions = sorted(
        executions,
        key=lambda e: e.get("started_at") or datetime.min,
        reverse=True
    )
    recent_executions = sorted_executions[:5]
    
    return {
        "total_resources": total_resources,
        "active_resources": active_resources,
        "failed_resources": failed_resources,
        "total_pipelines": total_pipelines,
        "running_pipelines": running_pipelines,
        "recent_executions": recent_executions,
        "resources_by_type": resources_by_type,
    }


# =====================
# Seed Data
# =====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[RESOURCES_COLLECTION]:
        return  # Already seeded
    
    # Create sample resources
    create_resource(store, ResourceCreate(
        name="Production VPC",
        resource_type="network",
        environment="production",
        description="Main production virtual private cloud with multi-AZ setup",
        configuration={"cidr_block": "10.0.0.0/16", "availability_zones": ["us-east-1a", "us-east-1b"]},
        tags=["networking", "core-infrastructure"]
    ))
    
    create_resource(store, ResourceCreate(
        name="Web Server Cluster",
        resource_type="compute",
        environment="production",
        description="Auto-scaling EC2 cluster for web application",
        configuration={"instance_type": "t3.large", "min_instances": 2, "max_instances": 10},
        tags=["compute", "web-tier"]
    ))
    
    create_resource(store, ResourceCreate(
        name="Application Data Store",
        resource_type="storage",
        environment="production",
        description="S3 bucket for application data and assets",
        configuration={"bucket_name": "app-data-prod", "versioning": True, "encryption": "AES256"},
        tags=["storage", "data"]
    ))
    
    create_resource(store, ResourceCreate(
        name="WAF Security Rules",
        resource_type="security",
        environment="production",
        description="Web application firewall with DDoS protection",
        configuration={"rules": ["SQLi-protection", "XSS-protection"], "rate_limit": 1000},
        tags=["security", "compliance"]
    ))
    
    create_resource(store, ResourceCreate(
        name="Development VPC",
        resource_type="network",
        environment="development",
        description="Development environment network",
        configuration={"cidr_block": "10.1.0.0/16", "availability_zones": ["us-east-1a"]},
        tags=["networking", "dev"]
    ))
    
    # Update some resources to active status
    for resource_id, resource in store[RESOURCES_COLLECTION].items():
        if resource["name"] in ["Production VPC", "Web Server Cluster", "Application Data Store"]:
            resource["status"] = "active"
    
    # Create sample pipelines
    pipeline1 = create_pipeline(store, PipelineCreate(
        name="Infrastructure Deploy Pipeline",
        description="Main Terraform pipeline for core infrastructure",
        target_environment="production",
        iac_framework="terraform",
        repository_url="https://github.com/company/infra-terraform",
        auto_deploy=False
    ))
    
    pipeline2 = create_pipeline(store, PipelineCreate(
        name="Development Environment Setup",
        description="Pulumi pipeline for development environments",
        target_environment="development",
        iac_framework="pulumi",
        repository_url="https://github.com/company/dev-pulumi",
        auto_deploy=True
    ))
    
    create_pipeline(store, PipelineCreate(
        name="Staging CloudFormation Deploy",
        description="AWS CloudFormation deployment for staging",
        target_environment="staging",
        iac_framework="cloudformation",
        repository_url="https://github.com/company/staging-cfn",
        auto_deploy=False
    ))
    
    # Trigger some pipeline executions for demo data
    if pipeline1 and "id" in pipeline1:
        trigger_pipeline(store, pipeline1["id"])
        # Mark execution as success
        for exec_id, execution in store[EXECUTIONS_COLLECTION].items():
            if execution.get("pipeline_id") == pipeline1["id"]:
                execution["status"] = "success"
                execution["finished_at"] = datetime.utcnow()
                execution["duration_seconds"] = 245
                execution["logs"] = "Terraform apply completed successfully. 15 resources created."
                # Reset pipeline status
                pipeline = store[PIPELINES_COLLECTION].get(pipeline1["id"])
                if pipeline:
                    pipeline["status"] = "success"
    
    if pipeline2 and "id" in pipeline2:
        trigger_pipeline(store, pipeline2["id"])