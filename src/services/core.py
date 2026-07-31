"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import CalculationCreate, MemoryCreate, MemoryUpdate
from src.database import get_store

_CALCULATIONS = "calculations"
_MEMORIES = "memories"


def _format_number_display(value: float) -> str:
    """Format a number for display with scientific notation if needed."""
    if value is None:
        return "Error"
    
    abs_value = abs(value)
    
    # Use scientific notation for very large or very small numbers
    if abs_value != 0 and (abs_value >= 1e12 or abs_value < 1e-12):
        return f"{value:.2e}"
    
    # For regular numbers, show up to 10 decimal places, trimmed
    formatted = f"{value:.10f}".rstrip('0').rstrip('.')
    return formatted


def _perform_calculation(operand1: float, operation: str, operand2: float) -> tuple[Optional[float], bool, Optional[str]]:
    """Perform the arithmetic calculation and return (result, is_error, error_message)."""
    if operation == "add":
        return operand1 + operand2, False, None
    elif operation == "subtract":
        return operand1 - operand2, False, None
    elif operation == "multiply":
        return operand1 * operand2, False, None
    elif operation == "divide":
        if operand2 == 0:
            return None, True, "Cannot divide by zero"
        return operand1 / operand2, False, None
    else:
        return None, True, f"Unknown operation: {operation}"


def create_calculation(store: dict[str, Any], data: CalculationCreate) -> dict:
    """Create a new calculation and store it."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    result, is_error, error_message = _perform_calculation(
        data.operand1, data.operation, data.operand2
    )
    
    result_display = _format_number_display(result) if not is_error else "Error"
    
    record = {
        "id": record_id,
        "expression": data.expression,
        "operand1": data.operand1,
        "operation": data.operation,
        "operand2": data.operand2,
        "result": result,
        "result_display": result_display,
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
    
    # Filter by operation
    if operation:
        items = [i for i in items if i.get("operation") == operation]
    
    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("created_at").date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at").date() <= date_to]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "result":
        # Handle None results (errors) by putting them at the end
        items.sort(key=lambda i: (i.get("result") is None, i.get("result") or 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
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


def _next_memory_name(store: dict[str, Any]) -> str:
    """Generate the next auto memory name (M1, M2, etc.)."""
    count = len(store[_MEMORIES])
    return f"M{count + 1}"


def create_memory(store: dict[str, Any], data: MemoryCreate) -> dict:
    """Create a new memory slot."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    name = data.name if data.name else _next_memory_name(store)
    value_display = _format_number_display(data.value)
    
    record = {
        "id": record_id,
        "name": name,
        "value": data.value,
        "value_display": value_display,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_MEMORIES][record_id] = record
    return record


def get_memory(store: dict[str, Any], memory_id: str) -> Optional[dict]:
    """Get a memory by ID."""
    return store[_MEMORIES].get(memory_id)


def list_memories(
    store: dict[str, Any],
    sort_by: str = "created_at",
    order: str = "desc",
) -> dict:
    """List all memory slots with sorting."""
    items = list(store[_MEMORIES].values())
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "value":
        items.sort(key=lambda i: i.get("value") or 0, reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    return {
        "items": items,
        "total": len(items),
    }


def update_memory(store: dict[str, Any], memory_id: str, data: MemoryUpdate) -> Optional[dict]:
    """Update a memory slot."""
    record = store[_MEMORIES].get(memory_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate value_display if value was updated
    if "value" in update_data:
        record["value_display"] = _format_number_display(record["value"])
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_memory(store: dict[str, Any], memory_id: str) -> bool:
    """Delete a memory by ID."""
    if memory_id not in store[_MEMORIES]:
        return False
    del store[_MEMORIES][memory_id]
    return True


def clear_memories(store: dict[str, Any]) -> None:
    """Clear all memory slots."""
    store[_MEMORIES].clear()


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed calculations if empty
    if not store[_CALCULATIONS]:
        from src.schemas import CalculationCreate
        
        sample_calculations = [
            CalculationCreate(expression="25 + 17", operand1=25.0, operation="add", operand2=17.0),
            CalculationCreate(expression="100 - 42", operand1=100.0, operation="subtract", operand2=42.0),
            CalculationCreate(expression="7 * 8", operand1=7.0, operation="multiply", operand2=8.0),
            CalculationCreate(expression="144 / 12", operand1=144.0, operation="divide", operand2=12.0),
            CalculationCreate(expression="3.14159 * 2", operand1=3.14159, operation="multiply", operand2=2.0),
        ]
        
        for calc in sample_calculations:
            create_calculation(store, calc)
    
    # Seed memories if empty
    if not store[_MEMORIES]:
        from src.schemas import MemoryCreate
        
        sample_memories = [
            MemoryCreate(name="Pi", value=3.14159265359),
            MemoryCreate(name="Euler", value=2.71828182846),
            MemoryCreate(name="Golden Ratio", value=1.61803398875),
        ]
        
        for mem in sample_memories:
            create_memory(store, mem)