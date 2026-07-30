"""Core business logic and in-memory CRUD operations."""
import uuid
import math
import re
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    CalculationCreate, BasicCalculationRequest, ScientificCalculationRequest,
    LoanCalculationRequest, CompoundInterestRequest, RoiCalculationRequest,
    MemoryUpdateRequest, SettingsUpdate
)
from src.database import get_store

_CALCULATIONS = "calculations"
_MEMORY = "memory"
_SETTINGS = "settings"
_MEMORY_ID = "default-memory"
_SETTINGS_ID = "default-settings"


# ==================== CALCULATION OPERATIONS ====================

def create_calculation(store: dict[str, Any], data: CalculationCreate) -> dict:
    """Create a new calculation record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[_CALCULATIONS][record_id] = record
    return record


def list_calculations(
    store: dict[str, Any],
    mode: Optional[str] = None,
    calculation_type: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List calculation history with filtering, sorting, and pagination."""
    items = list(store[_CALCULATIONS].values())

    # Filter by mode
    if mode:
        items = [i for i in items if i.get("mode") == mode]

    # Filter by calculation_type
    if calculation_type:
        items = [i for i in items if i.get("calculation_type") == calculation_type]

    # Search in expression
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("expression", "")).lower()]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_calculation(store: dict[str, Any], calculation_id: str) -> Optional[dict]:
    """Get a specific calculation by ID."""
    return store[_CALCULATIONS].get(calculation_id)


def delete_calculation(store: dict[str, Any], calculation_id: str) -> bool:
    """Delete a calculation by ID."""
    if calculation_id not in store[_CALCULATIONS]:
        return False
    del store[_CALCULATIONS][calculation_id]
    return True


def clear_all_calculations(store: dict[str, Any]) -> None:
    """Clear all calculation history."""
    store[_CALCULATIONS].clear()


# ==================== BASIC CALCULATION ENGINE ====================

def _tokenize(expression: str) -> list:
    """Tokenize a mathematical expression."""
    tokens = re.findall(r'(\d+\.?\d*|[+\-*/%()])', expression.replace(' ', ''))
    return tokens


def _parse_expression(expression: str) -> float:
    """Parse and evaluate a mathematical expression using PEMDAS."""
    expression = expression.replace(' ', '')
    
    # Handle empty expression
    if not expression:
        raise HTTPException(status_code=422, detail="Empty expression")
    
    def parse_number(tokens: list, pos: int) -> tuple:
        if pos >= len(tokens):
            raise HTTPException(status_code=422, detail="Unexpected end of expression")
        
        token = tokens[pos]
        if token == '(':
            result, new_pos = parse_expression(tokens, pos + 1)
            if new_pos >= len(tokens) or tokens[new_pos] != ')':
                raise HTTPException(status_code=422, detail="Mismatched parentheses")
            return result, new_pos + 1
        elif token == '-':
            result, new_pos = parse_number(tokens, pos + 1)
            return -result, new_pos
        elif token == '+':
            return parse_number(tokens, pos + 1)
        else:
            try:
                return float(token), pos + 1
            except ValueError:
                raise HTTPException(status_code=422, detail=f"Invalid token: {token}")
    
    def parse_factor(tokens: list, pos: int) -> tuple:
        return parse_number(tokens, pos)
    
    def parse_term(tokens: list, pos: int) -> tuple:
        left, pos = parse_factor(tokens, pos)
        
        while pos < len(tokens) and tokens[pos] in ('*', '/', '%'):
            op = tokens[pos]
            right, pos = parse_factor(tokens, pos + 1)
            
            if op == '*':
                left = left * right
            elif op == '/':
                if right == 0:
                    raise HTTPException(status_code=422, detail="Cannot divide by zero")
                left = left / right
            elif op == '%':
                if right == 0:
                    raise HTTPException(status_code=422, detail="Cannot divide by zero")
                left = left % right
        
        return left, pos
    
    def parse_expression(tokens: list, pos: int) -> tuple:
        left, pos = parse_term(tokens, pos)
        
        while pos < len(tokens) and tokens[pos] in ('+', '-'):
            op = tokens[pos]
            right, pos = parse_term(tokens, pos + 1)
            
            if op == '+':
                left = left + right
            elif op == '-':
                left = left - right
        
        return left, pos
    
    tokens = _tokenize(expression)
    if not tokens:
        raise HTTPException(status_code=422, detail="Invalid expression")
    
    result, pos = parse_expression(tokens, 0)
    
    if pos < len(tokens):
        raise HTTPException(status_code=422, detail="Unexpected token in expression")
    
    return result


