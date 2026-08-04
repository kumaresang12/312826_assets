import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    CreateCalculationRequest,
    CreateSessionRequest,
    UpdateSessionRequest
)

_CALCULATIONS_COLLECTION = "calculations"
_SESSIONS_COLLECTION = "sessions"

def create_calculation(store: dict[str, Any], data: CreateCalculationRequest) -> dict:
    # Verify session exists
    session = store[_SESSIONS_COLLECTION].get(data.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Validate division by zero
    if data.operation_type == "division" and data.operand2 == 0:
        raise HTTPException(status_code=422, detail="Division by zero is not allowed")
    
    # Verify calculation result
    expected_result = _calculate_result(data.operand1, data.operand2, data.operation_type)
    if abs(expected_result - data.result) > 1e-10:  # Allow for floating point precision
        raise HTTPException(status_code=422, detail="Calculation result is incorrect")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[_CALCULATIONS_COLLECTION][record_id] = record
    return record

def get_calculations(store: dict[str, Any], session_id: Optional[str] = None, 
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CALCULATIONS_COLLECTION].values())
    
    # Filter by session_id if provided
    if session_id:
        items = [item for item in items if item.get("session_id") == session_id]
    
    # Sort by created_at DESC
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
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

def create_session(store: dict[str, Any], data: CreateSessionRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "calculation_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_SESSIONS_COLLECTION][record_id] = record
    return record

def get_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    session = store[_SESSIONS_COLLECTION].get(session_id)
    if not session:
        return None
    
    # Calculate calculation_count
    calculation_count = sum(
        1 for calc in store[_CALCULATIONS_COLLECTION].values()
        if calc.get("session_id") == session_id
    )
    
    # Return session with computed calculation_count
    session_copy = session.copy()
    session_copy["calculation_count"] = calculation_count
    return session_copy

def update_session(store: dict[str, Any], session_id: str, data: UpdateSessionRequest) -> Optional[dict]:
    session = store[_SESSIONS_COLLECTION].get(session_id)
    if not session:
        return None
    
    # Update fields that are provided
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        session[field] = value
    
    session["updated_at"] = datetime.utcnow()
    
    # Return session with computed calculation_count
    return get_session(store, session_id)

def delete_session(store: dict[str, Any], session_id: str) -> bool:
    if session_id not in store[_SESSIONS_COLLECTION]:
        return False
    
    # Delete all calculations for this session (cascade)
    calculations_to_delete = [
        calc_id for calc_id, calc in store[_CALCULATIONS_COLLECTION].items()
        if calc.get("session_id") == session_id
    ]
    
    for calc_id in calculations_to_delete:
        del store[_CALCULATIONS_COLLECTION][calc_id]
    
    # Delete the session
    del store[_SESSIONS_COLLECTION][session_id]
    return True

def _calculate_result(operand1: float, operand2: float, operation_type: str) -> float:
    """Calculate the expected result for verification."""
    if operation_type == "addition":
        return operand1 + operand2
    elif operation_type == "subtraction":
        return operand1 - operand2
    elif operation_type == "multiplication":
        return operand1 * operand2
    elif operation_type == "division":
        if operand2 == 0:
            raise ValueError("Division by zero")
        return operand1 / operand2
    else:
        raise ValueError(f"Unknown operation type: {operation_type}")

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Only seed if collections are empty
    if store[_SESSIONS_COLLECTION] or store[_CALCULATIONS_COLLECTION]:
        return
    
    # Create sample sessions
    session1_data = CreateSessionRequest(
        name="Basic Math Session",
        description="Simple arithmetic calculations"
    )
    session1 = create_session(store, session1_data)
    
    session2_data = CreateSessionRequest(
        name="Advanced Calculations",
        description="More complex mathematical operations"
    )
    session2 = create_session(store, session2_data)
    
    session3_data = CreateSessionRequest(
        name="Quick Calculations"
    )
    session3 = create_session(store, session3_data)
    
    # Create sample calculations
    calculations = [
        CreateCalculationRequest(
            session_id=session1["id"],
            expression="5 + 3 = 8",
            result=8.0,
            operation_type="addition",
            operand1=5.0,
            operand2=3.0
        ),
        CreateCalculationRequest(
            session_id=session1["id"],
            expression="10 - 4 = 6",
            result=6.0,
            operation_type="subtraction",
            operand1=10.0,
            operand2=4.0
        ),
        CreateCalculationRequest(
            session_id=session2["id"],
            expression="7 * 6 = 42",
            result=42.0,
            operation_type="multiplication",
            operand1=7.0,
            operand2=6.0
        ),
        CreateCalculationRequest(
            session_id=session2["id"],
            expression="15 / 3 = 5",
            result=5.0,
            operation_type="division",
            operand1=15.0,
            operand2=3.0
        ),
        CreateCalculationRequest(
            session_id=session3["id"],
            expression="2.5 + 1.7 = 4.2",
            result=4.2,
            operation_type="addition",
            operand1=2.5,
            operand2=1.7
        )
    ]
    
    for calc_data in calculations:
        create_calculation(store, calc_data)