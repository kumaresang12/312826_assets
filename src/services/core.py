import uuid
import bcrypt
import jwt
from datetime import datetime, timedelta, date
from typing import Any, Optional, Dict, List
from decimal import Decimal
from fastapi import HTTPException
from src.schemas import (
    UserCreate, UserUpdate, CalculateRequest, MemoryValueRequest,
    AuthResponse, CalculationResponse, CalculatorState, MemoryResponse,
    CalculationHistoryResponse, Calculation, UserResponse
)
from src.database import get_store

# Collection names
_USERS = "users"
_CALCULATIONS = "calculations"
_MEMORIES = "memories"
_AUDIT_LOGS = "audit_logs"
_REFRESH_TOKENS = "refresh_tokens"

# JWT settings
JWT_SECRET = "your-secret-key-change-in-production"
ACCESS_TOKEN_EXPIRE_MINUTES = 15
REFRESH_TOKEN_EXPIRE_DAYS = 7

def _hash_password(password: str) -> str:
    """Hash password using bcrypt."""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(12)).decode('utf-8')

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def _generate_tokens(user_id: str) -> Dict[str, str]:
    """Generate access and refresh tokens."""
    access_payload = {
        "user_id": user_id,
        "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    }
    refresh_payload = {
        "user_id": user_id,
        "exp": datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    }
    
    access_token = jwt.encode(access_payload, JWT_SECRET, algorithm="HS256")
    refresh_token = jwt.encode(refresh_payload, JWT_SECRET, algorithm="HS256")
    
    return {"access_token": access_token, "refresh_token": refresh_token}

def register_user(store: dict[str, Any], data: UserCreate) -> AuthResponse:
    """Register a new user."""
    # Check if username or email already exists
    for user in store[_USERS].values():
        if user["username"] == data.username:
            raise HTTPException(status_code=422, detail="Username already exists")
        if user["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user_record = {
        "id": user_id,
        "username": data.username,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_USERS][user_id] = user_record
    
    # Generate tokens
    tokens = _generate_tokens(user_id)
    
    # Store refresh token
    refresh_token_id = str(uuid.uuid4())
    store[_REFRESH_TOKENS][refresh_token_id] = {
        "id": refresh_token_id,
        "user_id": user_id,
        "token_hash": tokens["refresh_token"],
        "expires_at": now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        "created_at": now,
    }
    
    # Create audit log
    _create_audit_log(store, user_id, "register", "user", user_id)
    
    user_response = UserResponse(**{k: v for k, v in user_record.items() if k != "password_hash"})
    
    return AuthResponse(
        access_token=tokens["access_token"],
        refresh_token=tokens["refresh_token"],
        token_type="Bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user_response
    )

def authenticate_user(store: dict[str, Any], username: str, password: str) -> AuthResponse:
    """Authenticate user and return tokens."""
    # Find user by username
    user_record = None
    for user in store[_USERS].values():
        if user["username"] == username:
            user_record = user
            break
    
    if not user_record or not _verify_password(password, user_record["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate tokens
    tokens = _generate_tokens(user_record["id"])
    
    # Store refresh token
    refresh_token_id = str(uuid.uuid4())
    store[_REFRESH_TOKENS][refresh_token_id] = {
        "id": refresh_token_id,
        "user_id": user_record["id"],
        "token_hash": tokens["refresh_token"],
        "expires_at": datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        "created_at": datetime.utcnow(),
    }
    
    # Create audit log
    _create_audit_log(store, user_record["id"], "login", "user", user_record["id"])
    
    user_response = UserResponse(**{k: v for k, v in user_record.items() if k != "password_hash"})
    
    return AuthResponse(
        access_token=tokens["access_token"],
        refresh_token=tokens["refresh_token"],
        token_type="Bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user_response
    )

def refresh_access_token(store: dict[str, Any], refresh_token: str) -> AuthResponse:
    """Refresh access token using refresh token."""
    try:
        payload = jwt.decode(refresh_token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload["user_id"]
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    
    # Check if refresh token exists in store
    token_found = False
    for token_record in store[_REFRESH_TOKENS].values():
        if token_record["token_hash"] == refresh_token and token_record["user_id"] == user_id:
            if token_record["expires_at"] < datetime.utcnow():
                raise HTTPException(status_code=401, detail="Refresh token expired")
            token_found = True
            break
    
    if not token_found:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    
    # Get user
    user_record = store[_USERS].get(user_id)
    if not user_record:
        raise HTTPException(status_code=401, detail="User not found")
    
    # Generate new access token
    tokens = _generate_tokens(user_id)
    
    user_response = UserResponse(**{k: v for k, v in user_record.items() if k != "password_hash"})
    
    return AuthResponse(
        access_token=tokens["access_token"],
        refresh_token=refresh_token,  # Keep the same refresh token
        token_type="Bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user_response
    )

def calculate(store: dict[str, Any], operand1: Decimal, operator: str, operand2: Decimal, user_id: str) -> CalculationResponse:
    """Perform calculation and save to history."""
    # Perform calculation
    if operator == "+":
        result = operand1 + operand2
    elif operator == "-":
        result = operand1 - operand2
    elif operator == "*":
        result = operand1 * operand2
    elif operator == "/":
        if operand2 == 0:
            raise HTTPException(status_code=422, detail="Division by zero")
        result = operand1 / operand2
    else:
        raise HTTPException(status_code=422, detail="Invalid operator")
    
    # Round to 10 decimal places
    result = result.quantize(Decimal('0.0000000001'))
    
    # Save to calculation history
    calc_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    calculation_record = {
        "id": calc_id,
        "user_id": user_id,
        "operand1": operand1,
        "operator": operator,
        "operand2": operand2,
        "result": result,
        "created_at": now,
    }
    
    store[_CALCULATIONS][calc_id] = calculation_record
    
    # Create audit log
    _create_audit_log(store, user_id, "calculate", "calculation", calc_id)
    
    calculation = Calculation(**calculation_record)
    
    return CalculationResponse(result=result, calculation=calculation)

def get_calculator_state(store: dict[str, Any], user_id: str) -> CalculatorState:
    """Get current calculator state."""
    memory = _get_user_memory(store, user_id)
    memory_value = memory["value"] if memory else Decimal('0')
    has_memory = memory_value != 0
    
    return CalculatorState(
        display="0",
        memory_value=memory_value,
        has_memory=has_memory
    )

def clear_calculator(store: dict[str, Any], user_id: str) -> None:
    """Clear calculator state."""
    # Create audit log
    _create_audit_log(store, user_id, "clear_calculator", "calculator", None)

def get_memory_value(store: dict[str, Any], user_id: str) -> MemoryResponse:
    """Get memory value."""
    memory = _get_user_memory(store, user_id)
    value = memory["value"] if memory else Decimal('0')
    has_memory = value != 0
    
    return MemoryResponse(value=value, has_memory=has_memory)

def memory_add(store: dict[str, Any], value: Decimal, user_id: str) -> MemoryResponse:
    """Add to memory (M+)."""
    memory = _get_user_memory(store, user_id)
    
    if memory:
        new_value = memory["value"] + value
        memory["value"] = new_value
        memory["updated_at"] = datetime.utcnow()
    else:
        memory_id = str(uuid.uuid4())
        now = datetime.utcnow()
        memory = {
            "id": memory_id,
            "user_id": user_id,
            "value": value,
            "created_at": now,
            "updated_at": now,
        }
        store[_MEMORIES][memory_id] = memory
        new_value = value
    
    # Create audit log
    _create_audit_log(store, user_id, "memory_add", "memory", memory["id"])
    
    has_memory = new_value != 0
    return MemoryResponse(value=new_value, has_memory=has_memory)

def memory_subtract(store: dict[str, Any], value: Decimal, user_id: str) -> MemoryResponse:
    """Subtract from memory (M-)."""
    memory = _get_user_memory(store, user_id)
    
    if memory:
        new_value = memory["value"] - value
        memory["value"] = new_value
        memory["updated_at"] = datetime.utcnow()
    else:
        memory_id = str(uuid.uuid4())
        now = datetime.utcnow()
        memory = {
            "id": memory_id,
            "user_id": user_id,
            "value": -value,
            "created_at": now,
            "updated_at": now,
        }
        store[_MEMORIES][memory_id] = memory
        new_value = -value
    
    # Create audit log
    _create_audit_log(store, user_id, "memory_subtract", "memory", memory["id"])
    
    has_memory = new_value != 0
    return MemoryResponse(value=new_value, has_memory=has_memory)

def memory_clear(store: dict[str, Any], user_id: str) -> MemoryResponse:
    """Clear memory (MC)."""
    memory = _get_user_memory(store, user_id)
    
    if memory:
        memory["value"] = Decimal('0')
        memory["updated_at"] = datetime.utcnow()
        # Create audit log
        _create_audit_log(store, user_id, "memory_clear", "memory", memory["id"])
    
    return MemoryResponse(value=Decimal('0'), has_memory=False)

def get_calculation_history(
    store: dict[str, Any], 
    user_id: str, 
    page: int = 1, 
    page_size: int = 20,
    operator: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> CalculationHistoryResponse:
    """Get calculation history with filtering and pagination."""
    # Get user's calculations
    calculations = [
        calc for calc in store[_CALCULATIONS].values()
        if calc["user_id"] == user_id
    ]
    
    # Apply filters
    if operator:
        calculations = [calc for calc in calculations if calc["operator"] == operator]
    
    if date_from:
        calculations = [
            calc for calc in calculations
            if calc["created_at"].date() >= date_from
        ]
    
    if date_to:
        calculations = [
            calc for calc in calculations
            if calc["created_at"].date() <= date_to
        ]
    
    # Sort by created_at descending
    calculations.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Paginate
    total = len(calculations)
    start = (page - 1) * page_size
    paginated = calculations[start:start + page_size]
    
    calculation_objects = [Calculation(**calc) for calc in paginated]
    
    return CalculationHistoryResponse(
        calculations=calculation_objects,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size
    )

def get_calculation(store: dict[str, Any], calculation_id: str, user_id: str) -> Optional[Calculation]:
    """Get specific calculation."""
    calculation = store[_CALCULATIONS].get(calculation_id)
    if not calculation or calculation["user_id"] != user_id:
        return None
    
    return Calculation(**calculation)

def delete_calculation(store: dict[str, Any], calculation_id: str, user_id: str) -> bool:
    """Delete calculation from history."""
    calculation = store[_CALCULATIONS].get(calculation_id)
    if not calculation or calculation["user_id"] != user_id:
        return False
    
    del store[_CALCULATIONS][calculation_id]
    
    # Create audit log
    _create_audit_log(store, user_id, "delete_calculation", "calculation", calculation_id)
    
    return True

def reuse_calculation(store: dict[str, Any], calculation_id: str, user_id: str) -> Optional[CalculationResponse]:
    """Reuse calculation parameters."""
    calculation = store[_CALCULATIONS].get(calculation_id)
    if not calculation or calculation["user_id"] != user_id:
        return None
    
    # Re-execute the calculation
    return calculate(
        store,
        calculation["operand1"],
        calculation["operator"],
        calculation["operand2"],
        user_id
    )

def export_calculation_history(
    store: dict[str, Any],
    user_id: str,
    operator: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> str:
    """Export calculation history as CSV."""
    # Get filtered calculations
    calculations = [
        calc for calc in store[_CALCULATIONS].values()
        if calc["user_id"] == user_id
    ]
    
    # Apply filters
    if operator:
        calculations = [calc for calc in calculations if calc["operator"] == operator]
    
    if date_from:
        calculations = [
            calc for calc in calculations
            if calc["created_at"].date() >= date_from
        ]
    
    if date_to:
        calculations = [
            calc for calc in calculations
            if calc["created_at"].date() <= date_to
        ]
    
    # Sort by created_at
    calculations.sort(key=lambda x: x["created_at"])
    
    # Generate CSV
    csv_lines = ["Date,Operation,Operand1,Operator,Operand2,Result"]
    
    for calc in calculations:
        date_str = calc["created_at"].strftime("%Y-%m-%d %H:%M:%S")
        operation = f"{calc['operand1']} {calc['operator']} {calc['operand2']}"
        csv_lines.append(
            f"{date_str},{operation},{calc['operand1']},{calc['operator']},{calc['operand2']},{calc['result']}"
        )
    
    return "\n".join(csv_lines)

def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[UserResponse]:
    """Get user profile."""
    user = store[_USERS].get(user_id)
    if not user:
        return None
    
    return UserResponse(**{k: v for k, v in user.items() if k != "password_hash"})

def update_user_profile(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[UserResponse]:
    """Update user profile."""
    user = store[_USERS].get(user_id)
    if not user:
        return None
    
    # Check for uniqueness if updating username or email
    for uid, other_user in store[_USERS].items():
        if uid != user_id:
            if data.username and other_user["username"] == data.username:
                raise HTTPException(status_code=422, detail="Username already exists")
            if data.email and other_user["email"] == data.email:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    
    # Create audit log
    _create_audit_log(store, user_id, "update_profile", "user", user_id)
    
    return UserResponse(**{k: v for k, v in user.items() if k != "password_hash"})

def change_password(store: dict[str, Any], user_id: str, current_password: str, new_password: str) -> bool:
    """Change user password."""
    user = store[_USERS].get(user_id)
    if not user:
        return False
    
    if not _verify_password(current_password, user["password_hash"]):
        return False
    
    user["password_hash"] = _hash_password(new_password)
    user["updated_at"] = datetime.utcnow()
    
    # Create audit log
    _create_audit_log(store, user_id, "change_password", "user", user_id)
    
    return True

def delete_user_account(store: dict[str, Any], user_id: str) -> bool:
    """Delete user account and all associated data."""
    user = store[_USERS].get(user_id)
    if not user:
        return False
    
    # Delete user's calculations
    calc_ids_to_delete = [
        calc_id for calc_id, calc in store[_CALCULATIONS].items()
        if calc["user_id"] == user_id
    ]
    for calc_id in calc_ids_to_delete:
        del store[_CALCULATIONS][calc_id]
    
    # Delete user's memory
    memory_ids_to_delete = [
        mem_id for mem_id, mem in store[_MEMORIES].items()
        if mem["user_id"] == user_id
    ]
    for mem_id in memory_ids_to_delete:
        del store[_MEMORIES][mem_id]
    
    # Delete user's audit logs
    audit_ids_to_delete = [
        audit_id for audit_id, audit in store[_AUDIT_LOGS].items()
        if audit["user_id"] == user_id
    ]
    for audit_id in audit_ids_to_delete:
        del store[_AUDIT_LOGS][audit_id]
    
    # Delete user's refresh tokens
    token_ids_to_delete = [
        token_id for token_id, token in store[_REFRESH_TOKENS].items()
        if token["user_id"] == user_id
    ]
    for token_id in token_ids_to_delete:
        del store[_REFRESH_TOKENS][token_id]
    
    # Delete user
    del store[_USERS][user_id]
    
    return True

def _get_user_memory(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user's memory record."""
    for memory in store[_MEMORIES].values():
        if memory["user_id"] == user_id:
            return memory
    return None

def _create_audit_log(store: dict[str, Any], user_id: str, action: str, entity_type: str, entity_id: Optional[str]) -> None:
    """Create audit log entry."""
    audit_id = str(uuid.uuid4())
    audit_record = {
        "id": audit_id,
        "user_id": user_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": datetime.utcnow(),
    }
    store[_AUDIT_LOGS][audit_id] = audit_record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_USERS]:
        return  # Already seeded
    
    # Create demo user
    demo_user_id = "demo-user-id"
    now = datetime.utcnow()
    
    demo_user = {
        "id": demo_user_id,
        "username": "demo_user",
        "email": "demo@example.com",
        "password_hash": _hash_password("password123"),
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS][demo_user_id] = demo_user
    
    # Create some sample calculations
    calculations_data = [
        {"operand1": Decimal("10"), "operator": "+", "operand2": Decimal("5"), "result": Decimal("15")},
        {"operand1": Decimal("20"), "operator": "-", "operand2": Decimal("8"), "result": Decimal("12")},
        {"operand1": Decimal("6"), "operator": "*", "operand2": Decimal("7"), "result": Decimal("42")},
        {"operand1": Decimal("100"), "operator": "/", "operand2": Decimal("4"), "result": Decimal("25")},
    ]
    
    for i, calc_data in enumerate(calculations_data):
        calc_id = str(uuid.uuid4())
        calc_record = {
            "id": calc_id,
            "user_id": demo_user_id,
            **calc_data,
            "created_at": now - timedelta(days=i),
        }
        store[_CALCULATIONS][calc_id] = calc_record
    
    # Create memory record
    memory_id = str(uuid.uuid4())
    memory_record = {
        "id": memory_id,
        "user_id": demo_user_id,
        "value": Decimal("42.5"),
        "created_at": now,
        "updated_at": now,
    }
    store[_MEMORIES][memory_id] = memory_record