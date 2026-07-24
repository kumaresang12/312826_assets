import uuid
import hashlib
import jwt
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import (
    UserCreate, AddressRequest, GuardianRegistrationRequest, DependentRequest,
    EmailAvailabilityResponse, MessageResponse, UserResponse, AddressResponse,
    GuardianResponse, DependentResponse, GuardianDashboardResponse,
    GuardianDashboardSummary, UserListResponse
)
from src.database import get_store

# Collection keys
_USERS = "users"
_ADDRESSES = "addresses"
_GUARDIANS = "guardians" 
_DEPENDENTS = "dependents"
_TOKENS = "email_verification_tokens"
_AUDIT_LOGS = "audit_logs"

JWT_SECRET = "demo-secret-key-change-in-production"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (simplified for demo)."""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed

def _calculate_age(birth_date: date) -> int:
    """Calculate age from birth date."""
    today = date.today()
    return today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))

def _generate_verification_token(user_id: str = None, guardian_id: str = None) -> str:
    """Generate JWT verification token."""
    payload = {
        "exp": datetime.utcnow() + timedelta(hours=24),
        "type": "email_verification"
    }
    if user_id:
        payload["user_id"] = user_id
    if guardian_id:
        payload["guardian_id"] = guardian_id
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def _verify_token(token: str) -> dict:
    """Verify and decode JWT token."""
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=400, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=400, detail="Invalid token")

def _log_audit(store: dict[str, Any], entity_type: str, entity_id: str, action: str, old_values: dict = None, new_values: dict = None):
    """Log audit entry."""
    audit_id = str(uuid.uuid4())
    audit_record = {
        "id": audit_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "old_values": old_values,
        "new_values": new_values,
        "performed_by": "system",
        "created_at": datetime.utcnow()
    }
    store[_AUDIT_LOGS][audit_id] = audit_record

def register_user(store: dict[str, Any], data: UserCreate) -> UserResponse:
    """Register a new user."""
    # Check minimum age (18+)
    age = _calculate_age(data.date_of_birth)
    if age < 18:
        raise HTTPException(status_code=422, detail="User must be at least 18 years old")
    
    # Check email availability
    email_lower = data.email.lower()
    
    # Check in users
    for user in store[_USERS].values():
        if user["email"].lower() == email_lower:
            raise HTTPException(status_code=422, detail="Email already registered")
    
    # Check in guardians
    for guardian in store[_GUARDIANS].values():
        if guardian["email"].lower() == email_lower:
            raise HTTPException(status_code=422, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user_record = {
        "id": user_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "email_lower": email_lower,
        "date_of_birth": data.date_of_birth,
        "password_hash": _hash_password(data.password),
        "status": "pending",
        "created_at": now,
        "updated_at": now
    }
    
    store[_USERS][user_id] = user_record
    
    # Generate verification token
    token = _generate_verification_token(user_id=user_id)
    token_id = str(uuid.uuid4())
    token_record = {
        "id": token_id,
        "user_id": user_id,
        "guardian_id": None,
        "token": token,
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now
    }
    store[_TOKENS][token_id] = token_record
    
    # Log audit
    _log_audit(store, "user", user_id, "create", None, user_record)
    
    # Send verification email (simulated)
    print(f"Verification email sent to {data.email} with token: {token}")
    
    return UserResponse(**user_record)

def verify_email(store: dict[str, Any], token: str) -> MessageResponse:
    """Verify user email with JWT token."""
    # Decode token
    payload = _verify_token(token)
    
    # Find token record
    token_record = None
    for record in store[_TOKENS].values():
        if record["token"] == token and record["used_at"] is None:
            token_record = record
            break
    
    if not token_record:
        raise HTTPException(status_code=400, detail="Invalid or already used token")
    
    # Check expiry
    if datetime.utcnow() > token_record["expires_at"]:
        raise HTTPException(status_code=400, detail="Token has expired")
    
    # Mark token as used
    token_record["used_at"] = datetime.utcnow()
    
    # Update user or guardian status
    if token_record["user_id"]:
        user = store[_USERS].get(token_record["user_id"])
        if user:
            user["status"] = "verified"
            user["updated_at"] = datetime.utcnow()
            _log_audit(store, "user", user["id"], "verify")
    
    if token_record["guardian_id"]:
        guardian = store[_GUARDIANS].get(token_record["guardian_id"])
        if guardian:
            guardian["status"] = "verified"
            guardian["updated_at"] = datetime.utcnow()
            _log_audit(store, "guardian", guardian["id"], "verify")
    
    return MessageResponse(message="Email verified successfully")

def check_email_availability(store: dict[str, Any], email: str) -> EmailAvailabilityResponse:
    """Check if email is already registered."""
    email_lower = email.lower()
    
    # Check in users
    for user in store[_USERS].values():
        if user["email"].lower() == email_lower:
            return EmailAvailabilityResponse(available=False, message="Email already registered")
    
    # Check in guardians
    for guardian in store[_GUARDIANS].values():
        if guardian["email"].lower() == email_lower:
            return EmailAvailabilityResponse(available=False, message="Email already registered")
    
    return EmailAvailabilityResponse(available=True, message="Email is available")

def request_password_reset(store: dict[str, Any], email: str) -> MessageResponse:
    """Request password reset email."""
    email_lower = email.lower()
    
    # Find user by email
    user = None
    for u in store[_USERS].values():
        if u["email"].lower() == email_lower:
            user = u
            break
    
    if not user:
        # Also check guardians
        for g in store[_GUARDIANS].values():
            if g["email"].lower() == email_lower:
                user = g
                break
    
    if not user:
        raise HTTPException(status_code=404, detail="Email not found")
    
    # Generate reset token (simulated)
    reset_token = str(uuid.uuid4())
    print(f"Password reset email sent to {email} with token: {reset_token}")
    
    return MessageResponse(message="Password reset email sent")

def create_user_address(store: dict[str, Any], user_id: str, data: AddressRequest) -> AddressResponse:
    """Add address for user."""
    # Verify user exists
    if user_id not in store[_USERS]:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create address
    address_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    address_record = {
        "id": address_id,
        "user_id": user_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[_ADDRESSES][address_id] = address_record
    _log_audit(store, "address", address_id, "create", None, address_record)
    
    return AddressResponse(**address_record)

def get_user_addresses(store: dict[str, Any], user_id: str) -> List[AddressResponse]:
    """Get all addresses for user."""
    # Verify user exists
    if user_id not in store[_USERS]:
        raise HTTPException(status_code=404, detail="User not found")
    
    addresses = [
        AddressResponse(**addr) 
        for addr in store[_ADDRESSES].values() 
        if addr["user_id"] == user_id
    ]
    
    return addresses

def register_guardian(store: dict[str, Any], data: GuardianRegistrationRequest) -> GuardianResponse:
    """Register a guardian with initial dependent."""
    if not data.consent_confirmed:
        raise HTTPException(status_code=422, detail="Consent must be confirmed")
    
    # Check email availability
    email_lower = data.email.lower()
    
    # Check in users
    for user in store[_USERS].values():
        if user["email"].lower() == email_lower:
            raise HTTPException(status_code=422, detail="Email already registered")
    
    # Check in guardians
    for guardian in store[_GUARDIANS].values():
        if guardian["email"].lower() == email_lower:
            raise HTTPException(status_code=422, detail="Email already registered")
    
    # Validate dependent age (must be under 18)
    dependent_age = _calculate_age(data.dependent.date_of_birth)
    if dependent_age >= 18:
        raise HTTPException(status_code=422, detail="Dependent must be under 18 years old")
    
    # Create guardian
    guardian_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    guardian_record = {
        "id": guardian_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "email_lower": email_lower,
        "password_hash": _hash_password(data.password),
        "status": "pending",
        "created_at": now,
        "updated_at": now
    }
    
    store[_GUARDIANS][guardian_id] = guardian_record
    
    # Create initial dependent
    dependent_id = str(uuid.uuid4())
    dependent_record = {
        "id": dependent_id,
        "guardian_id": guardian_id,
        **data.dependent.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[_DEPENDENTS][dependent_id] = dependent_record
    
    # Generate verification token
    token = _generate_verification_token(guardian_id=guardian_id)
    token_id = str(uuid.uuid4())
    token_record = {
        "id": token_id,
        "user_id": None,
        "guardian_id": guardian_id,
        "token": token,
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now
    }
    store[_TOKENS][token_id] = token_record
    
    # Log audit
    _log_audit(store, "guardian", guardian_id, "create", None, guardian_record)
    _log_audit(store, "dependent", dependent_id, "create", None, dependent_record)
    
    # Send verification email (simulated)
    print(f"Guardian verification email sent to {data.email} with token: {token}")
    
    return GuardianResponse(**guardian_record)

def add_dependent(store: dict[str, Any], guardian_id: str, data: DependentRequest) -> DependentResponse:
    """Add additional dependent to guardian."""
    # Verify guardian exists
    if guardian_id not in store[_GUARDIANS]:
        raise HTTPException(status_code=404, detail="Guardian not found")
    
    # Validate dependent age (must be under 18)
    dependent_age = _calculate_age(data.date_of_birth)
    if dependent_age >= 18:
        raise HTTPException(status_code=422, detail="Dependent must be under 18 years old")
    
    # Check for duplicate dependent (same guardian, name, and DOB)
    for dependent in store[_DEPENDENTS].values():
        if (dependent["guardian_id"] == guardian_id and
            dependent["first_name"] == data.first_name and
            dependent["last_name"] == data.last_name and
            dependent["date_of_birth"] == data.date_of_birth):
            raise HTTPException(status_code=422, detail="Duplicate dependent not allowed")
    
    # Create dependent
    dependent_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    dependent_record = {
        "id": dependent_id,
        "guardian_id": guardian_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[_DEPENDENTS][dependent_id] = dependent_record
    _log_audit(store, "dependent", dependent_id, "create", None, dependent_record)
    
    # Calculate age for response
    dependent_record["age"] = _calculate_age(data.date_of_birth)
    
    return DependentResponse(**dependent_record)

def get_guardian_dashboard(store: dict[str, Any], guardian_id: str) -> GuardianDashboardResponse:
    """Get guardian dashboard with dependents."""
    # Verify guardian exists
    guardian = store[_GUARDIANS].get(guardian_id)
    if not guardian:
        raise HTTPException(status_code=404, detail="Guardian not found")
    
    # Get dependents
    dependents = []
    for dependent in store[_DEPENDENTS].values():
        if dependent["guardian_id"] == guardian_id:
            dependent_with_age = dependent.copy()
            dependent_with_age["age"] = _calculate_age(dependent["date_of_birth"])
            dependents.append(DependentResponse(**dependent_with_age))
    
    # Calculate summary
    total_dependents = len(dependents)
    verified_dependents = total_dependents  # All dependents are considered verified in this simplified model
    pending_verification = 0
    
    summary = GuardianDashboardSummary(
        total_dependents=total_dependents,
        verified_dependents=verified_dependents,
        pending_verification=pending_verification
    )
    
    return GuardianDashboardResponse(
        guardian=GuardianResponse(**guardian),
        dependents=dependents,
        summary=summary
    )

def get_users(store: dict[str, Any], status: str = None, search: str = None, 
              page: int = 1, page_size: int = 20) -> UserListResponse:
    """Get all users with filtering and pagination."""
    users = list(store[_USERS].values())
    
    # Filter by status
    if status:
        users = [u for u in users if u.get("status") == status]
    
    # Search filter
    if search:
        search_lower = search.lower()
        users = [
            u for u in users 
            if (search_lower in u.get("first_name", "").lower() or
                search_lower in u.get("last_name", "").lower() or
                search_lower in u.get("email", "").lower())
        ]
    
    # Sort by created_at desc
    users.sort(key=lambda u: u.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start:start + page_size]
    
    user_responses = [UserResponse(**u) for u in paginated]
    
    return UserListResponse(
        users=user_responses,
        total=total,
        page=page,
        page_size=page_size
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_USERS]:
        return  # Already seeded
    
    # Create sample users
    today = date.today()
    
    # Sample user 1
    user1_data = UserCreate(
        first_name="Alice",
        last_name="Johnson",
        email="alice.johnson@example.com",
        date_of_birth=today - timedelta(days=25*365),  # 25 years old
        password="SecurePass123"
    )
    register_user(store, user1_data)
    
    # Sample user 2
    user2_data = UserCreate(
        first_name="Bob",
        last_name="Smith",
        email="bob.smith@example.com", 
        date_of_birth=today - timedelta(days=30*365),  # 30 years old
        password="SecurePass456"
    )
    register_user(store, user2_data)
    
    # Sample user 3
    user3_data = UserCreate(
        first_name="Carol",
        last_name="Davis",
        email="carol.davis@example.com",
        date_of_birth=today - timedelta(days=28*365),  # 28 years old
        password="SecurePass789"
    )
    user3 = register_user(store, user3_data)
    
    # Verify one user
    user3_record = store[_USERS][user3.id]
    user3_record["status"] = "verified"
    user3_record["updated_at"] = datetime.utcnow()
    
    # Sample guardian with dependents
    guardian_data = GuardianRegistrationRequest(
        first_name="David",
        last_name="Wilson",
        email="david.wilson@example.com",
        password="GuardianPass123",
        dependent=DependentRequest(
            first_name="Emma",
            last_name="Wilson", 
            date_of_birth=today - timedelta(days=10*365),  # 10 years old
            relationship="child"
        ),
        consent_confirmed=True
    )
    guardian = register_guardian(store, guardian_data)
    
    # Add another dependent
    dependent2_data = DependentRequest(
        first_name="Liam",
        last_name="Wilson",
        date_of_birth=today - timedelta(days=8*365),  # 8 years old
        relationship="child"
    )
    add_dependent(store, guardian.id, dependent2_data)
    
    # Create sample address for user3
    address_data = AddressRequest(
        street_address="123 Main Street",
        address_line_2="Apt 4B",
        city="New York",
        state_province="NY", 
        postal_code="10001",
        country="USA",
        address_type="both"
    )
    create_user_address(store, user3.id, address_data)
    
    print("Sample data seeded successfully")