def perform_basic_calculation(store: dict[str, Any], data: BasicCalculationRequest) -> dict:
    """Perform a basic arithmetic calculation."""
    expression = data.expression
    
    # If operands and operator provided, use them
    if data.operand_a is not None and data.operand_b is not None and data.operator:
        a = data.operand_a
        b = data.operand_b
        op = data.operator
        
        if op == '+':
            result = a + b
        elif op == '-':
            result = a - b
        elif op == '*':
            result = a * b
        elif op == '/':
            if b == 0:
                raise HTTPException(status_code=422, detail="Cannot divide by zero")
            result = a / b
        elif op == '%':
            if b == 0:
                raise HTTPException(status_code=422, detail="Cannot divide by zero")
            result = a % b
        else:
            raise HTTPException(status_code=422, detail=f"Unknown operator: {op}")
        
        expression = f"{a} {op} {b}"
    else:
        # Parse the expression
        result = _parse_expression(expression)
    
    # Round to 10 decimal places
    result = round(result, 10)
    
    # Create calculation record
    calc_data = CalculationCreate(
        mode="basic",
        calculation_type="arithmetic",
        expression=expression,
        result=result,
        result_details=None,
    )
    return create_calculation(store, calc_data)


# ==================== SCIENTIFIC CALCULATION ENGINE ====================

def perform_scientific_calculation(store: dict[str, Any], data: ScientificCalculationRequest) -> dict:
    """Perform a scientific calculation."""
    func = data.function_name
    operand = data.operand
    second_operand = data.second_operand
    angle_mode = data.angle_mode
    
    # Convert to radians for trig functions if in degrees mode
    def to_radians(value: float) -> float:
        return math.radians(value) if angle_mode == "deg" else value
    
    def from_radians(value: float) -> float:
        return math.degrees(value) if angle_mode == "deg" else value
    
    if func == "sin":
        result = math.sin(to_radians(operand))
        expression = f"sin({operand})"
    elif func == "cos":
        result = math.cos(to_radians(operand))
        expression = f"cos({operand})"
    elif func == "tan":
        result = math.tan(to_radians(operand))
        expression = f"tan({operand})"
    elif func == "asin":
        if operand < -1 or operand > 1:
            raise HTTPException(status_code=422, detail="asin input must be between -1 and 1")
        result = from_radians(math.asin(operand))
        expression = f"asin({operand})"
    elif func == "acos":
        if operand < -1 or operand > 1:
            raise HTTPException(status_code=422, detail="acos input must be between -1 and 1")
        result = from_radians(math.acos(operand))
        expression = f"acos({operand})"
    elif func == "atan":
        result = from_radians(math.atan(operand))
        expression = f"atan({operand})"
    elif func == "log":
        if operand <= 0:
            raise HTTPException(status_code=422, detail="Logarithm undefined for non-positive values")
        result = math.log10(operand)
        expression = f"log({operand})"
    elif func == "ln":
        if operand <= 0:
            raise HTTPException(status_code=422, detail="Logarithm undefined for non-positive values")
        result = math.log(operand)
        expression = f"ln({operand})"
    elif func == "exp":
        result = math.exp(operand)
        expression = f"exp({operand})"
    elif func == "pow":
        if second_operand is None:
            raise HTTPException(status_code=422, detail="Second operand required for pow function")
        result = math.pow(operand, second_operand)
        expression = f"{operand}^{second_operand}"
    elif func == "sqrt":
        if operand < 0:
            raise HTTPException(status_code=422, detail="Cannot take square root of negative number")
        result = math.sqrt(operand)
        expression = f"sqrt({operand})"
    elif func == "cbrt":
        # Cube root can handle negative numbers
        result = operand ** (1/3) if operand >= 0 else -(-operand) ** (1/3)
        expression = f"cbrt({operand})"
    elif func == "factorial":
        if operand < 0 or operand != int(operand):
            raise HTTPException(status_code=422, detail="Factorial requires a non-negative integer")
        if operand > 170:
            raise HTTPException(status_code=422, detail="Factorial input must be 170 or less")
        result = float(math.factorial(int(operand)))
        expression = f"{int(operand)}!"
    elif func == "reciprocal":
        if operand == 0:
            raise HTTPException(status_code=422, detail="Cannot divide by zero")
        result = 1 / operand
        expression = f"1/{operand}"
    else:
        raise HTTPException(status_code=422, detail=f"Unknown function: {func}")
    
    # Round to 10 decimal places
    result = round(result, 10)
    
    calc_data = CalculationCreate(
        mode="scientific",
        calculation_type=func,
        expression=expression,
        result=result,
        result_details={"angle_mode": angle_mode} if func in ["sin", "cos", "tan", "asin", "acos", "atan"] else None,
    )
    return create_calculation(store, calc_data)


