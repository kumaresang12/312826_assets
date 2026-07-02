import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    PipelineCreate, PipelineUpdate,
    TransformationRuleCreate, TransformationRuleUpdate
)
from src.database import get_store

_PIPELINES = "pipelines"
_EXECUTIONS = "executions"
_TRANSFORMATION_RULES = "transformation_rules"
_VALIDATION_RESULTS = "validation_results"

_execution_counter = 0


def _next_execution_number(store: dict[str, Any]) -> str:
    global _execution_counter
    _execution_counter += 1
    return f"EXE-{_execution_counter:06d}"


def _compute_duration(execution: dict) -> Optional[int]:
    if execution.get("completed_at") and execution.get("started_at"):
        delta = execution["completed_at"] - execution["started_at"]
        return int(delta.total_seconds())
    return None


def _get_pipeline_name(store: dict[str, Any], pipeline_id: str) -> Optional[str]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    return pipeline["name"] if pipeline else None


def _get_execution_number(store: dict[str, Any], execution_id: str) -> Optional[str]:
    execution = store[_EXECUTIONS].get(execution_id)
    return execution["execution_number"] if execution else None


def _enrich_execution(store: dict[str, Any], execution: dict) -> dict:
    enriched = dict(execution)
    enriched["pipeline_name"] = _get_pipeline_name(store, execution["pipeline_id"])
    enriched["duration_seconds"] = _compute_duration(execution)
    return enriched


def _enrich_validation_result(store: dict[str, Any], result: dict) -> dict:
    enriched = dict(result)
    enriched["execution_number"] = _get_execution_number(store, result["execution_id"])
    return enriched


# Pipeline functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> Optional[dict]:
    for p in store[_PIPELINES].values():
        if p["name"] == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "paused",
        "last_run_at": None,
        "records_synced": 0,
        "error_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES][record_id] = record
    return record


def get_pipelines(
    store: dict[str, Any],
    source_type: str = None,
    status: str = None,
    collection: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PIPELINES].values())
    
    if source_type:
        items = [i for i in items if i.get("source_type") == source_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if collection:
        items = [i for i in items if i.get("target_collection") == collection]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "") or "").lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store[_PIPELINES].get(pipeline_id)


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[Union[dict, str]]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data and update_data["name"] != record["name"]:
        for p in store[_PIPELINES].values():
            if p["name"] == update_data["name"] and p["id"] != pipeline_id:
                return "name_exists"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store[_PIPELINES]:
        return False
    
    execution_ids_to_delete = [
        eid for eid, e in store[_EXECUTIONS].items() 
        if e.get("pipeline_id") == pipeline_id
    ]
    for eid in execution_ids_to_delete:
        validation_ids_to_delete = [
            vid for vid, v in store[_VALIDATION_RESULTS].items()
            if v.get("execution_id") == eid
        ]
        for vid in validation_ids_to_delete:
            del store[_VALIDATION_RESULTS][vid]
        del store[_EXECUTIONS][eid]
    
    del store[_PIPELINES][pipeline_id]
    return True


def run_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[Union[dict, str]]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None
    
    if pipeline.get("status") == "error":
        return "error_status"
    
    for e in store[_EXECUTIONS].values():
        if e.get("pipeline_id") == pipeline_id and e.get("status") == "running":
            return "already_running"
    
    now = datetime.utcnow()
    execution_id = str(uuid.uuid4())
    execution = {
        "id": execution_id,
        "execution_number": _next_execution_number(store),
        "pipeline_id": pipeline_id,
        "status": "running",
        "started_at": now,
        "completed_at": None,
        "records_extracted": 0,
        "records_transformed": 0,
        "records_loaded": 0,
        "records_failed": 0,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXECUTIONS][execution_id] = execution
    
    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now
    
    return _enrich_execution(store, execution)


