import uuid
import hashlib
import hmac
import re
from datetime import datetime, timedelta, date
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, SettingsUpdateRequest
)
from src.database import get_store

# Collection constants
_CUSTOMERS = "customers"
_OTP_SESSIONS = "otp_sessions"
_ID_COUNTERS = "id_counters"
_SETTINGS = "settings"

def _hash_password(password: str) -> str:
    """Hash password with bcrypt-like simple hashing (demo only)"""
    import hashlib
    return hashlib.pbkdf2_hex(password.encode(), b'salt', 100000)

def _validate_password(password: str) -> bool:
    """Validate password complexity requirements"""
    if len(password) < 12:
        return False
    if not re.search(r'[A-Z]', password):
        return False
    if not re.search(r'[a-z]', password):
        return False
    if not re.search(r'\d', password):
        return False
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False
    return True

def _next_customer_id(store: dict[str, Any]) -> str:
    """Generate next sequential customer ID"""
    counter_key = "customer"
    if counter_key not in store[_ID_COUNTERS]:
        store[_ID_COUNTERS][counter_key] = {
            "id": str(uuid.uuid4()),
            "counter_type": counter_key,
            "current_value": 0,
            "prefix": "CUS",
            "updated_at": datetime.utcnow()
        }
    
    counter = store[_ID_COUNTERS][counter_key]
    counter["current_value"] += 1
    counter["updated_at"] = datetime.utcnow()
    
    return f"CUS{counter['current_value']:05d}"

def _hash_otp(otp_code: str) -> str:
    """Hash OTP code with SHA-256"""
    return hashlib.sha256(otp_code.encode()).hexdigest()

def _generate_otp() -> str:
    """Generate 6-digit OTP"""
    import random
    return f"{random.randint(100000, 999999)}"

def _timing_safe_compare(a: str, b: str) -> bool:
    """Constant-time string comparison to prevent timing attacks"""
    return hmac.compare_digest(a.encode(), b.encode())

# Customer Management
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    """Create a new customer"""
    # Validate password complexity
    if not _validate_password(data.password):
        raise HTTPException(
            status_code=422,
            detail="Password must be at least 12 characters with uppercase, lowercase, number, and special character"
        )
    
    # Check email uniqueness
    for customer in store[_CUSTOMERS].values():
        if customer["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already registered")
        if customer["phone_number"] == data.phone_number:
            raise HTTPException(status_code=422, detail="Phone number already registered")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_id": _next_customer_id(store),
        **data.model_dump(exclude={"password"}),
        "password_hash": _hash_password(data.password),
        "status": "pending",
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CUSTOMERS][record_id] = record
    return record