# ==================== FINANCIAL CALCULATION ENGINE ====================

def calculate_loan_payment(store: dict[str, Any], data: LoanCalculationRequest) -> dict:
    """Calculate loan/mortgage payment using PMT formula."""
    principal = data.principal
    annual_rate = data.annual_rate / 100  # Convert percentage to decimal
    term_years = data.term_years
    
    # Monthly rate and number of payments
    monthly_rate = annual_rate / 12
    num_payments = term_years * 12
    
    if monthly_rate == 0:
        # No interest case
        monthly_payment = principal / num_payments
    else:
        # PMT formula: P * [r(1+r)^n] / [(1+r)^n - 1]
        monthly_payment = principal * (monthly_rate * (1 + monthly_rate) ** num_payments) / ((1 + monthly_rate) ** num_payments - 1)
    
    total_payment = monthly_payment * num_payments
    total_interest = total_payment - principal
    
    monthly_payment = round(monthly_payment, 2)
    total_interest = round(total_interest, 2)
    
    expression = f"Loan: ${principal:,.2f} at {data.annual_rate}% for {term_years} years"
    
    calc_data = CalculationCreate(
        mode="financial",
        calculation_type="loan",
        expression=expression,
        result=monthly_payment,
        result_details={
            "monthly_payment": monthly_payment,
            "total_interest": total_interest,
            "total_payment": round(total_payment, 2),
            "principal": principal,
            "annual_rate": data.annual_rate,
            "term_years": term_years,
            "num_payments": num_payments,
        },
    )
    return create_calculation(store, calc_data)


def calculate_compound_interest(store: dict[str, Any], data: CompoundInterestRequest) -> dict:
    """Calculate compound interest with optional periodic contributions."""
    principal = data.principal
    annual_rate = data.annual_rate / 100  # Convert percentage to decimal
    time_years = data.time_years
    contribution = data.periodic_contribution
    
    # Map frequency to periods per year
    freq_map = {
        "annual": 1,
        "semi-annual": 2,
        "quarterly": 4,
        "monthly": 12,
        "daily": 365,
    }
    n = freq_map[data.compounding_frequency]
    
    # Compound interest formula: A = P(1 + r/n)^(nt)
    # With contributions: A = P(1 + r/n)^(nt) + PMT * [((1 + r/n)^(nt) - 1) / (r/n)]
    
    rate_per_period = annual_rate / n
    total_periods = n * time_years
    
    if rate_per_period == 0:
        future_value = principal + contribution * total_periods
    else:
        compound_factor = (1 + rate_per_period) ** total_periods
        future_value = principal * compound_factor
        
        if contribution > 0:
            # Future value of annuity
            future_value += contribution * ((compound_factor - 1) / rate_per_period)
    
    total_contributions = principal + contribution * total_periods
    interest_earned = future_value - total_contributions
    
    future_value = round(future_value, 2)
    interest_earned = round(interest_earned, 2)
    
    expression = f"Compound Interest: ${principal:,.2f} at {data.annual_rate}% for {time_years} years ({data.compounding_frequency})"
    
    calc_data = CalculationCreate(
        mode="financial",
        calculation_type="compound_interest",
        expression=expression,
        result=future_value,
        result_details={
            "future_value": future_value,
            "interest_earned": interest_earned,
            "principal": principal,
            "annual_rate": data.annual_rate,
            "time_years": time_years,
            "compounding_frequency": data.compounding_frequency,
            "periodic_contribution": contribution,
            "total_contributions": round(total_contributions, 2),
        },
    )
    return create_calculation(store, calc_data)


def calculate_roi(store: dict[str, Any], data: RoiCalculationRequest) -> dict:
    """Calculate return on investment."""
    initial = data.initial_investment
    final = data.final_value
    
    gain_loss = final - initial
    roi_percentage = (gain_loss / initial) * 100
    is_positive = gain_loss >= 0
    
    roi_percentage = round(roi_percentage, 2)
    gain_loss = round(gain_loss, 2)
    
    expression = f"ROI: ${initial:,.2f} → ${final:,.2f}"
    
    calc_data = CalculationCreate(
        mode="financial",
        calculation_type="roi",
        expression=expression,
        result=roi_percentage,
        result_details={
            "roi_percentage": roi_percentage,
            "gain_loss": gain_loss,
            "is_positive": is_positive,
            "initial_investment": initial,
            "final_value": final,
        },
    )
    return create_calculation(store, calc_data)


