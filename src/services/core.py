import uuid
import math
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import CalculationCreate, ConstantCreate, ConstantUpdate, SettingsUpdate
from src.database import get_store

_CALCULATIONS_COLLECTION = "calculations"
_CONSTANTS_COLLECTION = "constants"
_SETTINGS_COLLECTION = "settings"

# Calculation functions
def create_calculation(store: dict[str, Any], data: CalculationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now
    }
    store[_CALCULATIONS_COLLECTION][record_id] = record
    
    # Enforce history limit
    settings = get_settings(store)
    _enforce_history_limit(store, settings["history_limit"])
    
    return record

def get_calculation(store: dict[str, Any], calculation_id: str) -> Optional[dict]:
    return store[_CALCULATIONS_COLLECTION].get(calculation_id)

def get_calculations(
    store: dict[str, Any],
    search: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_CALCULATIONS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items
            if search_lower in item.get("expression", "").lower() or 
               search_lower in item.get("result", "").lower()
        ]
    
    # Date range filter
    if start_date or end_date:
        filtered_items = []
        for item in items:
            item_date = item.get("created_at")
            if isinstance(item_date, datetime):
                item_date = item_date.date()
            elif isinstance(item_date, str):
                item_date = datetime.fromisoformat(item_date.replace('Z', '+00:00')).date()
            
            if start_date and item_date < start_date:
                continue
            if end_date and item_date > end_date:
                continue
            filtered_items.append(item)
        items = filtered_items
    
    # Sort by created_at DESC
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "calculations": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def delete_calculation(store: dict[str, Any], calculation_id: str) -> bool:
    if calculation_id not in store[_CALCULATIONS_COLLECTION]:
        return False
    del store[_CALCULATIONS_COLLECTION][calculation_id]
    return True

def batch_delete_calculations(store: dict[str, Any], calculation_ids: List[str]) -> None:
    for calc_id in calculation_ids:
        store[_CALCULATIONS_COLLECTION].pop(calc_id, None)

def _enforce_history_limit(store: dict[str, Any], limit: int) -> None:
    calculations = list(store[_CALCULATIONS_COLLECTION].values())
    if len(calculations) <= limit:
        return
    
    # Sort by created_at and keep only the most recent 'limit' entries
    calculations.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    to_keep = calculations[:limit]
    
    # Clear and rebuild collection
    store[_CALCULATIONS_COLLECTION].clear()
    for calc in to_keep:
        store[_CALCULATIONS_COLLECTION][calc["id"]] = calc

# Constant functions
def get_constants(store: dict[str, Any]) -> List[dict]:
    items = list(store[_CONSTANTS_COLLECTION].values())
    # Sort by category, then by name
    items.sort(key=lambda x: (x.get("category", ""), x.get("name", "")))
    return items

def create_constant(store: dict[str, Any], data: ConstantCreate) -> dict:
    # Check symbol uniqueness
    existing_symbols = {c.get("symbol") for c in store[_CONSTANTS_COLLECTION].values()}
    if data.symbol in existing_symbols:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Symbol already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_custom": True,
        "created_at": now,
        "updated_at": now
    }
    store[_CONSTANTS_COLLECTION][record_id] = record
    return record

def update_constant(store: dict[str, Any], constant_id: str, data: ConstantUpdate) -> Optional[dict]:
    record = store[_CONSTANTS_COLLECTION].get(constant_id)
    if not record:
        return None
    
    # Only allow updating custom constants
    if not record.get("is_custom", False):
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Cannot modify built-in constants")
    
    # Check symbol uniqueness if being updated
    update_dict = data.model_dump(exclude_unset=True)
    if "symbol" in update_dict:
        existing_symbols = {
            c.get("symbol") for c in store[_CONSTANTS_COLLECTION].values() 
            if c.get("id") != constant_id
        }
        if update_dict["symbol"] in existing_symbols:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Symbol already exists")
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_constant(store: dict[str, Any], constant_id: str) -> bool:
    record = store[_CONSTANTS_COLLECTION].get(constant_id)
    if not record:
        return False
    
    # Only allow deleting custom constants
    if not record.get("is_custom", False):
        return False
    
    del store[_CONSTANTS_COLLECTION][constant_id]
    return True

# Settings functions
def get_settings(store: dict[str, Any]) -> dict:
    # Return first settings record or create default
    settings_list = list(store[_SETTINGS_COLLECTION].values())
    if settings_list:
        return settings_list[0]
    
    # Create default settings
    return _create_default_settings(store)

def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    settings = get_settings(store)
    
    update_dict = data.model_dump(exclude_unset=True)
    old_history_limit = settings.get("history_limit", 100)
    
    for field, value in update_dict.items():
        settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    
    # If history limit was reduced, enforce it
    new_history_limit = settings.get("history_limit", 100)
    if new_history_limit < old_history_limit:
        _enforce_history_limit(store, new_history_limit)
    
    return settings

def _create_default_settings(store: dict[str, Any]) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "theme": "system",
        "angle_mode": "degrees",
        "decimal_places": 10,
        "scientific_notation": False,
        "haptic_feedback": True,
        "sound_enabled": False,
        "history_limit": 100,
        "created_at": now,
        "updated_at": now
    }
    store[_SETTINGS_COLLECTION][record_id] = record
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed built-in constants
    if not store[_CONSTANTS_COLLECTION]:
        built_in_constants = [
            {
                "name": "Pi", "symbol": "π", "value": math.pi,
                "description": "Ratio of circle circumference to diameter",
                "category": "mathematical", "is_custom": False
            },
            {
                "name": "Euler's number", "symbol": "e", "value": math.e,
                "description": "Base of natural logarithm",
                "category": "mathematical", "is_custom": False
            },
            {
                "name": "Golden ratio", "symbol": "φ", "value": (1 + math.sqrt(5)) / 2,
                "description": "Golden ratio constant",
                "category": "mathematical", "is_custom": False
            },
            {
                "name": "Speed of light", "symbol": "c", "value": 299792458,
                "description": "Speed of light in vacuum (m/s)",
                "category": "physical", "is_custom": False
            },
            {
                "name": "Planck constant", "symbol": "h", "value": 6.62607015e-34,
                "description": "Planck constant (J⋅Hz⁻¹)",
                "category": "physical", "is_custom": False
            }
        ]
        
        now = datetime.utcnow()
        for const_data in built_in_constants:
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                **const_data,
                "created_at": now,
                "updated_at": now
            }
            store[_CONSTANTS_COLLECTION][record_id] = record
    
    # Seed sample calculations
    if not store[_CALCULATIONS_COLLECTION]:
        sample_calculations = [
            {
                "expression": "2 + 3 * 4",
                "result": "14",
                "calculation_type": "basic"
            },
            {
                "expression": "sin(30°)",
                "result": "0.5",
                "calculation_type": "trigonometric",
                "angle_mode": "degrees"
            },
            {
                "expression": "log(100)",
                "result": "2",
                "calculation_type": "logarithmic"
            },
            {
                "expression": "√16",
                "result": "4",
                "calculation_type": "basic"
            },
            {
                "expression": "5!",
                "result": "120",
                "calculation_type": "factorial"
            }
        ]
        
        base_time = datetime.utcnow() - timedelta(days=7)
        for i, calc_data in enumerate(sample_calculations):
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                **calc_data,
                "created_at": base_time + timedelta(hours=i * 2)
            }
            store[_CALCULATIONS_COLLECTION][record_id] = record
    
    # Ensure default settings exist
    if not store[_SETTINGS_COLLECTION]:
        _create_default_settings(store)