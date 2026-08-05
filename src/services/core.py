import uuid
import re
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import CalculationCreate, FormulaCreate, FormulaUpdate
from src.database import get_store

_CALCULATIONS_COLLECTION = "calculations"
_FORMULAS_COLLECTION = "formulas"

def create_calculation(store: dict[str, Any], data: CalculationCreate) -> dict:
    """Create a new calculation record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate expression and result precision
    expression = data.expression.strip()
    result = round(data.result, 10)  # 10 decimal places maximum
    
    # Enforce value bounds
    if abs(result) > 999999999.9999999999:
        raise ValueError("Result value exceeds maximum allowed range")
    
    record = {
        "id": record_id,
        "expression": expression,
        "result": result,
        "operation_type": data.operation_type,
        "operand_a": round(data.operand_a, 10) if data.operand_a is not None else None,
        "operand_b": round(data.operand_b, 10) if data.operand_b is not None else None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_CALCULATIONS_COLLECTION][record_id] = record
    return record

def get_calculations(
    store: dict[str, Any],
    operation_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of calculations with filtering and sorting."""
    items = list(store[_CALCULATIONS_COLLECTION].values())
    
    # Filter by operation type if provided
    if operation_type:
        items = [i for i in items if i.get("operation_type") == operation_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "operation_type":
        items.sort(key=lambda i: i.get("operation_type") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_calculation(store: dict[str, Any], calculation_id: str) -> Optional[dict]:
    """Get a single calculation by ID."""
    return store[_CALCULATIONS_COLLECTION].get(calculation_id)

def delete_calculation(store: dict[str, Any], calculation_id: str) -> bool:
    """Delete a calculation record."""
    if calculation_id not in store[_CALCULATIONS_COLLECTION]:
        return False
    del store[_CALCULATIONS_COLLECTION][calculation_id]
    return True

def get_calculation_stats(store: dict[str, Any]) -> dict:
    """Get calculation statistics."""
    items = list(store[_CALCULATIONS_COLLECTION].values())
    total_calculations = len(items)
    
    # Operations breakdown
    operations_breakdown = {
        "add": 0,
        "subtract": 0,
        "multiply": 0,
        "divide": 0
    }
    
    for item in items:
        op_type = item.get("operation_type")
        if op_type in operations_breakdown:
            operations_breakdown[op_type] += 1
    
    # Recent activity (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_activity = sum(
        1 for item in items
        if item.get("created_at") and item["created_at"] > seven_days_ago
    )
    
    # Average per day
    average_per_day = 0.0
    if items:
        # Find the earliest calculation date
        earliest = min(item["created_at"] for item in items if item.get("created_at"))
        days_since_first = (datetime.utcnow() - earliest).days + 1
        if days_since_first > 0:
            average_per_day = round(total_calculations / days_since_first, 2)
    
    return {
        "total_calculations": total_calculations,
        "operations_breakdown": operations_breakdown,
        "recent_activity": recent_activity,
        "average_per_day": average_per_day
    }

def create_formula(store: dict[str, Any], data: FormulaCreate) -> dict:
    """Create a new formula record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Check name uniqueness
    existing_names = {f.get("name", "").lower() for f in store[_FORMULAS_COLLECTION].values()}
    if data.name.lower() in existing_names:
        raise ValueError("Formula name must be unique")
    
    # Extract variables from formula (simple regex for common patterns)
    variables = data.variables or _extract_variables_from_formula(data.formula)
    
    record = {
        "id": record_id,
        "name": data.name,
        "formula": data.formula,
        "description": data.description,
        "variables": variables,
        "usage_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_FORMULAS_COLLECTION][record_id] = record
    return record

def get_formulas(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of formulas with search."""
    items = list(store[_FORMULAS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name") or "")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_formula(store: dict[str, Any], formula_id: str) -> Optional[dict]:
    """Get a single formula by ID."""
    return store[_FORMULAS_COLLECTION].get(formula_id)

def update_formula(store: dict[str, Any], formula_id: str, data: FormulaUpdate) -> Optional[dict]:
    """Update a formula record."""
    record = store[_FORMULAS_COLLECTION].get(formula_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_dict:
        existing_names = {
            f.get("name", "").lower() 
            for f_id, f in store[_FORMULAS_COLLECTION].items()
            if f_id != formula_id
        }
        if update_dict["name"].lower() in existing_names:
            raise ValueError("Formula name must be unique")
    
    # Update variables if formula is being updated
    if "formula" in update_dict and "variables" not in update_dict:
        update_dict["variables"] = _extract_variables_from_formula(update_dict["formula"])
    
    # Apply updates
    for field, value in update_dict.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_formula(store: dict[str, Any], formula_id: str) -> bool:
    """Delete a formula record."""
    if formula_id not in store[_FORMULAS_COLLECTION]:
        return False
    del store[_FORMULAS_COLLECTION][formula_id]
    return True

def _extract_variables_from_formula(formula: str) -> list[str]:
    """Extract variable names from a formula string."""
    # Simple regex to find variable-like patterns (letters followed by optional numbers)
    variables = re.findall(r'\b[a-zA-Z][a-zA-Z0-9_]*\b', formula)
    # Filter out common math functions and operators
    excluded = {
        'sin', 'cos', 'tan', 'log', 'ln', 'sqrt', 'exp', 'abs', 'min', 'max',
        'pi', 'e', 'and', 'or', 'not', 'if', 'then', 'else'
    }
    return sorted(list(set(v for v in variables if v.lower() not in excluded)))

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed calculations
    if not store[_CALCULATIONS_COLLECTION]:
        calculations_data = [
            {
                "expression": "15 + 25",
                "result": 40.0,
                "operation_type": "add",
                "operand_a": 15.0,
                "operand_b": 25.0,
                "notes": "Basic addition calculation"
            },
            {
                "expression": "100 - 35",
                "result": 65.0,
                "operation_type": "subtract",
                "operand_a": 100.0,
                "operand_b": 35.0,
                "notes": "Simple subtraction"
            },
            {
                "expression": "8 * 12",
                "result": 96.0,
                "operation_type": "multiply",
                "operand_a": 8.0,
                "operand_b": 12.0,
                "notes": "Multiplication example"
            },
            {
                "expression": "144 / 12",
                "result": 12.0,
                "operation_type": "divide",
                "operand_a": 144.0,
                "operand_b": 12.0,
                "notes": "Division calculation"
            },
            {
                "expression": "3.14159 * 2",
                "result": 6.28318,
                "operation_type": "multiply",
                "operand_a": 3.14159,
                "operand_b": 2.0,
                "notes": "Pi times 2 calculation"
            }
        ]
        
        for calc_data in calculations_data:
            create_calculation(store, CalculationCreate(**calc_data))
    
    # Seed formulas
    if not store[_FORMULAS_COLLECTION]:
        formulas_data = [
            {
                "name": "Quadratic Formula",
                "formula": "(-b ± sqrt(b² - 4ac)) / (2a)",
                "description": "Formula for solving quadratic equations of the form ax² + bx + c = 0",
                "variables": ["a", "b", "c"]
            },
            {
                "name": "Circle Area",
                "formula": "π * r²",
                "description": "Formula to calculate the area of a circle",
                "variables": ["r"]
            },
            {
                "name": "Pythagorean Theorem",
                "formula": "c = sqrt(a² + b²)",
                "description": "Calculate the hypotenuse of a right triangle",
                "variables": ["a", "b", "c"]
            },
            {
                "name": "Compound Interest",
                "formula": "A = P(1 + r/n)^(nt)",
                "description": "Calculate compound interest over time",
                "variables": ["P", "r", "n", "t", "A"]
            }
        ]
        
        for formula_data in formulas_data:
            create_formula(store, FormulaCreate(**formula_data))