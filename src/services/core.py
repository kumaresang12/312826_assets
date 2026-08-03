"""Core business logic with in-memory storage."""
import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import CalculationCreate, MemoryUpdate

_CALCULATIONS = "calculations"
_MEMORY = "memory"
_MEMORY_KEY = "singleton"


def _round_result(value: float) -> float:
    """Round to 8 decimal places."""
    return round(value, 8)


def _generate_expression(operand1: float, operand2: float, operation: str) -> str:
    """Generate human-readable expression string."""
    op_symbols = {
        "add": "+",
        "subtract": "-",
        "multiply": "×",
        "divide": "÷",
    }
    symbol = op_symbols.get(operation, operation)
    return f"{operand1} {symbol} {operand2}"


def create_calculation(store: dict[str, Any], data: CalculationCreate) -> dict:
    """Create a new calculation."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    operand1 = data.operand1
    operand2 = data.operand2
    operation = data.operation
    
    is_error = False
    error_message = None
    result = 0.0
    
    if operation == "add":
        result = _round_result(operand1 + operand2)
    elif operation == "subtract":
        result = _round_result(operand1 - operand2)
    elif operation == "multiply":
        result = _round_result(operand1 * operand2)
    elif operation == "divide":
        if operand2 == 0:
            is_error = True
            error_message = "Division by zero"
            result = 0.0
        else:
            result = _round_result(operand1 / operand2)
    
    expression = data.expression
    if not expression:
        expression = _generate_expression(operand1, operand2, operation)
    
    record = {
        "id": record_id,
        "operand1": operand1,
        "operand2": operand2,
        "operation": operation,
        "result": result,
        "expression": expression,
        "is_error": is_error,
        "error_message": error_message,
        "created_at": now,
    }
    
    store[_CALCULATIONS][record_id] = record
    return record


def get_calculation(store: dict[str, Any], calculation_id: str) -> Optional[dict]:
    """Get a calculation by ID."""
    return store[_CALCULATIONS].get(calculation_id)


def list_calculations(
    store: dict[str, Any],
    operation: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List calculations with filtering, sorting, and pagination."""
    items = list(store[_CALCULATIONS].values())
    
    if operation:
        items = [i for i in items if i.get("operation") == operation]
    
    if date_from:
        items = [i for i in items if i.get("created_at").date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at").date() <= date_to]
    
    reverse = (order == "desc")
    if sort_by == "result":
        items.sort(key=lambda i: i.get("result", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def delete_calculation(store: dict[str, Any], calculation_id: str) -> bool:
    """Delete a calculation by ID."""
    if calculation_id not in store[_CALCULATIONS]:
        return False
    del store[_CALCULATIONS][calculation_id]
    return True


def clear_calculations(store: dict[str, Any]) -> None:
    """Clear all calculations."""
    store[_CALCULATIONS].clear()


def get_calculation_statistics(store: dict[str, Any]) -> dict:
    """Get calculation statistics."""
    items = list(store[_CALCULATIONS].values())
    
    total_calculations = len(items)
    error_count = sum(1 for i in items if i.get("is_error", False))
    
    operations_breakdown = {
        "add": 0,
        "subtract": 0,
        "multiply": 0,
        "divide": 0,
    }
    
    for item in items:
        op = item.get("operation")
        if op in operations_breakdown:
            operations_breakdown[op] += 1
    
    last_calculation_at = None
    if items:
        sorted_items = sorted(items, key=lambda i: i.get("created_at", datetime.min), reverse=True)
        last_calculation_at = sorted_items[0].get("created_at")
    
    return {
        "total_calculations": total_calculations,
        "operations_breakdown": operations_breakdown,
        "error_count": error_count,
        "last_calculation_at": last_calculation_at,
    }


def get_memory(store: dict[str, Any]) -> dict:
    """Get memory value, creating default if not exists."""
    if _MEMORY_KEY not in store[_MEMORY]:
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store[_MEMORY][_MEMORY_KEY] = {
            "id": record_id,
            "value": 0.0,
            "updated_at": now,
        }
    return store[_MEMORY][_MEMORY_KEY]


def update_memory(store: dict[str, Any], data: MemoryUpdate) -> dict:
    """Update memory value."""
    record = get_memory(store)
    record["value"] = _round_result(data.value)
    record["updated_at"] = datetime.utcnow()
    return record


def clear_memory(store: dict[str, Any]) -> None:
    """Clear memory (reset to zero)."""
    record = get_memory(store)
    record["value"] = 0.0
    record["updated_at"] = datetime.utcnow()


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[_CALCULATIONS]:
        return
    
    from src.schemas import CalculationCreate
    
    sample_calculations = [
        CalculationCreate(operand1=15.5, operand2=4.5, operation="add"),
        CalculationCreate(operand1=100, operand2=37, operation="subtract"),
        CalculationCreate(operand1=12, operand2=8, operation="multiply"),
        CalculationCreate(operand1=144, operand2=12, operation="divide"),
        CalculationCreate(operand1=50, operand2=0, operation="divide"),
    ]
    
    for calc_data in sample_calculations:
        create_calculation(store, calc_data)
    
    get_memory(store)