def pause_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[Union[dict, str]]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None
    
    if pipeline.get("status") != "active":
        return "not_active"
    
    pipeline["status"] = "paused"
    pipeline["updated_at"] = datetime.utcnow()
    return pipeline


def resume_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[Union[dict, str]]:
    pipeline = store[_PIPELINES].get(pipeline_id)
    if not pipeline:
        return None
    
    if pipeline.get("status") != "paused":
        return "not_paused"
    
    pipeline["status"] = "active"
    pipeline["updated_at"] = datetime.utcnow()
    return pipeline


# Execution functions
def list_executions(
    store: dict[str, Any],
    pipeline_id: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_execution(store, e) for e in store[_EXECUTIONS].values()]
    
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("execution_number", "")).lower() or
                 search_lower in str(i.get("pipeline_name", "") or "").lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    execution = store[_EXECUTIONS].get(execution_id)
    if not execution:
        return None
    return _enrich_execution(store, execution)


def cancel_execution(store: dict[str, Any], execution_id: str) -> Optional[Union[dict, str]]:
    execution = store[_EXECUTIONS].get(execution_id)
    if not execution:
        return None
    
    if execution.get("status") != "running":
        return "not_running"
    
    now = datetime.utcnow()
    execution["status"] = "cancelled"
    execution["completed_at"] = now
    execution["updated_at"] = now
    return _enrich_execution(store, execution)


def retry_execution(store: dict[str, Any], execution_id: str) -> Optional[Union[dict, str]]:
    execution = store[_EXECUTIONS].get(execution_id)
    if not execution:
        return None
    
    if execution.get("status") != "failed":
        return "not_failed"
    
    pipeline_id = execution.get("pipeline_id")
    if pipeline_id not in store[_PIPELINES]:
        return "pipeline_not_found"
    
    now = datetime.utcnow()
    new_execution_id = str(uuid.uuid4())
    new_execution = {
        "id": new_execution_id,
        "execution_number": _next_execution_number(store),
        "pipeline_id": pipeline_id,
        "status": "running",
        "started_at": now,
        "completed_at": None,
        "records_extracted": 0,
        "records_transformed": 0,
        "records_loaded": 0,
        "records_failed": 0,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXECUTIONS][new_execution_id] = new_execution
    
    pipeline = store[_PIPELINES][pipeline_id]
    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now
    
    return _enrich_execution(store, new_execution)


# TransformationRule functions
def create_transformation_rule(store: dict[str, Any], data: TransformationRuleCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TRANSFORMATION_RULES][record_id] = record
    return record


def get_transformation_rules(
    store: dict[str, Any],
    collection: str = None,
    rule_type: str = None,
    is_active: bool = None,
    search: str = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TRANSFORMATION_RULES].values())
    
    if collection:
        items = [i for i in items if i.get("target_collection") == collection]
    if rule_type:
        items = [i for i in items if i.get("rule_type") == rule_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "") or "").lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_transformation_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store[_TRANSFORMATION_RULES].get(rule_id)


