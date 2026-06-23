import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    PipelineCreate, PipelineUpdate,
    RollbackRequest, CheckpointReview
)

_PIPELINES = "pipelines"
_MIGRATION_JOBS = "migration_jobs"
_CHECKPOINTS = "checkpoints"


def _next_pipeline_number(store: dict[str, Any]) -> str:
    count = len(store[_PIPELINES])
    return f"PL-{count + 1:04d}"


def _next_job_number(store: dict[str, Any]) -> str:
    count = len(store[_MIGRATION_JOBS])
    return f"JOB-{count + 1:04d}"


def _next_checkpoint_number(store: dict[str, Any]) -> str:
    count = len(store[_CHECKPOINTS])
    return f"CHK-{count + 1:04d}"


# Pipeline Functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "pipeline_number": _next_pipeline_number(store),
        "name": data.name,
        "description": data.description,
        "source_module": data.source_module,
        "data_sensitivity": data.data_sensitivity,
        "pipeline_type": data.pipeline_type,
        "status": "draft",
        "priority_score": data.priority_score if data.priority_score is not None else 50,
        "compliance_requirements": data.compliance_requirements or [],
        "transformation_rules": data.transformation_rules,
        "rollback_enabled": data.rollback_enabled if data.rollback_enabled is not None else True,
        "total_records": 0,
        "processed_records": 0,
        "failed_records": 0,
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store[_PIPELINES].get(pipeline_id)


def get_pipelines(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    data_sensitivity: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_PIPELINES].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by data_sensitivity
    if data_sensitivity:
        items = [i for i in items if i.get("data_sensitivity") == data_sensitivity]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None

    # Validate status transitions
    if data.status:
        current_status = record.get("status")
        valid_transitions = {
            "draft": ["pending_approval"],
            "pending_approval": ["approved", "draft"],
            "approved": ["running"],
            "running": ["paused", "completed", "failed"],
            "paused": ["running", "rolled_back"],
            "completed": [],
            "failed": ["rolled_back"],
            "rolled_back": [],
        }
        if data.status not in valid_transitions.get(current_status, []) and data.status != current_status:
            return {"error": f"Invalid status transition from {current_status} to {data.status}"}

    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "source_module":
            continue  # source_module is immutable
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[bool]:
    if pipeline_id not in store[_PIPELINES]:
        return None

    # Check for active migration jobs
    active_statuses = ["queued", "running", "paused"]
    for job in store[_MIGRATION_JOBS].values():
        if job.get("pipeline_id") == pipeline_id and job.get("status") in active_statuses:
            return {"error": "Cannot delete pipeline with active migration jobs"}

    del store[_PIPELINES][pipeline_id]
    return True


def execute_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None

    # Validate pipeline is approved
    if pipeline.get("status") != "approved":
        return {"error": f"Pipeline must be in 'approved' status to execute. Current status: {pipeline.get('status')}"}

    # Create migration job
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    job = {
        "id": job_id,
        "job_number": _next_job_number(store),
        "pipeline_id": pipeline_id,
        "pipeline_name": pipeline.get("name"),
        "status": "queued",
        "total_records": pipeline.get("total_records", 0),
        "processed_records": 0,
        "failed_records": 0,
        "progress_percentage": 0.0,
        "error_log": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_JOBS][job_id] = job

    # Update pipeline
    pipeline["status"] = "running"
    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now

    # Create checkpoints based on data_sensitivity
    data_sensitivity = pipeline.get("data_sensitivity")
    checkpoint_types = []
    if data_sensitivity == "restricted":
        checkpoint_types = ["data_classification", "compliance_validation", "crb_approval", "reconciliation"]
    elif data_sensitivity == "confidential":
        checkpoint_types = ["data_classification", "compliance_validation", "reconciliation"]
    else:  # internal
        checkpoint_types = ["compliance_validation", "reconciliation"]

    for cp_type in checkpoint_types:
        checkpoint_id = str(uuid.uuid4())
        checkpoint = {
            "id": checkpoint_id,
            "checkpoint_number": _next_checkpoint_number(store),
            "job_id": job_id,
            "job_number": job.get("job_number"),
            "checkpoint_type": cp_type,
            "status": "pending",
            "validation_results": None,
            "reviewer_notes": None,
            "reviewed_by": None,
            "reviewed_at": None,
            "created_at": now,
            "updated_at": now,
        }
        store[_CHECKPOINTS][checkpoint_id] = checkpoint

    return job


