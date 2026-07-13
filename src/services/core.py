import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import PipelineRequest, ExecutionRequest

_PIPELINES = "pipelines"
_EXECUTIONS = "executions"
_DEPLOYMENTS = "deployments"

# Pipeline functions
def create_pipeline(store: dict[str, Any], data: PipelineRequest) -> dict:
    # Check for unique name
    for pipeline in store[_PIPELINES].values():
        if pipeline["name"] == data.name:
            raise HTTPException(status_code=422, detail="Pipeline name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_execution_at": None,
        "execution_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES][record_id] = record
    return record

def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store[_PIPELINES].get(pipeline_id)

def get_pipelines(store: dict[str, Any], search: str = None, status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PIPELINES].values())

    # Search by name or repository
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or 
                search_lower in str(i.get("repository", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "updated_at":
        items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "pipelines": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineRequest) -> Optional[dict]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None
    
    # Check for unique name if being changed
    if data.name != record["name"]:
        for pid, pipeline in store[_PIPELINES].items():
            if pid != pipeline_id and pipeline["name"] == data.name:
                raise HTTPException(status_code=422, detail="Pipeline name must be unique")
    
    # Validate status transitions
    current_status = record["status"]
    new_status = data.status
    
    # Cannot reactivate from inactive to active directly
    if current_status == "inactive" and new_status == "active":
        raise HTTPException(status_code=422, detail="Cannot reactivate pipeline from inactive status")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store[_PIPELINES]:
        return False
    
    # Cascade delete executions and deployments
    executions_to_delete = [
        eid for eid, execution in store[_EXECUTIONS].items()
        if execution["pipeline_id"] == pipeline_id
    ]
    for eid in executions_to_delete:
        del store[_EXECUTIONS][eid]
    
    deployments_to_delete = [
        did for did, deployment in store[_DEPLOYMENTS].items()
        if deployment["pipeline_id"] == pipeline_id
    ]
    for did in deployments_to_delete:
        del store[_DEPLOYMENTS][did]
    
    del store[_PIPELINES][pipeline_id]
    return True

# Execution functions
def _next_execution_number(store: dict[str, Any], pipeline_id: str) -> str:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return "EX-1"
    count = pipeline["execution_count"]
    return f"EX-{count + 1}"

def create_execution(store: dict[str, Any], data: ExecutionRequest) -> dict:
    # Verify pipeline exists
    pipeline = store[_PIPELINES].get(data.pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    execution_number = _next_execution_number(store, data.pipeline_id)
    
    record = {
        "id": record_id,
        "pipeline_id": data.pipeline_id,
        "execution_number": execution_number,
        "trigger": data.trigger,
        "status": "pending",
        "branch": data.branch,
        "commit_sha": data.commit_sha,
        "tag": data.tag,
        "started_at": now,
        "completed_at": None,
        "duration_seconds": None,
        "build_logs": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXECUTIONS][record_id] = record
    
    # Update pipeline execution count and last execution time
    pipeline["execution_count"] += 1
    pipeline["last_execution_at"] = now
    pipeline["updated_at"] = now
    
    return record

def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    execution = store[_EXECUTIONS].get(execution_id)
    if execution:
        # Compute duration if completed
        if execution["completed_at"] and execution["started_at"]:
            duration = (execution["completed_at"] - execution["started_at"]).total_seconds()
            execution["duration_seconds"] = int(duration)
    return execution

def get_executions(store: dict[str, Any], pipeline_id: str = None, status: str = None,
                   trigger: str = None, sort_by: str = "started_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EXECUTIONS].values())

    # Filter by pipeline_id
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by trigger
    if trigger:
        items = [i for i in items if i.get("trigger") == trigger]

    # Compute duration for completed executions
    for item in items:
        if item["completed_at"] and item["started_at"]:
            duration = (item["completed_at"] - item["started_at"]).total_seconds()
            item["duration_seconds"] = int(duration)

    # Sort
    reverse = (order == "desc")
    if sort_by == "started_at":
        items.sort(key=lambda i: i.get("started_at") or datetime.min, reverse=reverse)
    elif sort_by == "duration":
        items.sort(key=lambda i: i.get("duration_seconds") or 0, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "executions": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def cancel_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    execution = store[_EXECUTIONS].get(execution_id)
    if not execution:
        return None
    
    # Only allow cancellation for pending or running status
    if execution["status"] not in ["pending", "running"]:
        raise HTTPException(status_code=422, detail="Can only cancel pending or running executions")
    
    execution["status"] = "cancelled"
    execution["completed_at"] = datetime.utcnow()
    execution["updated_at"] = datetime.utcnow()
    
    # Compute duration
    if execution["completed_at"] and execution["started_at"]:
        duration = (execution["completed_at"] - execution["started_at"]).total_seconds()
        execution["duration_seconds"] = int(duration)
    
    return execution

# Deployment functions
def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    return store[_DEPLOYMENTS].get(deployment_id)

def get_deployments(store: dict[str, Any], environment: str = None, status: str = None,
                    sort_by: str = "deployed_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DEPLOYMENTS].values())

    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "deployed_at":
        items.sort(key=lambda i: i.get("deployed_at") or datetime.min, reverse=reverse)
    elif sort_by == "version":
        items.sort(key=lambda i: i.get("version", ""), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "deployments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def rollback_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    deployment = store[_DEPLOYMENTS].get(deployment_id)
    if not deployment:
        return None
    
    # Only allow rollback if status is active
    if deployment["status"] != "active":
        raise HTTPException(status_code=422, detail="Can only rollback active deployments")
    
    # Find rollback target deployment
    rollback_target_id = deployment.get("rollback_target")
    if not rollback_target_id:
        raise HTTPException(status_code=422, detail="No rollback target available")
    
    rollback_target = store[_DEPLOYMENTS].get(rollback_target_id)
    if not rollback_target:
        raise HTTPException(status_code=422, detail="Rollback target not found")
    
    # Create new deployment copying rollback target
    new_deployment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    new_deployment = {
        "id": new_deployment_id,
        "pipeline_id": deployment["pipeline_id"],
        "environment": deployment["environment"],
        "version": rollback_target["version"],
        "image_tag": rollback_target["image_tag"],
        "status": "active",
        "replicas": rollback_target["replicas"],
        "deployed_at": now,
        "health_check_url": rollback_target.get("health_check_url"),
        "rollback_target": deployment_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DEPLOYMENTS][new_deployment_id] = new_deployment
    
    # Set current deployment to inactive
    deployment["status"] = "inactive"
    deployment["updated_at"] = now
    
    return new_deployment

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed pipelines
    if not store[_PIPELINES]:
        now = datetime.utcnow()
        
        # Create sample pipelines
        pipeline1_id = str(uuid.uuid4())
        pipeline1 = {
            "id": pipeline1_id,
            "name": "Web Application CI/CD",
            "description": "Main web application deployment pipeline",
            "repository": "https://github.com/company/web-app",
            "branch": "main",
            "workflow_file": ".github/workflows/deploy.yml",
            "status": "active",
            "auto_deploy": True,
            "last_execution_at": None,
            "execution_count": 0,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
        }
        store[_PIPELINES][pipeline1_id] = pipeline1
        
        pipeline2_id = str(uuid.uuid4())
        pipeline2 = {
            "id": pipeline2_id,
            "name": "API Service Pipeline",
            "description": "Microservice API deployment pipeline",
            "repository": "https://github.com/company/api-service",
            "branch": "main",
            "workflow_file": ".github/workflows/api-deploy.yml",
            "status": "active",
            "auto_deploy": False,
            "last_execution_at": None,
            "execution_count": 0,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=2),
        }
        store[_PIPELINES][pipeline2_id] = pipeline2
        
        pipeline3_id = str(uuid.uuid4())
        pipeline3 = {
            "id": pipeline3_id,
            "name": "Mobile App Build",
            "description": "React Native mobile app build pipeline",
            "repository": "https://github.com/company/mobile-app",
            "branch": "develop",
            "workflow_file": ".github/workflows/mobile.yml",
            "status": "draft",
            "auto_deploy": False,
            "last_execution_at": None,
            "execution_count": 0,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=1),
        }
        store[_PIPELINES][pipeline3_id] = pipeline3
        
    # Seed executions
    if not store[_EXECUTIONS]:
        pipeline_ids = list(store[_PIPELINES].keys())
        if pipeline_ids:
            # Create sample executions
            execution1_id = str(uuid.uuid4())
            execution1 = {
                "id": execution1_id,
                "pipeline_id": pipeline_ids[0],
                "execution_number": "EX-1",
                "trigger": "push",
                "status": "success",
                "branch": "main",
                "commit_sha": "abc123def456",
                "tag": None,
                "started_at": now - timedelta(hours=2),
                "completed_at": now - timedelta(hours=2) + timedelta(minutes=5),
                "duration_seconds": 300,
                "build_logs": "Build completed successfully",
                "created_at": now - timedelta(hours=2),
                "updated_at": now - timedelta(hours=2) + timedelta(minutes=5),
            }
            store[_EXECUTIONS][execution1_id] = execution1
            
            execution2_id = str(uuid.uuid4())
            execution2 = {
                "id": execution2_id,
                "pipeline_id": pipeline_ids[1],
                "execution_number": "EX-1",
                "trigger": "manual",
                "status": "running",
                "branch": "main",
                "commit_sha": "def456ghi789",
                "tag": None,
                "started_at": now - timedelta(minutes=30),
                "completed_at": None,
                "duration_seconds": None,
                "build_logs": None,
                "created_at": now - timedelta(minutes=30),
                "updated_at": now - timedelta(minutes=30),
            }
            store[_EXECUTIONS][execution2_id] = execution2
            
            # Update pipeline execution counts
            store[_PIPELINES][pipeline_ids[0]]["execution_count"] = 1
            store[_PIPELINES][pipeline_ids[0]]["last_execution_at"] = execution1["started_at"]
            store[_PIPELINES][pipeline_ids[1]]["execution_count"] = 1
            store[_PIPELINES][pipeline_ids[1]]["last_execution_at"] = execution2["started_at"]
    
    # Seed deployments
    if not store[_DEPLOYMENTS]:
        pipeline_ids = list(store[_PIPELINES].keys())
        if pipeline_ids:
            # Create sample deployments
            deployment1_id = str(uuid.uuid4())
            deployment1 = {
                "id": deployment1_id,
                "pipeline_id": pipeline_ids[0],
                "environment": "blue",
                "version": "v1.2.3",
                "image_tag": "web-app:1.2.3",
                "status": "active",
                "replicas": 3,
                "deployed_at": now - timedelta(days=1),
                "health_check_url": "https://web-app-blue.example.com/health",
                "rollback_target": None,
                "created_at": now - timedelta(days=1),
                "updated_at": now - timedelta(days=1),
            }
            store[_DEPLOYMENTS][deployment1_id] = deployment1
            
            deployment2_id = str(uuid.uuid4())
            deployment2 = {
                "id": deployment2_id,
                "pipeline_id": pipeline_ids[1],
                "environment": "green",
                "version": "v2.1.0",
                "image_tag": "api-service:2.1.0",
                "status": "active",
                "replicas": 2,
                "deployed_at": now - timedelta(hours=6),
                "health_check_url": "https://api-green.example.com/health",
                "rollback_target": None,
                "created_at": now - timedelta(hours=6),
                "updated_at": now - timedelta(hours=6),
            }
            store[_DEPLOYMENTS][deployment2_id] = deployment2