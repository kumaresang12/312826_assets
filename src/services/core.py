import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    ResourceCreate, ResourceUpdate,
    MigrationCreate, MigrationUpdate,
    PipelineCreate, PipelineUpdate,
)

_RESOURCES = "resources"
_MIGRATIONS = "migrations"
_PIPELINES = "pipelines"


# Resource Functions
def create_resource(store: dict[str, Any], data: ResourceCreate) -> Union[dict, dict]:
    # Check unique name
    for existing in store[_RESOURCES].values():
        if existing["name"].lower() == data.name.lower():
            return {"error": f"Resource with name '{data.name}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "resource_type": data.resource_type,
        "region": data.region,
        "status": "provisioning",
        "configuration": data.configuration,
        "tags": data.tags,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store[_RESOURCES][record_id] = record
    return record


def get_resource(store: dict[str, Any], resource_id: str) -> Optional[dict]:
    return store[_RESOURCES].get(resource_id)


def get_resources(
    store: dict[str, Any],
    resource_type: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_RESOURCES].values())
    
    # Filter by resource_type
    if resource_type:
        items = [i for i in items if i.get("resource_type") == resource_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort
    reverse = order == "desc"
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
    record = store[_RESOURCES].get(resource_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_resource(store: dict[str, Any], resource_id: str) -> Optional[bool]:
    if resource_id not in store[_RESOURCES]:
        return None
    
    # Check for linked migrations
    for migration in store[_MIGRATIONS].values():
        if migration.get("target_resource_id") == resource_id:
            return False
    
    del store[_RESOURCES][resource_id]
    return True


# Migration Functions
def _next_migration_number(store: dict[str, Any]) -> str:
    count = len(store[_MIGRATIONS])
    return f"MIG-{count + 1:03d}"


def _get_target_resource_name(store: dict[str, Any], resource_id: str) -> Optional[str]:
    resource = store[_RESOURCES].get(resource_id)
    return resource["name"] if resource else None


def _enrich_migration(store: dict[str, Any], migration: dict) -> dict:
    migration["target_resource_name"] = _get_target_resource_name(
        store, migration.get("target_resource_id", "")
    )
    return migration


def create_migration(store: dict[str, Any], data: MigrationCreate) -> Union[dict, dict]:
    # Verify target resource exists
    if data.target_resource_id not in store[_RESOURCES]:
        return {"error": f"Target resource with id '{data.target_resource_id}' not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "migration_number": _next_migration_number(store),
        "name": data.name,
        "source_component": data.source_component,
        "target_resource_id": data.target_resource_id,
        "status": "pending",
        "priority": data.priority,
        "progress_percent": 0,
        "scheduled_at": data.scheduled_at,
        "started_at": None,
        "completed_at": None,
        "data_size_gb": data.data_size_gb,
        "notes": data.notes,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATIONS][record_id] = record
    return _enrich_migration(store, record)


def get_migration(store: dict[str, Any], migration_id: str) -> Optional[dict]:
    migration = store[_MIGRATIONS].get(migration_id)
    if migration:
        return _enrich_migration(store, migration.copy())
    return None


def get_migrations(
    store: dict[str, Any],
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [m.copy() for m in store[_MIGRATIONS].values()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Search by name or migration_number
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("migration_number", "")).lower()
        ]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with target_resource_name
    enriched = [_enrich_migration(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_migration(store: dict[str, Any], migration_id: str, data: MigrationUpdate) -> Optional[Union[dict, dict]]:
    record = store[_MIGRATIONS].get(migration_id)
    if not record:
        return None
    
    # Only allow updates when status is pending
    if record.get("status") != "pending":
        return {"error": "Can only update pending migrations"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_migration(store, record)


def delete_migration(store: dict[str, Any], migration_id: str) -> Optional[bool]:
    if migration_id not in store[_MIGRATIONS]:
        return None
    
    record = store[_MIGRATIONS][migration_id]
    if record.get("status") != "pending":
        return False
    
    del store[_MIGRATIONS][migration_id]
    return True


def execute_migration(store: dict[str, Any], migration_id: str) -> Optional[Union[dict, dict]]:
    record = store[_MIGRATIONS].get(migration_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return {"error": "Can only execute pending migrations"}
    
    record["status"] = "in_progress"
    record["started_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return _enrich_migration(store, record)


def rollback_migration(store: dict[str, Any], migration_id: str) -> Optional[Union[dict, dict]]:
    record = store[_MIGRATIONS].get(migration_id)
    if not record:
        return None
    
    current_status = record.get("status")
    if current_status == "pending":
        return {"error": "Cannot rollback pending migration"}
    if current_status == "rolled_back":
        return {"error": "Migration is already rolled back"}
    
    record["status"] = "rolled_back"
    record["progress_percent"] = 0
    record["updated_at"] = datetime.utcnow()
    return _enrich_migration(store, record)


# Pipeline Functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> Union[dict, dict]:
    # Check unique name
    for existing in store[_PIPELINES].values():
        if existing["name"].lower() == data.name.lower():
            return {"error": f"Pipeline with name '{data.name}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "repository_url": data.repository_url,
        "branch": data.branch,
        "iac_tool": data.iac_tool,
        "status": "idle",
        "auto_trigger": data.auto_trigger,
        "environment": data.environment,
        "description": data.description,
        "last_run_at": None,
        "run_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store[_PIPELINES].get(pipeline_id)


def get_pipelines(
    store: dict[str, Any],
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_PIPELINES].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort
    reverse = order == "desc"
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
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[bool]:
    if pipeline_id not in store[_PIPELINES]:
        return None
    
    record = store[_PIPELINES][pipeline_id]
    if record.get("status") == "running":
        return False
    
    del store[_PIPELINES][pipeline_id]
    return True


def trigger_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[Union[dict, dict]]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None
    
    if record.get("status") == "running":
        return {"error": "Pipeline is already running"}
    
    record["status"] = "running"
    record["last_run_at"] = datetime.utcnow()
    record["run_count"] = record.get("run_count", 0) + 1
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    resources = list(store[_RESOURCES].values())
    migrations = list(store[_MIGRATIONS].values())
    pipelines = list(store[_PIPELINES].values())
    
    return {
        "total_resources": len(resources),
        "active_resources": sum(1 for r in resources if r.get("status") == "active"),
        "total_migrations": len(migrations),
        "pending_migrations": sum(1 for m in migrations if m.get("status") == "pending"),
        "in_progress_migrations": sum(1 for m in migrations if m.get("status") == "in_progress"),
        "completed_migrations": sum(1 for m in migrations if m.get("status") == "completed"),
        "failed_migrations": sum(1 for m in migrations if m.get("status") == "failed"),
        "total_pipelines": len(pipelines),
        "running_pipelines": sum(1 for p in pipelines if p.get("status") == "running"),
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_RESOURCES]:
        return  # Already seeded
    
    # Create sample resources
    resource1 = create_resource(store, ResourceCreate(
        name="Production Web Cluster",
        resource_type="compute",
        region="us-east-1",
        configuration={"instance_type": "t3.large", "count": 3, "auto_scaling": True},
        tags={"env": "production", "team": "platform"},
        description="Primary web application cluster"
    ))
    
    resource2 = create_resource(store, ResourceCreate(
        name="Data Lake Storage",
        resource_type="storage",
        region="us-east-1",
        configuration={"storage_class": "S3_STANDARD", "versioning": True, "size_tb": 50},
        tags={"env": "production", "team": "data"},
        description="Central data lake for analytics workloads"
    ))
    
    resource3 = create_resource(store, ResourceCreate(
        name="VPC Production Network",
        resource_type="network",
        region="us-east-1",
        configuration={"cidr": "10.0.0.0/16", "subnets": 6, "nat_gateways": 2},
        tags={"env": "production"},
        description="Production VPC with public and private subnets"
    ))
    
    resource4 = create_resource(store, ResourceCreate(
        name="WAF Security Group",
        resource_type="security",
        region="us-east-1",
        configuration={"rules_count": 25, "rate_limiting": True, "geo_blocking": ["CN", "RU"]},
        tags={"env": "production", "compliance": "pci-dss"},
        description="Web Application Firewall for external endpoints"
    ))
    
    # Update some resources to active status
    if isinstance(resource1, dict) and "id" in resource1:
        store[_RESOURCES][resource1["id"]]["status"] = "active"
    if isinstance(resource2, dict) and "id" in resource2:
        store[_RESOURCES][resource2["id"]]["status"] = "active"
    if isinstance(resource3, dict) and "id" in resource3:
        store[_RESOURCES][resource3["id"]]["status"] = "active"
    
    # Create sample migrations
    if isinstance(resource1, dict) and "id" in resource1:
        create_migration(store, MigrationCreate(
            name="Legacy CRM Application Migration",
            source_component="on-prem-crm-server-01",
            target_resource_id=resource1["id"],
            priority="high",
            data_size_gb=150.5,
            notes="Critical business application, requires zero-downtime migration"
        ))
    
    if isinstance(resource2, dict) and "id" in resource2:
        create_migration(store, MigrationCreate(
            name="Data Warehouse Migration",
            source_component="legacy-oracle-dw",
            target_resource_id=resource2["id"],
            priority="critical",
            data_size_gb=2500.0,
            notes="Large dataset migration, plan for multi-day transfer window"
        ))
    
    if isinstance(resource1, dict) and "id" in resource1:
        create_migration(store, MigrationCreate(
            name="Internal Portal Migration",
            source_component="internal-portal-vm",
            target_resource_id=resource1["id"],
            priority="medium",
            data_size_gb=25.0,
            notes="Low-priority internal application"
        ))
    
    # Create sample pipelines
    create_pipeline(store, PipelineCreate(
        name="Infrastructure Core Pipeline",
        repository_url="https://github.com/company/infra-core",
        branch="main",
        iac_tool="terraform",
        auto_trigger=True,
        environment="production",
        description="Core infrastructure provisioning pipeline"
    ))
    
    create_pipeline(store, PipelineCreate(
        name="Security Baseline Pipeline",
        repository_url="https://github.com/company/security-baseline",
        branch="main",
        iac_tool="ansible",
        auto_trigger=False,
        environment="production",
        description="Security hardening and compliance configuration"
    ))
    
    create_pipeline(store, PipelineCreate(
        name="Staging Environment Pipeline",
        repository_url="https://github.com/company/staging-infra",
        branch="develop",
        iac_tool="pulumi",
        auto_trigger=True,
        environment="staging",
        description="Staging environment infrastructure"
    ))
    
    create_pipeline(store, PipelineCreate(
        name="Network Configuration Pipeline",
        repository_url="https://github.com/company/network-config",
        branch="main",
        iac_tool="cloudformation",
        auto_trigger=False,
        environment="production",
        description="VPC and network configuration management"
    ))