# Migration Job Functions
def get_migration_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    job = store[_MIGRATION_JOBS].get(job_id)
    if job:
        # Compute progress_percentage
        total = job.get("total_records", 0)
        processed = job.get("processed_records", 0)
        job["progress_percentage"] = (processed / total * 100) if total > 0 else 0.0
    return job


def get_migration_jobs(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MIGRATION_JOBS].values())

    # Compute progress_percentage for each job
    for item in items:
        total = item.get("total_records", 0)
        processed = item.get("processed_records", 0)
        item["progress_percentage"] = (processed / total * 100) if total > 0 else 0.0

    # Filter by pipeline_id
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def pause_migration_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    job = store[_MIGRATION_JOBS].get(job_id)
    if not job:
        return None

    if job.get("status") != "running":
        return {"error": f"Can only pause running jobs. Current status: {job.get('status')}"}

    job["status"] = "paused"
    job["updated_at"] = datetime.utcnow()

    # Compute progress_percentage
    total = job.get("total_records", 0)
    processed = job.get("processed_records", 0)
    job["progress_percentage"] = (processed / total * 100) if total > 0 else 0.0

    return job


def resume_migration_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    job = store[_MIGRATION_JOBS].get(job_id)
    if not job:
        return None

    if job.get("status") != "paused":
        return {"error": f"Can only resume paused jobs. Current status: {job.get('status')}"}

    job["status"] = "running"
    if not job.get("started_at"):
        job["started_at"] = datetime.utcnow()
    job["updated_at"] = datetime.utcnow()

    # Compute progress_percentage
    total = job.get("total_records", 0)
    processed = job.get("processed_records", 0)
    job["progress_percentage"] = (processed / total * 100) if total > 0 else 0.0

    return job


def rollback_migration_job(store: dict[str, Any], job_id: str, data: RollbackRequest) -> Optional[dict]:
    job = store[_MIGRATION_JOBS].get(job_id)
    if not job:
        return None

    current_status = job.get("status")
    if current_status in ["queued", "rolled_back"]:
        return {"error": f"Cannot rollback job with status: {current_status}"}

    job["status"] = "rolled_back"
    job["error_log"] = f"Rollback reason: {data.reason}"
    if data.rollback_to_checkpoint_id:
        job["error_log"] += f" | Rollback to checkpoint: {data.rollback_to_checkpoint_id}"
    job["updated_at"] = datetime.utcnow()

    # Update pipeline status
    pipeline = store[_PIPELINES].get(job.get("pipeline_id"))
    if pipeline:
        pipeline["status"] = "rolled_back"
        pipeline["updated_at"] = datetime.utcnow()

    # Compute progress_percentage
    total = job.get("total_records", 0)
    processed = job.get("processed_records", 0)
    job["progress_percentage"] = (processed / total * 100) if total > 0 else 0.0

    return job


# Checkpoint Functions
def get_checkpoint(store: dict[str, Any], checkpoint_id: str) -> Optional[dict]:
    return store[_CHECKPOINTS].get(checkpoint_id)


