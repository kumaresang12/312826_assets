import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import CalculationRequest, PreferencesRequest
from src.database import get_store

_CALCULATIONS_COLLECTION = "calculations"
_PREFERENCES_COLLECTION = "preferences"

def create_calculation(store: dict[str, Any], data: CalculationRequest) -> dict:
    """Create a new calculation record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[_CALCULATIONS_COLLECTION][record_id] = record
    return record

def get_calculations(
    store: dict[str, Any],
    page: int = 1,
    page_size: int = 50,
    operation: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> dict:
    """Get calculations with filtering and pagination."""
    items = list(store[_CALCULATIONS_COLLECTION].values())
    
    # Filter by operation
    if operation:
        items = [item for item in items if item.get("operation") == operation]
    
    # Filter by date range
    if date_from or date_to:
        filtered_items = []
        for item in items:
            created_at = item.get("created_at")
            if isinstance(created_at, datetime):
                item_date = created_at.date()
                if date_from and item_date < date_from:
                    continue
                if date_to and item_date > date_to:
                    continue
                filtered_items.append(item)
        items = filtered_items
    
    # Sort by created_at descending
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated_items = items[start:start + page_size]
    
    return {
        "calculations": paginated_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_calculation(store: dict[str, Any], calculation_id: str) -> Optional[dict]:
    """Get a specific calculation by ID."""
    return store[_CALCULATIONS_COLLECTION].get(calculation_id)

def delete_calculation(store: dict[str, Any], calculation_id: str) -> bool:
    """Delete a calculation by ID."""
    if calculation_id not in store[_CALCULATIONS_COLLECTION]:
        return False
    del store[_CALCULATIONS_COLLECTION][calculation_id]
    return True

def clear_calculations(store: dict[str, Any]) -> None:
    """Clear all calculations."""
    store[_CALCULATIONS_COLLECTION].clear()

def get_preferences(store: dict[str, Any]) -> dict:
    """Get user preferences, creating defaults if none exist."""
    # Look for existing preferences (should only be one)
    preferences_items = list(store[_PREFERENCES_COLLECTION].values())
    if preferences_items:
        return preferences_items[0]
    
    # Create default preferences
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    default_preferences = {
        "id": record_id,
        "theme": "light",
        "decimal_places": 2,
        "sound_enabled": True,
        "keyboard_shortcuts": True,
        "history_limit": 100,
        "created_at": now,
        "updated_at": now,
    }
    store[_PREFERENCES_COLLECTION][record_id] = default_preferences
    return default_preferences

def update_preferences(store: dict[str, Any], data: PreferencesRequest) -> dict:
    """Update user preferences."""
    # Get existing preferences or create defaults
    existing = get_preferences(store)
    
    # Update with provided values (partial update)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        existing[field] = value
    
    existing["updated_at"] = datetime.utcnow()
    return existing

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed calculations if empty
    if not store[_CALCULATIONS_COLLECTION]:
        sample_calculations = [
            CalculationRequest(
                expression="15.5 + 24.3",
                result=39.8,
                operation="add",
                operand1=15.5,
                operand2=24.3
            ),
            CalculationRequest(
                expression="100 - 37.5",
                result=62.5,
                operation="subtract",
                operand1=100.0,
                operand2=37.5
            ),
            CalculationRequest(
                expression="8.5 × 12",
                result=102.0,
                operation="multiply",
                operand1=8.5,
                operand2=12.0
            ),
            CalculationRequest(
                expression="225 ÷ 15",
                result=15.0,
                operation="divide",
                operand1=225.0,
                operand2=15.0
            )
        ]
        
        for calc in sample_calculations:
            create_calculation(store, calc)
    
    # Preferences will be created on first access via get_preferences()