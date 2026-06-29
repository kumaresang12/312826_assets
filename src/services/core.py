import uuid
import json
import random
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    DatasetCreate, DatasetUpdate,
    ValidationCreate,
    ReconciliationCreate,
)
from src.database import get_store

_DATASETS = "datasets"
_VALIDATIONS = "validations"
_RECONCILIATIONS = "reconciliations"

# Valid status transitions for datasets
_STATUS_TRANSITIONS = {
    "draft": ["active"],
    "active": ["deprecated"],
    "deprecated": ["archived"],
    "archived": [],
}


def _validate_json(json_string: str) -> bool:
    """Check if a string is valid JSON."""
    try:
        json.loads(json_string)
        return True
    except (json.JSONDecodeError, TypeError):
        return False


def _is_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if dataset name is unique (case-insensitive)."""
    name_lower = name.lower()
    for dataset_id, dataset in store[_DATASETS].items():
        if exclude_id and dataset_id == exclude_id:
            continue
        if dataset.get("name", "").lower() == name_lower:
            return False
    return True


# Dataset functions
def create_dataset(store: dict[str, Any], data: DatasetCreate) -> dict:
    # Validate schema_definition is valid JSON
    if not _validate_json(data.schema_definition):
        return {"error": True, "status_code": 422, "message": "schema_definition must be valid JSON"}
    
    # Check name uniqueness
    if not _is_name_unique(store, data.name):
        return {"error": True, "status_code": 422, "message": "Dataset name already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "data_source": data.data_source,
        "status": "draft",
        "schema_definition": data.schema_definition,
        "freshness_threshold_minutes": data.freshness_threshold_minutes,
        "enable_temporal_tracking": data.enable_temporal_tracking,
        "enable_immutable_layers": data.enable_immutable_layers,
        "record_count": 0,
        "last_sync_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DATASETS][record_id] = record
    return record


def get_dataset(store: dict[str, Any], dataset_id: str) -> Optional[dict]:
    return store[_DATASETS].get(dataset_id)


def get_datasets(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    data_source: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DATASETS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Data source filter
    if data_source:
        items = [i for i in items if i.get("data_source") == data_source]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "record_count":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_dataset(store: dict[str, Any], dataset_id: str, data: DatasetUpdate) -> Optional[dict]:
    record = store[_DATASETS].get(dataset_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate name uniqueness if name is being updated
    if "name" in update_data and update_data["name"] != record["name"]:
        if not _is_name_unique(store, update_data["name"], exclude_id=dataset_id):
            return {"error": True, "status_code": 422, "message": "Dataset name already exists"}
    
    # Validate status transition
    if "status" in update_data:
        current_status = record.get("status", "draft")
        new_status = update_data["status"]
        allowed = _STATUS_TRANSITIONS.get(current_status, [])
        if new_status != current_status and new_status not in allowed:
            return {
                "error": True,
                "status_code": 422,
                "message": f"Invalid status transition from {current_status} to {new_status}"
            }
    
    # schema_definition is immutable when status is active
    if "schema_definition" in update_data and record.get("status") == "active":
        return {"error": True, "status_code": 422, "message": "Cannot modify schema_definition when dataset is active"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_dataset(store: dict[str, Any], dataset_id: str) -> Optional[bool]:
    record = store[_DATASETS].get(dataset_id)
    if not record:
        return None
    
    # Only draft or archived datasets can be deleted
    if record.get("status") not in ["draft", "archived"]:
        return {"error": True, "status_code": 422, "message": "Only draft or archived datasets can be deleted"}
    
    # Cascade delete validations
    validation_ids_to_delete = [
        vid for vid, v in store[_VALIDATIONS].items()
        if v.get("dataset_id") == dataset_id
    ]
    for vid in validation_ids_to_delete:
        del store[_VALIDATIONS][vid]
    
    # Cascade delete reconciliations
    reconciliation_ids_to_delete = [
        rid for rid, r in store[_RECONCILIATIONS].items()
        if r.get("dataset_id") == dataset_id
    ]
    for rid in reconciliation_ids_to_delete:
        del store[_RECONCILIATIONS][rid]
    
    del store[_DATASETS][dataset_id]
    return True


# Validation functions
def create_validation(store: dict[str, Any], data: ValidationCreate) -> dict:
    # Verify dataset exists
    dataset = store[_DATASETS].get(data.dataset_id)
    if not dataset:
        return {"error": True, "status_code": 404, "message": "Dataset not found"}
    
    # Validate parameters is valid JSON
    if data.parameters and not _validate_json(data.parameters):
        return {"error": True, "status_code": 422, "message": "parameters must be valid JSON"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate validation result
    results = ["passed", "failed", "warning", "skipped"]
    result = random.choice(results[:3])  # Usually not skipped for triggered validations
    score = round(random.uniform(75, 100), 2) if result != "skipped" else None
    records_checked = random.randint(1000, 50000)
    records_failed = 0 if result == "passed" else random.randint(1, int(records_checked * 0.1))
    
    record = {
        "id": record_id,
        "dataset_id": data.dataset_id,
        "dataset_name": dataset["name"],
        "validation_type": data.validation_type,
        "result": result,
        "score": score,
        "records_checked": records_checked,
        "records_failed": records_failed,
        "error_details": None if result != "failed" else "Some records failed validation checks",
        "parameters": data.parameters,
        "executed_at": now,
        "duration_ms": random.randint(100, 5000),
        "created_at": now,
    }
    store[_VALIDATIONS][record_id] = record
    return record


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    validation = store[_VALIDATIONS].get(validation_id)
    if not validation:
        return None
    
    # Ensure dataset_name is populated
    dataset = store[_DATASETS].get(validation.get("dataset_id"))
    if dataset:
        validation["dataset_name"] = dataset["name"]
    return validation


def get_validations(
    store: dict[str, Any],
    dataset_id: Optional[str] = None,
    validation_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_VALIDATIONS].values())
    
    # Populate dataset_name
    for item in items:
        dataset = store[_DATASETS].get(item.get("dataset_id"))
        if dataset:
            item["dataset_name"] = dataset["name"]
    
    # Filters
    if dataset_id:
        items = [i for i in items if i.get("dataset_id") == dataset_id]
    
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]
    
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store[_VALIDATIONS]:
        return False
    del store[_VALIDATIONS][validation_id]
    return True


# Reconciliation functions
def create_reconciliation(store: dict[str, Any], data: ReconciliationCreate) -> dict:
    # Verify dataset exists
    dataset = store[_DATASETS].get(data.dataset_id)
    if not dataset:
        return {"error": True, "status_code": 404, "message": "Dataset not found"}
    
    # Validate comparison_fields is valid JSON array
    if data.comparison_fields:
        try:
            parsed = json.loads(data.comparison_fields)
            if not isinstance(parsed, list):
                return {"error": True, "status_code": 422, "message": "comparison_fields must be a JSON array"}
        except json.JSONDecodeError:
            return {"error": True, "status_code": 422, "message": "comparison_fields must be valid JSON"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate reconciliation results
    php_count = random.randint(5000, 50000)
    django_count = random.randint(int(php_count * 0.95), int(php_count * 1.05))
    sample_size = min(data.sample_size, php_count, django_count)
    matched = int(sample_size * random.uniform(0.92, 0.99))
    mismatched = sample_size - matched
    missing_php = random.randint(0, int(mismatched * 0.3))
    missing_django = random.randint(0, int(mismatched * 0.3))
    match_rate = round((matched / sample_size) * 100, 2) if sample_size > 0 else None
    
    record = {
        "id": record_id,
        "dataset_id": data.dataset_id,
        "dataset_name": dataset["name"],
        "status": "completed",  # Simulate immediate completion
        "php_record_count": php_count,
        "django_record_count": django_count,
        "matched_count": matched,
        "mismatched_count": mismatched,
        "missing_in_php_count": missing_php,
        "missing_in_django_count": missing_django,
        "match_rate": match_rate,
        "meets_threshold": match_rate >= 98.0 if match_rate is not None else None,
        "sample_size": sample_size,
        "comparison_fields": data.comparison_fields,
        "error_message": None,
        "started_at": now,
        "completed_at": now + timedelta(seconds=random.randint(10, 300)),
        "created_at": now,
    }
    store[_RECONCILIATIONS][record_id] = record
    return record


def get_reconciliation(store: dict[str, Any], reconciliation_id: str) -> Optional[dict]:
    reconciliation = store[_RECONCILIATIONS].get(reconciliation_id)
    if not reconciliation:
        return None
    
    # Ensure dataset_name is populated
    dataset = store[_DATASETS].get(reconciliation.get("dataset_id"))
    if dataset:
        reconciliation["dataset_name"] = dataset["name"]
    return reconciliation


def get_reconciliations(
    store: dict[str, Any],
    dataset_id: Optional[str] = None,
    status: Optional[str] = None,
    match_rate_min: Optional[float] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_RECONCILIATIONS].values())
    
    # Populate dataset_name
    for item in items:
        dataset = store[_DATASETS].get(item.get("dataset_id"))
        if dataset:
            item["dataset_name"] = dataset["name"]
    
    # Filters
    if dataset_id:
        items = [i for i in items if i.get("dataset_id") == dataset_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if match_rate_min is not None:
        items = [
            i for i in items
            if i.get("match_rate") is not None and i.get("match_rate") >= match_rate_min
        ]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "match_rate":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def delete_reconciliation(store: dict[str, Any], reconciliation_id: str) -> bool:
    if reconciliation_id not in store[_RECONCILIATIONS]:
        return False
    del store[_RECONCILIATIONS][reconciliation_id]
    return True


# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    datasets = list(store[_DATASETS].values())
    validations = list(store[_VALIDATIONS].values())
    reconciliations = list(store[_RECONCILIATIONS].values())
    
    # Populate dataset names for validations and reconciliations
    for v in validations:
        dataset = store[_DATASETS].get(v.get("dataset_id"))
        if dataset:
            v["dataset_name"] = dataset["name"]
    
    for r in reconciliations:
        dataset = store[_DATASETS].get(r.get("dataset_id"))
        if dataset:
            r["dataset_name"] = dataset["name"]
    
    today = datetime.utcnow().date()
    
    # Dataset stats
    total_datasets = len(datasets)
    active_datasets = sum(1 for d in datasets if d.get("status") == "active")
    
    # Today's validations
    today_validations = [
        v for v in validations
        if v.get("executed_at") and v["executed_at"].date() == today
    ]
    total_validations_today = len(today_validations)
    validations_passed_today = sum(1 for v in today_validations if v.get("result") == "passed")
    validations_failed_today = sum(1 for v in today_validations if v.get("result") == "failed")
    
    # Today's reconciliations
    today_reconciliations = [
        r for r in reconciliations
        if r.get("started_at") and r["started_at"].date() == today
    ]
    total_reconciliations_today = len(today_reconciliations)
    
    # Average match rate from completed reconciliations
    completed_recons = [r for r in reconciliations if r.get("status") == "completed" and r.get("match_rate") is not None]
    avg_match_rate = None
    if completed_recons:
        avg_match_rate = round(sum(r["match_rate"] for r in completed_recons) / len(completed_recons), 2)
    
    # Datasets below threshold (reconciliations with meets_threshold = False)
    datasets_below_threshold = len(set(
        r["dataset_id"] for r in reconciliations
        if r.get("meets_threshold") is False
    ))
    
    # Recent validations (sorted by executed_at desc, limit 5)
    recent_validations = sorted(validations, key=lambda v: v.get("executed_at") or datetime.min, reverse=True)[:5]
    
    # Recent reconciliations (sorted by started_at desc, limit 5)
    recent_reconciliations = sorted(reconciliations, key=lambda r: r.get("started_at") or datetime.min, reverse=True)[:5]
    
    return {
        "total_datasets": total_datasets,
        "active_datasets": active_datasets,
        "total_validations_today": total_validations_today,
        "validations_passed_today": validations_passed_today,
        "validations_failed_today": validations_failed_today,
        "total_reconciliations_today": total_reconciliations_today,
        "avg_match_rate": avg_match_rate,
        "datasets_below_threshold": datasets_below_threshold,
        "recent_validations": recent_validations,
        "recent_reconciliations": recent_reconciliations,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_DATASETS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample datasets
    datasets_data = [
        {
            "name": "User Profile Features",
            "description": "Feature dataset containing user demographics and behavior patterns for recommendation models",
            "data_source": "dual_write",
            "schema_definition": '{"type": "object", "properties": {"user_id": {"type": "string"}, "age": {"type": "integer"}, "signup_date": {"type": "string", "format": "date"}}}',
            "freshness_threshold_minutes": 5,
            "enable_temporal_tracking": True,
            "enable_immutable_layers": True,
            "status": "active",
            "record_count": 125000,
            "last_sync_at": now - timedelta(minutes=3),
        },
        {
            "name": "Transaction History",
            "description": "Historical transaction data for fraud detection and spending pattern analysis",
            "data_source": "php_legacy",
            "schema_definition": '{"type": "object", "properties": {"transaction_id": {"type": "string"}, "amount": {"type": "number"}, "timestamp": {"type": "string", "format": "date-time"}}}',
            "freshness_threshold_minutes": 15,
            "enable_temporal_tracking": True,
            "enable_immutable_layers": False,
            "status": "active",
            "record_count": 500000,
            "last_sync_at": now - timedelta(minutes=10),
        },
        {
            "name": "Product Catalog Features",
            "description": "Product metadata and embeddings for search and recommendation systems",
            "data_source": "django_new",
            "schema_definition": '{"type": "object", "properties": {"product_id": {"type": "string"}, "name": {"type": "string"}, "category": {"type": "string"}, "embedding": {"type": "array", "items": {"type": "number"}}}}',
            "freshness_threshold_minutes": 60,
            "enable_temporal_tracking": False,
            "enable_immutable_layers": True,
            "status": "draft",
            "record_count": 0,
            "last_sync_at": None,
        },
        {
            "name": "Customer Segmentation",
            "description": "Customer segments and lifetime value calculations",
            "data_source": "dual_write",
            "schema_definition": '{"type": "object", "properties": {"customer_id": {"type": "string"}, "segment": {"type": "string"}, "ltv": {"type": "number"}}}',
            "freshness_threshold_minutes": 30,
            "enable_temporal_tracking": True,
            "enable_immutable_layers": True,
            "status": "active",
            "record_count": 75000,
            "last_sync_at": now - timedelta(minutes=20),
        },
    ]
    
    created_datasets = []
    for i, ds_data in enumerate(datasets_data):
        record_id = str(uuid.uuid4())
        created_at = now - timedelta(days=30 - i * 5)
        record = {
            "id": record_id,
            "name": ds_data["name"],
            "description": ds_data["description"],
            "data_source": ds_data["data_source"],
            "status": ds_data["status"],
            "schema_definition": ds_data["schema_definition"],
            "freshness_threshold_minutes": ds_data["freshness_threshold_minutes"],
            "enable_temporal_tracking": ds_data["enable_temporal_tracking"],
            "enable_immutable_layers": ds_data["enable_immutable_layers"],
            "record_count": ds_data["record_count"],
            "last_sync_at": ds_data["last_sync_at"],
            "created_at": created_at,
            "updated_at": now - timedelta(hours=i * 2),
        }
        store[_DATASETS][record_id] = record
        created_datasets.append(record)
    
    # Create sample validations
    validation_types = ["schema", "freshness", "completeness", "accuracy", "consistency"]
    results = ["passed", "failed", "warning"]
    
    for ds in created_datasets[:3]:  # Only for active and one draft dataset
        for vt in validation_types[:3]:  # First 3 validation types
            record_id = str(uuid.uuid4())
            result = random.choice(results)
            executed_at = now - timedelta(hours=random.randint(1, 48))
            score = round(random.uniform(80, 100), 2) if result != "failed" else round(random.uniform(50, 75), 2)
            records_checked = random.randint(5000, 50000)
            records_failed = 0 if result == "passed" else random.randint(10, int(records_checked * 0.05))
            
            record = {
                "id": record_id,
                "dataset_id": ds["id"],
                "dataset_name": ds["name"],
                "validation_type": vt,
                "result": result,
                "score": score,
                "records_checked": records_checked,
                "records_failed": records_failed,
                "error_details": "Validation errors detected in some records" if result == "failed" else None,
                "parameters": "{}",
                "executed_at": executed_at,
                "duration_ms": random.randint(500, 3000),
                "created_at": executed_at,
            }
            store[_VALIDATIONS][record_id] = record
    
    # Create sample reconciliations
    for ds in created_datasets[:2]:  # Only dual_write and php_legacy datasets
        for i in range(2):  # 2 reconciliations per dataset
            record_id = str(uuid.uuid4())
            started_at = now - timedelta(hours=random.randint(2, 72))
            completed_at = started_at + timedelta(seconds=random.randint(30, 300))
            
            php_count = random.randint(10000, 100000)
            django_count = random.randint(int(php_count * 0.98), int(php_count * 1.02))
            sample_size = min(10000, php_count, django_count)
            matched = int(sample_size * random.uniform(0.95, 0.995))
            mismatched = sample_size - matched
            match_rate = round((matched / sample_size) * 100, 2)
            
            record = {
                "id": record_id,
                "dataset_id": ds["id"],
                "dataset_name": ds["name"],
                "status": "completed",
                "php_record_count": php_count,
                "django_record_count": django_count,
                "matched_count": matched,
                "mismatched_count": mismatched,
                "missing_in_php_count": random.randint(0, int(mismatched * 0.3)),
                "missing_in_django_count": random.randint(0, int(mismatched * 0.3)),
                "match_rate": match_rate,
                "meets_threshold": match_rate >= 98.0,
                "sample_size": sample_size,
                "comparison_fields": '["id", "name", "updated_at"]',
                "error_message": None,
                "started_at": started_at,
                "completed_at": completed_at,
                "created_at": started_at,
            }
            store[_RECONCILIATIONS][record_id] = record