def get_checkpoints(
    store: dict[str, Any],
    job_id: Optional[str] = None,
    checkpoint_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_CHECKPOINTS].values())

    # Filter by job_id
    if job_id:
        items = [i for i in items if i.get("job_id") == job_id]

    # Filter by checkpoint_type
    if checkpoint_type:
        items = [i for i in items if i.get("checkpoint_type") == checkpoint_type]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def review_checkpoint(store: dict[str, Any], checkpoint_id: str, data: CheckpointReview) -> Optional[dict]:
    checkpoint = store[_CHECKPOINTS].get(checkpoint_id)
    if not checkpoint:
        return None

    current_status = checkpoint.get("status")
    if current_status not in ["pending", "in_review"]:
        return {"error": f"Can only review checkpoints with status 'pending' or 'in_review'. Current status: {current_status}"}

    now = datetime.utcnow()
    checkpoint["status"] = data.decision
    checkpoint["reviewed_by"] = data.reviewer_name
    checkpoint["reviewer_notes"] = data.reviewer_notes
    checkpoint["reviewed_at"] = now
    checkpoint["updated_at"] = now

    # Check if all checkpoints for the job are approved
    job_id = checkpoint.get("job_id")
    job_checkpoints = [cp for cp in store[_CHECKPOINTS].values() if cp.get("job_id") == job_id]
    all_approved = all(cp.get("status") in ["approved", "auto_passed"] for cp in job_checkpoints)

    if all_approved:
        job = store[_MIGRATION_JOBS].get(job_id)
        if job and job.get("status") == "running":
            job["status"] = "completed"
            job["completed_at"] = now
            job["updated_at"] = now
            job["processed_records"] = job.get("total_records", 0)

            # Update pipeline status
            pipeline = store[_PIPELINES].get(job.get("pipeline_id"))
            if pipeline:
                pipeline["status"] = "completed"
                pipeline["processed_records"] = pipeline.get("total_records", 0)
                pipeline["updated_at"] = now

    return checkpoint


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    pipelines = list(store[_PIPELINES].values())
    jobs = list(store[_MIGRATION_JOBS].values())
    checkpoints = list(store[_CHECKPOINTS].values())

    total_pipelines = len(pipelines)
    active_pipelines = sum(1 for p in pipelines if p.get("status") in ["running", "paused"])
    completed_pipelines = sum(1 for p in pipelines if p.get("status") == "completed")
    failed_pipelines = sum(1 for p in pipelines if p.get("status") == "failed")

    pending_checkpoints = sum(1 for cp in checkpoints if cp.get("status") == "pending")
    running_jobs = sum(1 for j in jobs if j.get("status") == "running")

    total_records_processed = sum(p.get("processed_records", 0) for p in pipelines)

    # Calculate compliance pass rate
    reviewed_checkpoints = [cp for cp in checkpoints if cp.get("status") in ["approved", "rejected", "auto_passed"]]
    if reviewed_checkpoints:
        passed = sum(1 for cp in reviewed_checkpoints if cp.get("status") in ["approved", "auto_passed"])
        compliance_pass_rate = (passed / len(reviewed_checkpoints)) * 100
    else:
        compliance_pass_rate = 0.0

    return {
        "total_pipelines": total_pipelines,
        "active_pipelines": active_pipelines,
        "completed_pipelines": completed_pipelines,
        "failed_pipelines": failed_pipelines,
        "pending_checkpoints": pending_checkpoints,
        "running_jobs": running_jobs,
        "total_records_processed": total_records_processed,
        "compliance_pass_rate": round(compliance_pass_rate, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_PIPELINES]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create sample pipelines
    pipelines_data = [
        {
            "name": "User Account Migration",
            "description": "Migrate user accounts from legacy PHP to Drupal CMS",
            "source_module": "php_user_module",
            "data_sensitivity": "restricted",
            "pipeline_type": "automated",
            "priority_score": 95,
            "compliance_requirements": ["GDPR", "HIPAA"],
            "transformation_rules": "Map legacy user fields to Drupal user entity",
            "rollback_enabled": True,
            "total_records": 50000,
        },
        {
            "name": "Content Article Migration",
            "description": "Migrate blog articles and content pages",
            "source_module": "php_content_module",
            "data_sensitivity": "internal",
            "pipeline_type": "hybrid",
            "priority_score": 70,
            "compliance_requirements": ["SOC2"],
            "transformation_rules": "Convert HTML to Drupal nodes",
            "rollback_enabled": True,
            "total_records": 15000,
        },
        {
            "name": "Customer Order History",
            "description": "Migrate historical order data for compliance",
            "source_module": "php_order_module",
            "data_sensitivity": "confidential",
            "pipeline_type": "manual",
            "priority_score": 85,
            "compliance_requirements": ["PCI-DSS", "SOC2"],
            "transformation_rules": "Anonymize payment details, preserve order structure",
            "rollback_enabled": True,
            "total_records": 100000,
        },
        {
            "name": "Product Catalog Sync",
            "description": "Synchronize product catalog data",
            "source_module": "php_product_module",
            "data_sensitivity": "internal",
            "pipeline_type": "automated",
            "priority_score": 60,
            "compliance_requirements": [],
            "transformation_rules": "Map product attributes to Drupal commerce",
            "rollback_enabled": False,
            "total_records": 8000,
        },
    ]

    pipeline_ids = []
    for pdata in pipelines_data:
        pid = str(uuid.uuid4())
        pipeline = {
            "id": pid,
            "pipeline_number": _next_pipeline_number(store),
            "name": pdata["name"],
            "description": pdata["description"],
            "source_module": pdata["source_module"],
            "data_sensitivity": pdata["data_sensitivity"],
            "pipeline_type": pdata["pipeline_type"],
            "status": "draft",
            "priority_score": pdata["priority_score"],
            "compliance_requirements": pdata["compliance_requirements"],
            "transformation_rules": pdata["transformation_rules"],
            "rollback_enabled": pdata["rollback_enabled"],
            "total_records": pdata["total_records"],
            "processed_records": 0,
            "failed_records": 0,
            "last_run_at": None,
            "created_at": now,
            "updated_at": now,
        }
        store[_PIPELINES][pid] = pipeline
        pipeline_ids.append(pid)

    # Set one pipeline to approved status for testing execute
    if pipeline_ids:
        approved_pipeline = store[_PIPELINES][pipeline_ids[1]]
        approved_pipeline["status"] = "approved"

    # Create a sample completed pipeline with job
    if len(pipeline_ids) > 2:
        completed_pipeline = store[_PIPELINES][pipeline_ids[2]]
        completed_pipeline["status"] = "completed"
        completed_pipeline["processed_records"] = 100000
        completed_pipeline["last_run_at"] = now

        # Create a completed job
        job_id = str(uuid.uuid4())
        job = {
            "id": job_id,
            "job_number": _next_job_number(store),
            "pipeline_id": pipeline_ids[2],
            "pipeline_name": completed_pipeline["name"],
            "status": "completed",
            "total_records": 100000,
            "processed_records": 100000,
            "failed_records": 12,
            "progress_percentage": 100.0,
            "error_log": None,
            "started_at": now,
            "completed_at": now,
            "created_at": now,
            "updated_at": now,
        }
        store[_MIGRATION_JOBS][job_id] = job

        # Create checkpoints for the job
        checkpoint_types = ["data_classification", "compliance_validation", "reconciliation"]
        for cp_type in checkpoint_types:
            cp_id = str(uuid.uuid4())
            checkpoint = {
                "id": cp_id,
                "checkpoint_number": _next_checkpoint_number(store),
                "job_id": job_id,
                "job_number": job["job_number"],
                "checkpoint_type": cp_type,
                "status": "approved",
                "validation_results": f"{cp_type} validation passed",
                "reviewer_notes": "Automated validation completed successfully",
                "reviewed_by": "System Admin",
                "reviewed_at": now,
                "created_at": now,
                "updated_at": now,
            }
            store[_CHECKPOINTS][cp_id] = checkpoint

    # Create a running pipeline with pending checkpoints
    if len(pipeline_ids) > 3:
        running_pipeline = store[_PIPELINES][pipeline_ids[3]]
        running_pipeline["status"] = "running"
        running_pipeline["processed_records"] = 3500
        running_pipeline["last_run_at"] = now

        job_id = str(uuid.uuid4())
        job = {
            "id": job_id,
            "job_number": _next_job_number(store),
            "pipeline_id": pipeline_ids[3],
            "pipeline_name": running_pipeline["name"],
            "status": "running",
            "total_records": 8000,
            "processed_records": 3500,
            "failed_records": 2,
            "progress_percentage": 43.75,
            "error_log": None,
            "started_at": now,
            "completed_at": None,
            "created_at": now,
            "updated_at": now,
        }
        store[_MIGRATION_JOBS][job_id] = job

        # Create pending checkpoints
        checkpoint_types = ["compliance_validation", "reconciliation"]
        for cp_type in checkpoint_types:
            cp_id = str(uuid.uuid4())
            checkpoint = {
                "id": cp_id,
                "checkpoint_number": _next_checkpoint_number(store),
                "job_id": job_id,
                "job_number": job["job_number"],
                "checkpoint_type": cp_type,
                "status": "pending",
                "validation_results": None,
                "reviewer_notes": None,
                "reviewed_by": None,
                "reviewed_at": None,
                "created_at": now,
                "updated_at": now,
            }
            store[_CHECKPOINTS][cp_id] = checkpoint