# ==================== MEMORY OPERATIONS ====================

def _ensure_memory(store: dict[str, Any]) -> dict:
    """Ensure default memory record exists."""
    if _MEMORY_ID not in store[_MEMORY]:
        now = datetime.utcnow()
        store[_MEMORY][_MEMORY_ID] = {
            "id": _MEMORY_ID,
            "value": 0.0,
            "has_value": False,
            "updated_at": now,
        }
    return store[_MEMORY][_MEMORY_ID]


def get_memory(store: dict[str, Any]) -> dict:
    """Get current memory value."""
    return _ensure_memory(store)


def update_memory(store: dict[str, Any], data: MemoryUpdateRequest) -> dict:
    """Update memory value."""
    memory = _ensure_memory(store)
    operation = data.operation
    value = data.value
    
    if operation == "clear":
        memory["value"] = 0.0
        memory["has_value"] = False
    elif operation == "set":
        if value is None:
            raise HTTPException(status_code=422, detail="Value required for set operation")
        memory["value"] = value
        memory["has_value"] = True
    elif operation == "add":
        if value is None:
            raise HTTPException(status_code=422, detail="Value required for add operation")
        memory["value"] = memory["value"] + value
        memory["has_value"] = True
    elif operation == "subtract":
        if value is None:
            raise HTTPException(status_code=422, detail="Value required for subtract operation")
        memory["value"] = memory["value"] - value
        memory["has_value"] = True
    else:
        raise HTTPException(status_code=422, detail=f"Unknown operation: {operation}")
    
    memory["updated_at"] = datetime.utcnow()
    return memory


def clear_memory(store: dict[str, Any]) -> None:
    """Clear memory (MC)."""
    memory = _ensure_memory(store)
    memory["value"] = 0.0
    memory["has_value"] = False
    memory["updated_at"] = datetime.utcnow()


# ==================== SETTINGS OPERATIONS ====================

def _ensure_settings(store: dict[str, Any]) -> dict:
    """Ensure default settings record exists."""
    if _SETTINGS_ID not in store[_SETTINGS]:
        now = datetime.utcnow()
        store[_SETTINGS][_SETTINGS_ID] = {
            "id": _SETTINGS_ID,
            "default_mode": "basic",
            "angle_mode": "deg",
            "decimal_places": 10,
            "theme": "light",
            "thousand_separator": True,
            "updated_at": now,
        }
    return store[_SETTINGS][_SETTINGS_ID]


def get_settings(store: dict[str, Any]) -> dict:
    """Get user calculator settings."""
    return _ensure_settings(store)


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    """Update calculator settings (partial update)."""
    settings = _ensure_settings(store)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            settings[field] = value
    
    settings["updated_at"] = datetime.utcnow()
    return settings


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Ensure memory and settings exist
    _ensure_memory(store)
    _ensure_settings(store)
    
    # Seed some calculation history if empty
    if store[_CALCULATIONS]:
        return  # Already seeded
    
    # Sample basic calculations
    calc1 = CalculationCreate(
        mode="basic",
        calculation_type="arithmetic",
        expression="25 + 17",
        result=42.0,
        result_details=None,
    )
    create_calculation(store, calc1)
    
    calc2 = CalculationCreate(
        mode="basic",
        calculation_type="arithmetic",
        expression="100 / 4",
        result=25.0,
        result_details=None,
    )
    create_calculation(store, calc2)
    
    # Sample scientific calculation
    calc3 = CalculationCreate(
        mode="scientific",
        calculation_type="sqrt",
        expression="sqrt(144)",
        result=12.0,
        result_details=None,
    )
    create_calculation(store, calc3)
    
    calc4 = CalculationCreate(
        mode="scientific",
        calculation_type="sin",
        expression="sin(30)",
        result=0.5,
        result_details={"angle_mode": "deg"},
    )
    create_calculation(store, calc4)
    
    # Sample financial calculation
    calc5 = CalculationCreate(
        mode="financial",
        calculation_type="loan",
        expression="Loan: $250,000.00 at 6.5% for 30 years",
        result=1580.17,
        result_details={
            "monthly_payment": 1580.17,
            "total_interest": 318861.20,
            "total_payment": 568861.20,
            "principal": 250000,
            "annual_rate": 6.5,
            "term_years": 30,
            "num_payments": 360,
        },
    )
    create_calculation(store, calc5)