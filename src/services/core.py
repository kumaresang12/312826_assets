import uuid
from datetime import datetime
from typing import Any, Optional, Literal
from src.schemas import CreateCalculation, UpdateSettings, CalculationResult, CalculationsList, Calculation, Settings
from src.database import get_store
import math

_CALCULATIONS_COLLECTION = "calculations"
_SETTINGS_COLLECTION = "settings"
_DEFAULT_SETTINGS_ID = "default"

def format_number(value: float, decimal_places: int = 2, thousands_separator: bool = True) -> str:
    """Format a number according to settings"""
    if math.isnan(value) or math.isinf(value):
        return "Error"
    
    # Round to specified decimal places
    formatted = f"{value:.{decimal_places}f}"
    
    if thousands_separator and abs(value) >= 1000:
        parts = formatted.split('.')
        # Add thousands separators to the integer part
        integer_part = parts[0]
        if integer_part.startswith('-'):
            sign = '-'
            integer_part = integer_part[1:]
        else:
            sign = ''
        
        # Add commas every 3 digits from right to left
        integer_with_commas = ''
        for i, digit in enumerate(reversed(integer_part)):
            if i > 0 and i % 3 == 0:
                integer_with_commas = ',' + integer_with_commas
            integer_with_commas = digit + integer_with_commas
        
        if len(parts) > 1:
            formatted = f"{sign}{integer_with_commas}.{parts[1]}"
        else:
            formatted = f"{sign}{integer_with_commas}"
    
    return formatted

def perform_calculation(store: dict[str, Any], operand1: float, operator: str, operand2: float) -> CalculationResult:
    """Perform arithmetic calculation"""
    settings = get_settings(store)
    
    error = None
    result = None
    
    try:
        if operator == "+":
            result = operand1 + operand2
        elif operator == "-":
            result = operand1 - operand2
        elif operator == "*":
            result = operand1 * operand2
        elif operator == "/":
            if operand2 == 0:
                error = "Cannot divide by zero"
            else:
                result = operand1 / operand2
        
        # Check if result is within valid range
        if result is not None and (result < -999999999.99 or result > 999999999.99):
            error = "Result out of range"
            result = None
            
    except (OverflowError, ZeroDivisionError):
        error = "Calculation error"
        result = None
    
    if error:
        formatted_result = "Error"
    else:
        formatted_result = format_number(
            result, 
            settings.decimal_places, 
            settings.thousands_separator
        )
    
    return CalculationResult(
        result=result,
        formatted_result=formatted_result,
        error=error
    )

def create_calculation(store: dict[str, Any], data: CreateCalculation) -> dict:
    """Save calculation to history"""
    # Validate operands are within range
    if (data.operand1 < -999999999.99 or data.operand1 > 999999999.99 or
        data.operand2 < -999999999.99 or data.operand2 > 999999999.99):
        raise ValueError("Operands must be within range -999999999.99 to 999999999.99")
    
    # Validate result if provided
    if data.result is not None and (data.result < -999999999.99 or data.result > 999999999.99):
        raise ValueError("Result must be within range -999999999.99 to 999999999.99")
    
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
    operator: Optional[str] = None,
    page: int = 1, 
    page_size: int = 20,
    sort_by: str = "created_at", 
    order: str = "desc"
) -> CalculationsList:
    """Get calculation history with filtering, sorting, and pagination"""
    items = list(store[_CALCULATIONS_COLLECTION].values())
    
    # Filter by operator if provided
    if operator:
        items = [item for item in items if item.get("operator") == operator]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "result":
        # Sort by result, putting None values last
        items.sort(key=lambda x: (x.get("result") is None, x.get("result") or 0), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return CalculationsList(
        items=paginated,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages
    )

def get_calculation(store: dict[str, Any], calculation_id: str) -> Optional[dict]:
    """Get single calculation"""
    return store[_CALCULATIONS_COLLECTION].get(calculation_id)

def delete_calculation(store: dict[str, Any], calculation_id: str) -> bool:
    """Delete calculation from history"""
    if calculation_id not in store[_CALCULATIONS_COLLECTION]:
        return False
    del store[_CALCULATIONS_COLLECTION][calculation_id]
    return True

def get_settings(store: dict[str, Any]) -> Settings:
    """Get calculator settings, create default if none exist"""
    settings = store[_SETTINGS_COLLECTION].get(_DEFAULT_SETTINGS_ID)
    if not settings:
        # Create default settings
        now = datetime.utcnow()
        settings = {
            "id": _DEFAULT_SETTINGS_ID,
            "decimal_places": 2,
            "max_display_length": 16,
            "result_timeout": 3000,
            "thousands_separator": True,
            "created_at": now,
            "updated_at": now,
        }
        store[_SETTINGS_COLLECTION][_DEFAULT_SETTINGS_ID] = settings
    
    return Settings(**settings)

def update_settings(store: dict[str, Any], data: UpdateSettings) -> Settings:
    """Update calculator settings"""
    current_settings = get_settings(store)
    
    # Update only the fields that were provided
    update_data = data.model_dump(exclude_unset=True)
    settings_dict = current_settings.model_dump()
    
    for field, value in update_data.items():
        settings_dict[field] = value
    
    settings_dict["updated_at"] = datetime.utcnow()
    store[_SETTINGS_COLLECTION][_DEFAULT_SETTINGS_ID] = settings_dict
    
    return Settings(**settings_dict)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Create default settings if not present
    if not store[_SETTINGS_COLLECTION]:
        get_settings(store)  # This will create default settings
    
    # Create sample calculations if not present
    if store[_CALCULATIONS_COLLECTION]:
        return  # Already seeded
    
    # Create sample calculations
    sample_calculations = [
        CreateCalculation(
            operand1=10.5,
            operator="+",
            operand2=5.25,
            result=15.75,
            formatted_result="15.75",
            error_message=None
        ),
        CreateCalculation(
            operand1=100.0,
            operator="-",
            operand2=25.5,
            result=74.5,
            formatted_result="74.50",
            error_message=None
        ),
        CreateCalculation(
            operand1=12.0,
            operator="*",
            operand2=8.5,
            result=102.0,
            formatted_result="102.00",
            error_message=None
        ),
        CreateCalculation(
            operand1=50.0,
            operator="/",
            operand2=0.0,
            result=None,
            formatted_result="Error",
            error_message="Cannot divide by zero"
        ),
        CreateCalculation(
            operand1=1000.0,
            operator="+",
            operand2=234.56,
            result=1234.56,
            formatted_result="1,234.56",
            error_message=None
        )
    ]
    
    for calc_data in sample_calculations:
        create_calculation(store, calc_data)