def list_customers(store: dict[str, Any], search: Optional[str] = None,
                  status: Optional[str] = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    """List customers with filtering, sorting, and pagination"""
    items = list(store[_CUSTOMERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if (search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower() or
                search_lower in i.get("customer_id", "").lower())
        ]
    
    # Status filter
    if status and status in ["pending", "verified", "suspended"]:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["created_at", "customer_id", "email"]:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    """Get customer by ID"""
    return store[_CUSTOMERS].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    """Update customer details"""
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email/phone uniqueness excluding self
    if "email" in update_data:
        for cid, customer in store[_CUSTOMERS].items():
            if cid != customer_id and customer["email"] == update_data["email"]:
                raise HTTPException(status_code=422, detail="Email already registered")
    
    if "phone_number" in update_data:
        for cid, customer in store[_CUSTOMERS].items():
            if cid != customer_id and customer["phone_number"] == update_data["phone_number"]:
                raise HTTPException(status_code=422, detail="Phone number already registered")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def update_customer_status(store: dict[str, Any], customer_id: str, status: str, reason: Optional[str] = None) -> Optional[dict]:
    """Update customer status"""
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    if status not in ["pending", "verified", "suspended"]:
        raise HTTPException(status_code=422, detail="Invalid status")
    
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    
    if status == "verified" and record.get("verified_at") is None:
        record["verified_at"] = datetime.utcnow()
    
    return record

# OTP Management
def send_otp(store: dict[str, Any], phone_number: str, customer_id: str) -> dict:
    """Send OTP to customer phone number"""
    # Verify customer exists
    if customer_id not in store[_CUSTOMERS]:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    settings = get_settings(store)
    otp_code = _generate_otp()
    session_id = str(uuid.uuid4())
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=settings["otp_expiry_minutes"])
    resend_available_at = now + timedelta(seconds=settings["otp_resend_cooldown_seconds"])
    
    # Check for existing active session
    for session in store[_OTP_SESSIONS].values():
        if (session["customer_id"] == customer_id and 
            session["expires_at"] > now and 
            session["last_resend_at"] and
            session["last_resend_at"] + timedelta(seconds=settings["otp_resend_cooldown_seconds"]) > now):
            raise HTTPException(status_code=422, detail="Please wait before requesting another OTP")
    
    session_record = {
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "customer_id": customer_id,
        "phone_number": phone_number,
        "otp_code_hash": _hash_otp(otp_code),
        "attempts_made": 0,
        "max_attempts": settings["otp_max_attempts"],
        "resends_made": 0,
        "max_resends": settings["otp_max_resends"],
        "expires_at": expires_at,
        "last_resend_at": now,
        "verified": False,
        "verified_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[_OTP_SESSIONS][session_record["id"]] = session_record
    
    # Simulate SMS sending (in real app, would use Twilio)
    print(f"SMS to {phone_number}: Your verification code is {otp_code}")
    
    return {
        "session_id": session_id,
        "expires_at": expires_at,
        "attempts_remaining": settings["otp_max_attempts"],
        "resend_available_at": resend_available_at
    }

def verify_otp(store: dict[str, Any], session_id: str, otp_code: str) -> dict:
    """Verify OTP code"""
    session = None
    for s in store[_OTP_SESSIONS].values():
        if s["session_id"] == session_id:
            session = s
            break
    
    if not session:
        raise HTTPException(status_code=422, detail="Invalid session")
    
    if session["expires_at"] <= datetime.utcnow():
        raise HTTPException(status_code=422, detail="OTP expired")
    
    if session["attempts_made"] >= session["max_attempts"]:
        raise HTTPException(status_code=422, detail="Maximum attempts exceeded")
    
    if session["verified"]:
        raise HTTPException(status_code=422, detail="OTP already verified")
    
    session["attempts_made"] += 1
    session["updated_at"] = datetime.utcnow()
    
    # Timing-safe comparison
    if _timing_safe_compare(_hash_otp(otp_code), session["otp_code_hash"]):
        session["verified"] = True
        session["verified_at"] = datetime.utcnow()
        
        # Update customer status to verified
        customer = store[_CUSTOMERS][session["customer_id"]]
        customer["status"] = "verified"
        customer["verified_at"] = datetime.utcnow()
        customer["updated_at"] = datetime.utcnow()
        
        # Trigger welcome messages (simulate async processing)
        settings = get_settings(store)
        if settings["welcome_email_enabled"]:
            print(f"Sending welcome email to {customer['email']}")
        if settings["welcome_sms_enabled"]:
            print(f"Sending welcome SMS to {customer['phone_number']}")
        
        return {
            "verified": True,
            "customer_id": session["customer_id"]
        }
    else:
        return {
            "verified": False,
            "customer_id": session["customer_id"]
        }

def resend_otp(store: dict[str, Any], session_id: str) -> dict:
    """Resend OTP code"""
    session = None
    for s in store[_OTP_SESSIONS].values():
        if s["session_id"] == session_id:
            session = s
            break
    
    if not session:
        raise HTTPException(status_code=422, detail="Invalid session")
    
    if session["expires_at"] <= datetime.utcnow():
        raise HTTPException(status_code=422, detail="Session expired")
    
    if session["resends_made"] >= session["max_resends"]:
        raise HTTPException(status_code=422, detail="Maximum resends exceeded")
    
    settings = get_settings(store)
    now = datetime.utcnow()
    
    if (session["last_resend_at"] and 
        session["last_resend_at"] + timedelta(seconds=settings["otp_resend_cooldown_seconds"]) > now):
        raise HTTPException(status_code=422, detail="Please wait before requesting another OTP")
    
    # Generate new OTP
    otp_code = _generate_otp()
    session["otp_code_hash"] = _hash_otp(otp_code)
    session["resends_made"] += 1
    session["last_resend_at"] = now
    session["expires_at"] = now + timedelta(minutes=settings["otp_expiry_minutes"])
    session["updated_at"] = now
    
    # Simulate SMS sending
    print(f"SMS to {session['phone_number']}: Your verification code is {otp_code}")
    
    next_resend_time = now + timedelta(seconds=settings["otp_resend_cooldown_seconds"])
    
    return {
        "resent": True,
        "resends_remaining": session["max_resends"] - session["resends_made"],
        "resend_available_at": next_resend_time
    }

# Dashboard and Analytics
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Calculate dashboard statistics"""
    customers = list(store[_CUSTOMERS].values())
    total_customers = len(customers)
    
    # Status breakdown
    by_status = {}
    for customer in customers:
        status = customer.get("status", "pending")
        by_status[status] = by_status.get(status, 0) + 1
    
    verified_customers = by_status.get("verified", 0)
    pending_customers = by_status.get("pending", 0)
    suspended_customers = by_status.get("suspended", 0)
    
    # Time-based stats
    today = date.today()
    week_ago = today - timedelta(days=7)
    
    registrations_today = 0
    registrations_this_week = 0
    verification_times = []
    
    for customer in customers:
        created_date = customer["created_at"].date()
        
        if created_date == today:
            registrations_today += 1
        if created_date >= week_ago:
            registrations_this_week += 1
        
        # Calculate verification time for verified customers
        if customer.get("verified_at"):
            verification_time = (customer["verified_at"] - customer["created_at"]).total_seconds()
            verification_times.append(verification_time)
    
    # Verification rate
    verification_rate = (verified_customers / total_customers) if total_customers > 0 else 0.0
    
    # Average verification time
    avg_verification_time = int(sum(verification_times) / len(verification_times)) if verification_times else 0
    
    return {
        "total_customers": total_customers,
        "verified_customers": verified_customers,
        "pending_customers": pending_customers,
        "suspended_customers": suspended_customers,
        "registrations_today": registrations_today,
        "registrations_this_week": registrations_this_week,
        "verification_rate": round(verification_rate, 2),
        "avg_verification_time": avg_verification_time
    }

# Settings Management
def get_settings(store: dict[str, Any]) -> dict:
    """Get application settings (creates default if missing)"""
    if not store[_SETTINGS]:
        # Create default settings
        settings_id = str(uuid.uuid4())
        now = datetime.utcnow()
        default_settings = {
            "id": settings_id,
            "otp_expiry_minutes": 10,
            "otp_max_attempts": 3,
            "otp_resend_cooldown_seconds": 30,
            "otp_max_resends": 3,
            "welcome_email_enabled": True,
            "welcome_sms_enabled": True,
            "crm_integration_enabled": False,
            "created_at": now,
            "updated_at": now
        }
        store[_SETTINGS][settings_id] = default_settings
        return default_settings
    
    return list(store[_SETTINGS].values())[0]

def update_settings(store: dict[str, Any], data: SettingsUpdateRequest) -> dict:
    """Update application settings"""
    settings = get_settings(store)
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        settings[field] = value
    
    settings["updated_at"] = datetime.utcnow()
    return settings

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_CUSTOMERS]:
        return  # Already seeded
    
    # Create sample customers
    from datetime import date
    
    sample_customers = [
        {
            "first_name": "John",
            "last_name": "Smith", 
            "email": "john.smith@email.com",
            "phone_number": "+12025551234",
            "password": "SecurePass123!",
            "date_of_birth": date(1990, 1, 15),
            "address": "123 Main St",
            "city": "Washington",
            "state": "DC",
            "postal_code": "20001",
            "country": "USA"
        },
        {
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@email.com", 
            "phone_number": "+12025555678",
            "password": "MyPassword456#",
            "date_of_birth": date(1985, 7, 22),
            "address": "456 Oak Avenue",
            "city": "Arlington",
            "state": "VA",
            "postal_code": "22201",
            "country": "USA"
        },
        {
            "first_name": "Michael",
            "last_name": "Brown",
            "email": "michael.brown@email.com",
            "phone_number": "+12025559012", 
            "password": "BrownPass789$",
            "city": "Alexandria",
            "state": "VA",
            "country": "USA"
        },
        {
            "first_name": "Emily",
            "last_name": "Davis",
            "email": "emily.davis@email.com",
            "phone_number": "+12025553456",
            "password": "EmilySecure2024@",
            "date_of_birth": date(1992, 11, 8),
            "address": "789 Pine Street",
            "city": "Bethesda", 
            "state": "MD",
            "postal_code": "20814",
            "country": "USA"
        }
    ]
    
    for customer_data in sample_customers:
        create_customer(store, CustomerCreateRequest(**customer_data))
    
    # Verify one customer
    customers = list(store[_CUSTOMERS].values())
    if customers:
        first_customer = customers[0]
        update_customer_status(store, first_customer["id"], "verified")