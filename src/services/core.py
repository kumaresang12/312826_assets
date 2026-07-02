import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PipelineCreate,
    PipelineUpdate,
    TransformationRuleCreate,
    TransformationRuleUpdate,
)
from src.database import get_store


# Pipeline functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> Optional[dict]:
    """Creates new pipeline with initial status='active', records_synced=0, error_count=0."""
    # Check for unique name
    for p in store["pipelines"].values():
        if p.get("name") == data.name:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "last_run_at": None,
        "records_synced": 0,
        "error_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["pipelines"][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    """Returns pipeline by ID."""
    return store["pipelines"].get(pipeline_id)


def get_pipelines(
    store: dict[str, Any],
    source_type: Optional[str] = None,
    status: Optional[str] = None,
    collection: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Filters by source_type, status, target_collection. Search matches name/description."""
    items = list(store["pipelines"].values())

    # Filter by source_type
    if source_type:
        items = [i for i in items if i.get("source_type") == source_type]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by target_collection
    if collection:
        items = [i for i in items if i.get("target_collection") == collection]

    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Sort
    reverse = order == "desc"
    if sort_by == "last_run_at":
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_pipeline(
    store: dict[str, Any], pipeline_id: str, data: PipelineUpdate
) -> Optional[dict]:
    """Partial update. source_type and target_collection are immutable."""
    record = store["pipelines"].get(pipeline_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    """Cascades delete to associated TransformationRules and Executions."""
    if pipeline_id not in store["pipelines"]:
        return False

    # Cascade delete transformation rules
    rules_to_delete = [
        rid
        for rid, rule in store["transformation_rules"].items()
        if rule.get("pipeline_id") == pipeline_id
    ]
    for rid in rules_to_delete:
        del store["transformation_rules"][rid]

    # Cascade delete executions and their validation results
    executions_to_delete = [
        eid
        for eid, exc in store["executions"].items()
        if exc.get("pipeline_id") == pipeline_id
    ]
    for eid in executions_to_delete:
        # Delete validation results for this execution
        results_to_delete = [
            vid
            for vid, vr in store["validation_results"].items()
            if vr.get("execution_id") == eid
        ]
        for vid in results_to_delete:
            del store["validation_results"][vid]
        del store["executions"][eid]

    del store["pipelines"][pipeline_id]
    return True


def execute_pipeline(store: dict[str, Any], pipeline_id: str) -> dict:
    """Creates new Execution with status='running'. Updates pipeline.last_run_at."""
    pipeline = store["pipelines"].get(pipeline_id)

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    execution = {
        "id": record_id,
        "pipeline_id": pipeline_id,
        "pipeline_name": pipeline.get("name"),
        "status": "running",
        "started_at": now,
        "ended_at": None,
        "records_processed": 0,
        "records_failed": 0,
        "error_message": None,
        "duration_seconds": None,
        "created_at": now,
        "updated_at": now,
    }
    store["executions"][record_id] = execution

    # Update pipeline last_run_at
    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now

    return execution


# Execution functions
def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    """Returns execution by ID with computed duration_seconds."""
    execution = store["executions"].get(execution_id)
    if not execution:
        return None

    # Compute duration_seconds
    result = execution.copy()
    if result.get("ended_at") and result.get("started_at"):
        duration = (result["ended_at"] - result["started_at"]).total_seconds()
        result["duration_seconds"] = int(duration)

    # Get pipeline_name
    pipeline = store["pipelines"].get(result.get("pipeline_id"))
    if pipeline:
        result["pipeline_name"] = pipeline.get("name")

    return result


def get_executions(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Filters by pipeline_id, status. Includes pipeline_name via join."""
    items = list(store["executions"].values())

    # Enrich with pipeline_name and duration_seconds
    enriched = []
    for item in items:
        result = item.copy()
        pipeline = store["pipelines"].get(result.get("pipeline_id"))
        if pipeline:
            result["pipeline_name"] = pipeline.get("name")
        if result.get("ended_at") and result.get("started_at"):
            duration = (result["ended_at"] - result["started_at"]).total_seconds()
            result["duration_seconds"] = int(duration)
        enriched.append(result)

    items = enriched

    # Filter by pipeline_id
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by == "records_processed":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def cancel_execution(store: dict[str, Any], execution_id: str) -> dict:
    """Sets status='cancelled', ended_at=now."""
    execution = store["executions"].get(execution_id)
    now = datetime.utcnow()

    execution["status"] = "cancelled"
    execution["ended_at"] = now
    execution["updated_at"] = now

    # Calculate duration
    if execution.get("started_at"):
        duration = (now - execution["started_at"]).total_seconds()
        execution["duration_seconds"] = int(duration)

    # Get pipeline_name
    pipeline = store["pipelines"].get(execution.get("pipeline_id"))
    if pipeline:
        execution["pipeline_name"] = pipeline.get("name")

    return execution


# TransformationRule functions
def create_transformation_rule(
    store: dict[str, Any], data: TransformationRuleCreate
) -> dict:
    """Creates rule with defaults."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["transformation_rules"][record_id] = record
    return record


def get_transformation_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    """Returns rule by ID."""
    return store["transformation_rules"].get(rule_id)


def get_transformation_rules(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    rule_type: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Filters by pipeline_id, rule_type, is_active. Returns ordered by execution_order."""
    items = list(store["transformation_rules"].values())

    # Filter by pipeline_id
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]

    # Filter by rule_type
    if rule_type:
        items = [i for i in items if i.get("rule_type") == rule_type]

    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    # Sort by execution_order
    items.sort(key=lambda i: i.get("execution_order", 0))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_transformation_rule(
    store: dict[str, Any], rule_id: str, data: TransformationRuleUpdate
) -> Optional[dict]:
    """Partial update. pipeline_id and rule_type are immutable."""
    record = store["transformation_rules"].get(rule_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_transformation_rule(store: dict[str, Any], rule_id: str) -> bool:
    """Deletes rule."""
    if rule_id not in store["transformation_rules"]:
        return False
    del store["transformation_rules"][rule_id]
    return True


# ValidationResult functions
def get_validation_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    """Returns result by ID."""
    return store["validation_results"].get(result_id)


def get_validation_results(
    store: dict[str, Any],
    execution_id: Optional[str] = None,
    validation_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Filters by execution_id, validation_type, status."""
    items = list(store["validation_results"].values())

    # Filter by execution_id
    if execution_id:
        items = [i for i in items if i.get("execution_id") == execution_id]

    # Filter by validation_type
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by validated_at desc
    items.sort(key=lambda i: i.get("validated_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def create_validation_result(
    store: dict[str, Any],
    execution_id: str,
    validation_type: str,
    status: str,
    source_value: str,
    target_value: str,
    discrepancy_details: Optional[str] = None,
) -> dict:
    """Creates a validation result."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "execution_id": execution_id,
        "validation_type": validation_type,
        "status": status,
        "source_value": source_value,
        "target_value": target_value,
        "discrepancy_details": discrepancy_details,
        "validated_at": now,
        "created_at": now,
    }
    store["validation_results"][record_id] = record
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Aggregates dashboard statistics."""
    pipelines = list(store["pipelines"].values())
    executions = list(store["executions"].values())
    validation_results = list(store["validation_results"].values())

    total_pipelines = len(pipelines)
    active_pipelines = len([p for p in pipelines if p.get("status") == "active"])
    pipelines_with_errors = len([p for p in pipelines if p.get("error_count", 0) > 0])

    # Today's executions
    today = date.today()
    today_executions = [
        e
        for e in executions
        if e.get("started_at") and e["started_at"].date() == today
    ]
    total_executions_today = len(today_executions)
    successful_executions_today = len(
        [e for e in today_executions if e.get("status") == "completed"]
    )
    failed_executions_today = len(
        [e for e in today_executions if e.get("status") == "failed"]
    )

    # Total records synced
    total_records_synced = sum(p.get("records_synced", 0) for p in pipelines)

    # Validation pass rate
    total_validations = len(validation_results)
    passed_validations = len([v for v in validation_results if v.get("status") == "passed"])
    validation_pass_rate = (
        (passed_validations / total_validations * 100) if total_validations > 0 else 0.0
    )

    # Recent 5 executions
    sorted_executions = sorted(
        executions, key=lambda e: e.get("started_at") or datetime.min, reverse=True
    )[:5]

    # Enrich with pipeline_name and duration_seconds
    recent_executions = []
    for exc in sorted_executions:
        result = exc.copy()
        pipeline = store["pipelines"].get(result.get("pipeline_id"))
        if pipeline:
            result["pipeline_name"] = pipeline.get("name")
        if result.get("ended_at") and result.get("started_at"):
            duration = (result["ended_at"] - result["started_at"]).total_seconds()
            result["duration_seconds"] = int(duration)
        recent_executions.append(result)

    return {
        "total_pipelines": total_pipelines,
        "active_pipelines": active_pipelines,
        "pipelines_with_errors": pipelines_with_errors,
        "total_executions_today": total_executions_today,
        "successful_executions_today": successful_executions_today,
        "failed_executions_today": failed_executions_today,
        "total_records_synced": total_records_synced,
        "validation_pass_rate": round(validation_pass_rate, 2),
        "recent_executions": recent_executions,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["pipelines"]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create sample pipelines
    pipeline1_id = str(uuid.uuid4())
    store["pipelines"][pipeline1_id] = {
        "id": pipeline1_id,
        "name": "Customer Data Sync - SQL Server",
        "description": "Syncs customer records from SQL Server to MongoDB customers collection",
        "source_type": "sql_server",
        "source_connection_string": "Server=sqlprod01;Database=CustomerDB;Trusted_Connection=True;",
        "target_collection": "customers",
        "status": "active",
        "sync_mode": "dual_write",
        "schedule_cron": "0 */6 * * *",
        "last_run_at": now - timedelta(hours=3),
        "records_synced": 15420,
        "error_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=3),
    }

    pipeline2_id = str(uuid.uuid4())
    store["pipelines"][pipeline2_id] = {
        "id": pipeline2_id,
        "name": "Product Catalog Migration - Oracle",
        "description": "Full migration of product catalog from Oracle ERP to MongoDB",
        "source_type": "oracle",
        "source_connection_string": "oracledb://erp_user:***@oracle-prod:1521/ERPDB",
        "target_collection": "products",
        "status": "active",
        "sync_mode": "incremental",
        "schedule_cron": "0 2 * * *",
        "last_run_at": now - timedelta(hours=8),
        "records_synced": 8750,
        "error_count": 2,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(hours=8),
    }

    pipeline3_id = str(uuid.uuid4())
    store["pipelines"][pipeline3_id] = {
        "id": pipeline3_id,
        "name": "Order History Archive",
        "description": "Archives historical orders from SQL Server to MongoDB",
        "source_type": "sql_server",
        "source_connection_string": "Server=sqlarchive;Database=OrdersDB;Trusted_Connection=True;",
        "target_collection": "orders",
        "status": "paused",
        "sync_mode": "full",
        "schedule_cron": None,
        "last_run_at": now - timedelta(days=7),
        "records_synced": 125000,
        "error_count": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=7),
    }

    pipeline4_id = str(uuid.uuid4())
    store["pipelines"][pipeline4_id] = {
        "id": pipeline4_id,
        "name": "Inventory Levels Sync",
        "description": "Real-time inventory sync from Oracle warehouse system",
        "source_type": "oracle",
        "source_connection_string": "oracledb://wh_user:***@oracle-wh:1521/WHDB",
        "target_collection": "inventory",
        "status": "error",
        "sync_mode": "dual_write",
        "schedule_cron": "*/15 * * * *",
        "last_run_at": now - timedelta(minutes=30),
        "records_synced": 45000,
        "error_count": 5,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(minutes=30),
    }

    # Create sample executions
    exec1_id = str(uuid.uuid4())
    exec1_end = now - timedelta(hours=3)
    exec1_start = exec1_end - timedelta(minutes=12)
    store["executions"][exec1_id] = {
        "id": exec1_id,
        "pipeline_id": pipeline1_id,
        "pipeline_name": "Customer Data Sync - SQL Server",
        "status": "completed",
        "started_at": exec1_start,
        "ended_at": exec1_end,
        "records_processed": 1250,
        "records_failed": 0,
        "error_message": None,
        "duration_seconds": 720,
        "created_at": exec1_start,
        "updated_at": exec1_end,
    }

    exec2_id = str(uuid.uuid4())
    exec2_end = now - timedelta(hours=8)
    exec2_start = exec2_end - timedelta(minutes=45)
    store["executions"][exec2_id] = {
        "id": exec2_id,
        "pipeline_id": pipeline2_id,
        "pipeline_name": "Product Catalog Migration - Oracle",
        "status": "completed",
        "started_at": exec2_start,
        "ended_at": exec2_end,
        "records_processed": 850,
        "records_failed": 3,
        "error_message": None,
        "duration_seconds": 2700,
        "created_at": exec2_start,
        "updated_at": exec2_end,
    }

    exec3_id = str(uuid.uuid4())
    store["executions"][exec3_id] = {
        "id": exec3_id,
        "pipeline_id": pipeline4_id,
        "pipeline_name": "Inventory Levels Sync",
        "status": "failed",
        "started_at": now - timedelta(minutes=35),
        "ended_at": now - timedelta(minutes=30),
        "records_processed": 2500,
        "records_failed": 150,
        "error_message": "Connection timeout to Oracle warehouse database after 3 retries",
        "duration_seconds": 300,
        "created_at": now - timedelta(minutes=35),
        "updated_at": now - timedelta(minutes=30),
    }

    exec4_id = str(uuid.uuid4())
    store["executions"][exec4_id] = {
        "id": exec4_id,
        "pipeline_id": pipeline1_id,
        "pipeline_name": "Customer Data Sync - SQL Server",
        "status": "running",
        "started_at": now - timedelta(minutes=5),
        "ended_at": None,
        "records_processed": 320,
        "records_failed": 0,
        "error_message": None,
        "duration_seconds": None,
        "created_at": now - timedelta(minutes=5),
        "updated_at": now,
    }

    # Create sample transformation rules
    rule1_id = str(uuid.uuid4())
    store["transformation_rules"][rule1_id] = {
        "id": rule1_id,
        "pipeline_id": pipeline1_id,
        "name": "Customer ID Mapping",
        "rule_type": "field_mapping",
        "source_field": "CustomerID",
        "target_field": "_id",
        "transformation_expression": "str(value)",
        "is_active": True,
        "execution_order": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }

    rule2_id = str(uuid.uuid4())
    store["transformation_rules"][rule2_id] = {
        "id": rule2_id,
        "pipeline_id": pipeline1_id,
        "name": "Full Name Concatenation",
        "rule_type": "data_conversion",
        "source_field": "FirstName,LastName",
        "target_field": "fullName",
        "transformation_expression": "f'{FirstName} {LastName}'",
        "is_active": True,
        "execution_order": 1,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=28),
    }

    rule3_id = str(uuid.uuid4())
    store["transformation_rules"][rule3_id] = {
        "id": rule3_id,
        "pipeline_id": pipeline2_id,
        "name": "Product Category Embedding",
        "rule_type": "embedding",
        "source_field": "CategoryID",
        "target_field": "category",
        "transformation_expression": "lookup('categories', CategoryID)",
        "is_active": True,
        "execution_order": 0,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=45),
    }

    rule4_id = str(uuid.uuid4())
    store["transformation_rules"][rule4_id] = {
        "id": rule4_id,
        "pipeline_id": pipeline3_id,
        "name": "Order Line Items Denormalization",
        "rule_type": "denormalization",
        "source_field": "OrderID",
        "target_field": "lineItems",
        "transformation_expression": "join('order_items', 'OrderID')",
        "is_active": False,
        "execution_order": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }

    # Create sample validation results
    vr1_id = str(uuid.uuid4())
    store["validation_results"][vr1_id] = {
        "id": vr1_id,
        "execution_id": exec1_id,
        "validation_type": "row_count",
        "status": "passed",
        "source_value": "1250",
        "target_value": "1250",
        "discrepancy_details": None,
        "validated_at": exec1_end,
        "created_at": exec1_end,
    }

    vr2_id = str(uuid.uuid4())
    store["validation_results"][vr2_id] = {
        "id": vr2_id,
        "execution_id": exec1_id,
        "validation_type": "checksum",
        "status": "passed",
        "source_value": "a3f8b2c1d4e5f6",
        "target_value": "a3f8b2c1d4e5f6",
        "discrepancy_details": None,
        "validated_at": exec1_end,
        "created_at": exec1_end,
    }

    vr3_id = str(uuid.uuid4())
    store["validation_results"][vr3_id] = {
        "id": vr3_id,
        "execution_id": exec2_id,
        "validation_type": "row_count",
        "status": "warning",
        "source_value": "853",
        "target_value": "850",
        "discrepancy_details": "3 records failed transformation due to invalid category codes",
        "validated_at": exec2_end,
        "created_at": exec2_end,
    }

    vr4_id = str(uuid.uuid4())
    store["validation_results"][vr4_id] = {
        "id": vr4_id,
        "execution_id": exec3_id,
        "validation_type": "schema_validation",
        "status": "failed",
        "source_value": "inventory_schema_v2",
        "target_value": "inventory_schema_v1",
        "discrepancy_details": "Schema mismatch: source has additional field 'warehouse_zone' not in target",
        "validated_at": now - timedelta(minutes=30),
        "created_at": now - timedelta(minutes=30),
    }

    vr5_id = str(uuid.uuid4())
    store["validation_results"][vr5_id] = {
        "id": vr5_id,
        "execution_id": exec2_id,
        "validation_type": "referential_integrity",
        "status": "passed",
        "source_value": "FK_CategoryID",
        "target_value": "categories.exists",
        "discrepancy_details": None,
        "validated_at": exec2_end,
        "created_at": exec2_end,
    }