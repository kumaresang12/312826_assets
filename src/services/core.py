import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Literal
from src.schemas import CalculationRequest, PreferencesRequest
from src.database import get_store

_CALCULATIONS_COLLECTION = "calculations"
_PREFERENCES_COLLECTION = "preferences"

def create_calculation(store: dict[str, Any], data: CalculationRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Convert data to dict and process
    calculation_data = data.model_dump()
    
    # Compute has_error field
    has_error = calculation_data.get("error_message") is not None
    
    record = {
        "id": record_id,
        **calculation_data,
        "has_error": has_error,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CALCULATIONS_COLLECTION][record_id] = record
    return record

def get_calculations(
    store: dict[str, Any],
    operation_type: Optional[str] = None,
    has_error: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
    sort_by: str = "created_at",
    order: str = "desc"
) -> dict:
    items = list(store[_CALCULATIONS_COLLECTION].values())
    
    # Filter by operation type
    if operation_type:
        items = [i for i in items if i.get("operation_type") == operation_type]
    
    # Filter by error status
    if has_error is not None:
        items = [i for i in items if i.get("has_error") == has_error]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "calculations": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def get_calculation(store: dict[str, Any], calculation_id: str) -> Optional[dict]:
    return store[_CALCULATIONS_COLLECTION].get(calculation_id)

def delete_calculation(store: dict[str, Any], calculation_id: str) -> bool:
    if calculation_id not in store[_CALCULATIONS_COLLECTION]:
        return False
    del store[_CALCULATIONS_COLLECTION][calculation_id]
    return True

def clear_calculations(store: dict[str, Any]) -> int:
    count = len(store[_CALCULATIONS_COLLECTION])
    store[_CALCULATIONS_COLLECTION].clear()
    return count

def get_preferences(store: dict[str, Any]) -> dict:
    # Return the single preferences record, create default if none exists
    preferences_items = list(store[_PREFERENCES_COLLECTION].values())
    if preferences_items:
        return preferences_items[0]
    
    # Create default preferences
    return _create_default_preferences(store)

def update_preferences(store: dict[str, Any], data: PreferencesRequest) -> dict:
    preferences_items = list(store[_PREFERENCES_COLLECTION].values())
    
    if preferences_items:
        # Update existing preferences
        existing = preferences_items[0]
        for field, value in data.model_dump(exclude_unset=True).items():
            existing[field] = value
        existing["updated_at"] = datetime.utcnow()
        return existing
    else:
        # Create new preferences
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        record = {
            "id": record_id,
            **data.model_dump(),
            "created_at": now,
            "updated_at": now,
        }
        
        store[_PREFERENCES_COLLECTION][record_id] = record
        return record

def get_calculation_stats(store: dict[str, Any], period: str = "all") -> dict:
    items = list(store[_CALCULATIONS_COLLECTION].values())
    
    # Filter by period
    if period != "all":
        now = datetime.utcnow()
        today = now.date()
        
        if period == "today":
            start_date = today
        elif period == "week":
            start_date = today - timedelta(days=7)
        elif period == "month":
            start_date = today - timedelta(days=30)
        elif period == "year":
            start_date = today - timedelta(days=365)
        else:
            start_date = None
        
        if start_date:
            items = [
                i for i in items
                if i.get("created_at") and i["created_at"].date() >= start_date
            ]
    
    total = len(items)
    
    # Calculate operation counts
    operation_counts = {
        "addition": 0,
        "subtraction": 0,
        "multiplication": 0,
        "division": 0
    }
    
    error_count = 0
    
    for item in items:
        op_type = item.get("operation_type")
        if op_type in operation_counts:
            operation_counts[op_type] += 1
        
        if item.get("has_error"):
            error_count += 1
    
    # Calculate error rate
    error_rate = (error_count / total * 100) if total > 0 else 0
    
    # Find most used operation
    most_used_operation = None
    if total > 0:
        max_count = max(operation_counts.values())
        if max_count > 0:
            for op, count in operation_counts.items():
                if count == max_count:
                    most_used_operation = op
                    break
    
    # Calculate average calculations per day
    if period == "all" and total > 0:
        # Find date range of all calculations
        dates = [i["created_at"].date() for i in items if i.get("created_at")]
        if dates:
            min_date = min(dates)
            max_date = max(dates)
            days = (max_date - min_date).days + 1
            average_per_day = total / days if days > 0 else total
        else:
            average_per_day = 0
    elif period == "today":
        average_per_day = total
    elif period == "week":
        average_per_day = total / 7
    elif period == "month":
        average_per_day = total / 30
    elif period == "year":
        average_per_day = total / 365
    else:
        average_per_day = 0
    
    return {
        "total_calculations": total,
        "operation_counts": operation_counts,
        "error_rate": error_rate,
        "most_used_operation": most_used_operation,
        "average_calculations_per_day": average_per_day
    }

def _create_default_preferences(store: dict[str, Any]) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "decimal_places": 2,
        "display_mode": "standard",
        "save_history": True,
        "sound_enabled": False,
        "theme": "dark",
        "auto_clear_errors": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PREFERENCES_COLLECTION][record_id] = record
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed calculations
    if not store[_CALCULATIONS_COLLECTION]:
        # Create sample calculations
        now = datetime.utcnow()
        
        calculations = [
            {
                "operand1": 15.5,
                "operation_type": "addition",
                "operand2": 4.2,
                "expression": "15.5 + 4.2",
                "result": 19.7,
                "error_message": None,
                "created_at": now - timedelta(hours=2)
            },
            {
                "operand1": 100.0,
                "operation_type": "subtraction", 
                "operand2": 37.5,
                "expression": "100 - 37.5",
                "result": 62.5,
                "error_message": None,
                "created_at": now - timedelta(hours=1)
            },
            {
                "operand1": 8.0,
                "operation_type": "multiplication",
                "operand2": 7.5,
                "expression": "8 × 7.5",
                "result": 60.0,
                "error_message": None,
                "created_at": now - timedelta(minutes=30)
            },
            {
                "operand1": 45.0,
                "operation_type": "division",
                "operand2": 0.0,
                "expression": "45 ÷ 0",
                "result": None,
                "error_message": "Division by zero",
                "created_at": now - timedelta(minutes=15)
            },
            {
                "operand1": 12.8,
                "operation_type": "division",
                "operand2": 3.2,
                "expression": "12.8 ÷ 3.2",
                "result": 4.0,
                "error_message": None,
                "created_at": now - timedelta(minutes=5)
            }
        ]
        
        for calc_data in calculations:
            record_id = str(uuid.uuid4())
            has_error = calc_data.get("error_message") is not None
            record = {
                "id": record_id,
                **calc_data,
                "has_error": has_error,
                "updated_at": calc_data["created_at"]
            }
            store[_CALCULATIONS_COLLECTION][record_id] = record
    
    # Seed preferences (create default if none exists)
    if not store[_PREFERENCES_COLLECTION]:
        _create_default_preferences(store)