def update_transformation_rule(store: dict[str, Any], rule_id: str, data: TransformationRuleUpdate) -> Optional[dict]:
    record = store[_TRANSFORMATION_RULES].get(rule_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_transformation_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store[_TRANSFORMATION_RULES]:
        return False
    del store[_TRANSFORMATION_RULES][rule_id]
    return True


# ValidationResult functions
def list_validation_results(
    store: dict[str, Any],
    execution_id: str = None,
    validation_type: str = None,
    status: str = None,
    collection: str = None,
    sort_by: str = "validated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_validation_result(store, v) for v in store[_VALIDATION_RESULTS].values()]
    
    if execution_id:
        items = [i for i in items if i.get("execution_id") == execution_id]
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if collection:
        items = [i for i in items if i.get("target_collection") == collection]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_validation_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    result = store[_VALIDATION_RESULTS].get(result_id)
    if not result:
        return None
    return _enrich_validation_result(store, result)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    pipelines = list(store[_PIPELINES].values())
    executions = list(store[_EXECUTIONS].values())
    validations = list(store[_VALIDATION_RESULTS].values())
    
    total_pipelines = len(pipelines)
    active_pipelines = sum(1 for p in pipelines if p.get("status") == "active")
    paused_pipelines = sum(1 for p in pipelines if p.get("status") == "paused")
    error_pipelines = sum(1 for p in pipelines if p.get("status") == "error")
    
    today = date.today()
    today_executions = [
        e for e in executions 
        if e.get("started_at") and e["started_at"].date() == today
    ]
    
    total_executions_today = len(today_executions)
    successful_executions_today = sum(1 for e in today_executions if e.get("status") == "completed")
    failed_executions_today = sum(1 for e in today_executions if e.get("status") == "failed")
    total_records_synced_today = sum(e.get("records_loaded", 0) for e in today_executions)
    
    total_validations = len(validations)
    passed_validations = sum(1 for v in validations if v.get("status") == "passed")
    validation_pass_rate = (passed_validations / total_validations * 100) if total_validations > 0 else 0.0
    
    recent_executions = sorted(
        executions,
        key=lambda e: e.get("started_at") or datetime.min,
        reverse=True
    )[:5]
    enriched_recent = [_enrich_execution(store, e) for e in recent_executions]
    
    return {
        "total_pipelines": total_pipelines,
        "active_pipelines": active_pipelines,
        "paused_pipelines": paused_pipelines,
        "error_pipelines": error_pipelines,
        "total_executions_today": total_executions_today,
        "successful_executions_today": successful_executions_today,
        "failed_executions_today": failed_executions_today,
        "total_records_synced_today": total_records_synced_today,
        "validation_pass_rate": round(validation_pass_rate, 2),
        "recent_executions": enriched_recent
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_PIPELINES]:
        return
    
    global _execution_counter
    _execution_counter = 0
    
    now = datetime.utcnow()
    
    # Create sample pipelines
    pipeline1_id = str(uuid.uuid4())
    store[_PIPELINES][pipeline1_id] = {
        "id": pipeline1_id,
        "name": "Customer Data Sync",
        "description": "Synchronizes customer data from SQL Server to MongoDB customers collection",
        "source_type": "sql_server",
        "source_connection_string": "Server=sqlserver.example.com;Database=CRM;User=etl_user;",
        "target_collection": "customers",
        "sync_mode": "incremental",
        "schedule_cron": "0 */2 * * *",
        "status": "active",
        "last_run_at": now - timedelta(hours=2),
        "records_synced": 15420,
        "error_count": 3,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=2),
    }
    
    pipeline2_id = str(uuid.uuid4())
    store[_PIPELINES][pipeline2_id] = {
        "id": pipeline2_id,
        "name": "Product Catalog Migration",
        "description": "Full sync of product catalog from Oracle ERP",
        "source_type": "oracle",
        "source_connection_string": "oracle://erp_user@oracle.example.com:1521/ORCL",
        "target_collection": "products",
        "sync_mode": "full",
        "schedule_cron": "0 0 * * 0",
        "status": "paused",
        "last_run_at": now - timedelta(days=7),
        "records_synced": 8750,
        "error_count": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=7),
    }
    
    pipeline3_id = str(uuid.uuid4())
    store[_PIPELINES][pipeline3_id] = {
        "id": pipeline3_id,
        "name": "Order Processing Pipeline",
        "description": "Dual-write pipeline for real-time order synchronization",
        "source_type": "sql_server",
        "source_connection_string": "Server=orders.example.com;Database=OrdersDB;User=sync_user;",
        "target_collection": "orders",
        "sync_mode": "dual_write",
        "schedule_cron": None,
        "status": "active",
        "last_run_at": now - timedelta(minutes=15),
        "records_synced": 45230,
        "error_count": 12,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(minutes=15),
    }
    
    pipeline4_id = str(uuid.uuid4())
    store[_PIPELINES][pipeline4_id] = {
        "id": pipeline4_id,
        "name": "Inventory Sync",
        "description": "Synchronizes inventory levels from Oracle warehouse system",
        "source_type": "oracle",
        "source_connection_string": "oracle://inv_user@warehouse.example.com:1521/WHDB",
        "target_collection": "inventory",
        "sync_mode": "incremental",
        "schedule_cron": "*/30 * * * *",
        "status": "error",
        "last_run_at": now - timedelta(hours=1),
        "records_synced": 23100,
        "error_count": 45,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(hours=1),
    }
    
    # Create sample executions
    exec1_id = str(uuid.uuid4())
    store[_EXECUTIONS][exec1_id] = {
        "id": exec1_id,
        "execution_number": _next_execution_number(store),
        "pipeline_id": pipeline1_id,
        "status": "completed",
        "started_at": now - timedelta(hours=2),
        "completed_at": now - timedelta(hours=2) + timedelta(minutes=45),
        "records_extracted": 1250,
        "records_transformed": 1250,
        "records_loaded": 1248,
        "records_failed": 2,
        "error_message": None,
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=2) + timedelta(minutes=45),
    }
    
    exec2_id = str(uuid.uuid4())
    store[_EXECUTIONS][exec2_id] = {
        "id": exec2_id,
        "execution_number": _next_execution_number(store),
        "pipeline_id": pipeline3_id,
        "status": "running",
        "started_at": now - timedelta(minutes=15),
        "completed_at": None,
        "records_extracted": 320,
        "records_transformed": 315,
        "records_loaded": 310,
        "records_failed": 5,
        "error_message": None,
        "created_at": now - timedelta(minutes=15),
        "updated_at": now - timedelta(minutes=5),
    }
    
    exec3_id = str(uuid.uuid4())
    store[_EXECUTIONS][exec3_id] = {
        "id": exec3_id,
        "execution_number": _next_execution_number(store),
        "pipeline_id": pipeline4_id,
        "status": "failed",
        "started_at": now - timedelta(hours=1),
        "completed_at": now - timedelta(hours=1) + timedelta(minutes=10),
        "records_extracted": 500,
        "records_transformed": 480,
        "records_loaded": 0,
        "records_failed": 480,
        "error_message": "Connection to Oracle database timed out after 30 seconds",
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(hours=1) + timedelta(minutes=10),
    }
    
    exec4_id = str(uuid.uuid4())
    store[_EXECUTIONS][exec4_id] = {
        "id": exec4_id,
        "execution_number": _next_execution_number(store),
        "pipeline_id": pipeline2_id,
        "status": "completed",
        "started_at": now - timedelta(days=7),
        "completed_at": now - timedelta(days=7) + timedelta(hours=2),
        "records_extracted": 8750,
        "records_transformed": 8750,
        "records_loaded": 8750,
        "records_failed": 0,
        "error_message": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7) + timedelta(hours=2),
    }
    
    # Create sample transformation rules
    rule1_id = str(uuid.uuid4())
    store[_TRANSFORMATION_RULES][rule1_id] = {
        "id": rule1_id,
        "name": "Customer Name Mapping",
        "description": "Maps first_name and last_name to full_name field",
        "target_collection": "customers",
        "rule_type": "field_mapping",
        "source_field": "first_name,last_name",
        "target_field": "full_name",
        "transformation_expression": "CONCAT(first_name, ' ', last_name)",
        "priority": 1,
        "is_active": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    rule2_id = str(uuid.uuid4())
    store[_TRANSFORMATION_RULES][rule2_id] = {
        "id": rule2_id,
        "name": "Order Date Conversion",
        "description": "Converts SQL Server datetime to ISO 8601 format",
        "target_collection": "orders",
        "rule_type": "type_conversion",
        "source_field": "order_date",
        "target_field": "order_date",
        "transformation_expression": "TO_ISO8601(order_date)",
        "priority": 5,
        "is_active": True,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=10),
    }
    
    rule3_id = str(uuid.uuid4())
    store[_TRANSFORMATION_RULES][rule3_id] = {
        "id": rule3_id,
        "name": "Product Category Embedding",
        "description": "Embeds category details into product document",
        "target_collection": "products",
        "rule_type": "embedding",
        "source_field": "category_id",
        "target_field": "category",
        "transformation_expression": "EMBED(categories, category_id)",
        "priority": 10,
        "is_active": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=60),
    }
    
    rule4_id = str(uuid.uuid4())
    store[_TRANSFORMATION_RULES][rule4_id] = {
        "id": rule4_id,
        "name": "Inventory Aggregation",
        "description": "Aggregates inventory by warehouse location",
        "target_collection": "inventory",
        "rule_type": "aggregation",
        "source_field": "warehouse_id,quantity",
        "target_field": "warehouse_totals",
        "transformation_expression": "SUM(quantity) GROUP BY warehouse_id",
        "priority": 15,
        "is_active": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create sample validation results
    val1_id = str(uuid.uuid4())
    store[_VALIDATION_RESULTS][val1_id] = {
        "id": val1_id,
        "execution_id": exec1_id,
        "validation_type": "row_count",
        "target_collection": "customers",
        "status": "passed",
        "source_value": "1250",
        "target_value": "1248",
        "discrepancy_count": 2,
        "details": "2 records failed due to duplicate email addresses",
        "validated_at": now - timedelta(hours=2) + timedelta(minutes=46),
        "created_at": now - timedelta(hours=2) + timedelta(minutes=46),
    }
    
    val2_id = str(uuid.uuid4())
    store[_VALIDATION_RESULTS][val2_id] = {
        "id": val2_id,
        "execution_id": exec1_id,
        "validation_type": "checksum",
        "target_collection": "customers",
        "status": "passed",
        "source_value": "a1b2c3d4e5f6",
        "target_value": "a1b2c3d4e5f6",
        "discrepancy_count": 0,
        "details": None,
        "validated_at": now - timedelta(hours=2) + timedelta(minutes=47),
        "created_at": now - timedelta(hours=2) + timedelta(minutes=47),
    }
    
    val3_id = str(uuid.uuid4())
    store[_VALIDATION_RESULTS][val3_id] = {
        "id": val3_id,
        "execution_id": exec3_id,
        "validation_type": "schema_validation",
        "target_collection": "inventory",
        "status": "failed",
        "source_value": None,
        "target_value": None,
        "discrepancy_count": 480,
        "details": "Schema validation failed: connection lost before validation could complete",
        "validated_at": now - timedelta(hours=1) + timedelta(minutes=11),
        "created_at": now - timedelta(hours=1) + timedelta(minutes=11),
    }
    
    val4_id = str(uuid.uuid4())
    store[_VALIDATION_RESULTS][val4_id] = {
        "id": val4_id,
        "execution_id": exec4_id,
        "validation_type": "referential_integrity",
        "target_collection": "products",
        "status": "passed",
        "source_value": "8750",
        "target_value": "8750",
        "discrepancy_count": 0,
        "details": "All foreign key references validated successfully",
        "validated_at": now - timedelta(days=7) + timedelta(hours=2, minutes=5),
        "created_at": now - timedelta(days=7) + timedelta(hours=2, minutes=5),
    }
    
    val5_id = str(uuid.uuid4())
    store[_VALIDATION_RESULTS][val5_id] = {
        "id": val5_id,
        "execution_id": exec4_id,
        "validation_type": "row_count",
        "target_collection": "products",
        "status": "passed",
        "source_value": "8750",
        "target_value": "8750",
        "discrepancy_count": 0,
        "details": None,
        "validated_at": now - timedelta(days=7) + timedelta(hours=2, minutes=3),
        "created_at": now - timedelta(days=7) + timedelta(hours=2, minutes=3),
    }