import uuid
import hashlib
import secrets
import json
import math
from datetime import datetime, timedelta, date
from typing import Any, Optional, Dict, List
from src.schemas import (
    CustomerCreate, CustomerUpdate, SendOtpResponse, VerifyOtpResponse,
    GdprConsentUpdateRequest, CustomerExportResponse
)
from src.database import get_store

# Collection constants
CUSTOMERS = "customers"
OTP_SESSIONS = "otp_sessions"
GDPR_CONSENTS = "gdpr_consents"
AUDIT_LOGS = "audit_logs"
VERIFICATION_TOKENS = "verification_tokens"

def _generate_customer_id(store: dict[str, Any]) -> str:
    """Generate sequential 5-digit customer ID starting from 10001"""
    existing_count = len(store[CUSTOMERS])
    return str(10001 + existing_count)

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (bcrypt simulation for demo)"""
    return hashlib.sha256(password.encode()).hexdigest()

def _validate_password_strength(password: str) -> bool:
    """Validate password meets complexity requirements"""
    if len(password) < 12:
        return False
    has_upper = any(c.isupper() for c in password)
    has_digit = any(c.isdigit() for c in password)
    has_special = any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in password)
    return has_upper and has_digit and has_special

def _validate_age(birth_date: date) -> bool:
    """Validate customer is 18+ years old"""
    today = datetime.now().date()
    age = today.year - birth_date.year
    if today < date(today.year, birth_date.month, birth_date.day):
        age -= 1
    return age >= 18

def _log_audit_event(store: dict[str, Any], customer_id: Optional[str], action: str, 
                     resource_type: str, resource_id: Optional[str] = None, 
                     details: Optional[dict] = None):
    """Create audit log entry"""
    audit_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    audit_record = {
        "id": audit_id,
        "customer_id": customer_id,
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "user_agent": None,
        "ip_address": None,
        "details": details,
        "created_at": now
    }
    
    store[AUDIT_LOGS][audit_id] = audit_record

def send_otp(store: dict[str, Any], phone_number: str) -> dict:
    """Send SMS OTP to phone number"""
    # Check rate limiting (simplified - in production use Redis with TTL)
    recent_sessions = [
        s for s in store[OTP_SESSIONS].values()
        if s.get("phone_number") == phone_number and 
        datetime.fromisoformat(s["created_at"].replace("Z", "+00:00")) > datetime.utcnow() - timedelta(seconds=30)
    ]
    
    if recent_sessions:
        raise Exception("Rate limited. Please wait 30 seconds before requesting another OTP.")
    
    # Generate OTP and session
    otp_code = str(secrets.randbelow(1000000)).zfill(6)
    session_id = str(uuid.uuid4())
    expires_at = datetime.utcnow() + timedelta(minutes=5)
    
    session = {
        "id": session_id,
        "phone_number": phone_number,
        "otp_code": otp_code,
        "attempts": 0,
        "verified": False,
        "expires_at": expires_at,
        "created_at": datetime.utcnow()
    }
    
    store[OTP_SESSIONS][session_id] = session
    
    # In production: send SMS via Twilio
    print(f"SMS OTP: {otp_code} sent to {phone_number}")
    
    return {
        "session_id": session_id,
        "expires_at": expires_at
    }

def verify_otp(store: dict[str, Any], session_id: str, otp_code: str) -> dict:
    """Verify SMS OTP code"""
    session = store[OTP_SESSIONS].get(session_id)
    if not session:
        raise Exception("Invalid session ID")
    
    if datetime.utcnow() > datetime.fromisoformat(session["expires_at"].isoformat()):
        raise Exception("OTP session expired")
    
    if session["attempts"] >= 3:
        raise Exception("Maximum verification attempts exceeded")
    
    session["attempts"] += 1
    
    if session["otp_code"] != otp_code:
        raise Exception("Invalid OTP code")
    
    # Mark as verified and generate verification token
    session["verified"] = True
    verification_token = str(uuid.uuid4())
    
    # Store verification token for customer creation
    token_record = {
        "token": verification_token,
        "phone_number": session["phone_number"],
        "used": False,
        "created_at": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(minutes=10)
    }
    store[VERIFICATION_TOKENS][verification_token] = token_record
    
    return {
        "verified": True,
        "verification_token": verification_token
    }

def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    """Create new customer profile"""
    # Validate verification token
    token_record = store[VERIFICATION_TOKENS].get(data.verification_token)
    if not token_record:
        raise Exception("Invalid verification token")
    
    if token_record["used"]:
        raise Exception("Verification token already used")
    
    if datetime.utcnow() > datetime.fromisoformat(token_record["expires_at"].isoformat()):
        raise Exception("Verification token expired")
    
    # Validate password strength
    if not _validate_password_strength(data.password):
        raise Exception("Password must be at least 12 characters with uppercase, number, and special character")
    
    # Validate required consents
    if not all([data.consents.terms_of_service, data.consents.privacy_policy, data.consents.data_processing]):
        raise Exception("Required consents (terms_of_service, privacy_policy, data_processing) must be granted")
    
    # Validate age if date of birth provided
    if data.date_of_birth and not _validate_age(data.date_of_birth):
        raise Exception("Customer must be 18+ years old")
    
    # Check if email already exists
    existing_customers = [c for c in store[CUSTOMERS].values() if c["email"] == data.email]
    if existing_customers:
        raise Exception("Email already registered")
    
    # Create customer record
    customer_id = str(uuid.uuid4())
    sequential_id = _generate_customer_id(store)
    now = datetime.utcnow()
    
    customer = {
        "id": customer_id,
        "customer_id": sequential_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone_number": token_record["phone_number"],
        "password_hash": _hash_password(data.password),
        "street_address": data.street_address,
        "city": data.city,
        "state_province": data.state_province,
        "postal_code": data.postal_code,
        "country": data.country,
        "date_of_birth": data.date_of_birth.isoformat() if data.date_of_birth else None,
        "company_name": data.company_name,
        "job_title": data.job_title,
        "status": "pending",
        "email_verified": False,
        "email_verified_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[CUSTOMERS][customer_id] = customer
    
    # Mark verification token as used
    token_record["used"] = True
    
    # Create GDPR consent records
    consent_types = ["terms_of_service", "privacy_policy", "data_processing", "marketing", "third_party_sharing"]
    consent_values = [
        data.consents.terms_of_service,
        data.consents.privacy_policy,
        data.consents.data_processing,
        data.consents.marketing,
        data.consents.third_party_sharing
    ]
    
    for consent_type, granted in zip(consent_types, consent_values):
        if granted:
            consent_id = str(uuid.uuid4())
            consent_record = {
                "id": consent_id,
                "customer_id": customer_id,
                "consent_type": consent_type,
                "status": "granted",
                "version": "1.0",
                "granted_at": now,
                "withdrawn_at": None,
                "created_at": now,
                "updated_at": now
            }
            store[GDPR_CONSENTS][consent_id] = consent_record
    
    # Log audit event
    _log_audit_event(store, customer_id, "create", "Customer", customer_id)
    
    # In production: send welcome email and SMS
    print(f"Welcome email sent to {customer['email']}")
    print(f"Welcome SMS sent to {customer['phone_number']}")
    
    return customer

def get_customers(store: dict[str, Any], search: str = None, status: str = None,
                  email_verified: bool = None, country: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    """List customers with filtering and pagination"""
    items = list(store[CUSTOMERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items
            if (search_lower in item.get("first_name", "").lower() or
                search_lower in item.get("last_name", "").lower() or
                search_lower in item.get("email", "").lower() or
                search_lower in item.get("company_name", "").lower())
        ]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Email verified filter
    if email_verified is not None:
        items = [item for item in items if item.get("email_verified") == email_verified]
    
    # Country filter
    if country:
        items = [item for item in items if item.get("country") == country]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "first_name":
        items.sort(key=lambda i: i.get("first_name", ""), reverse=reverse)
    elif sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", ""), reverse=reverse)
    elif sort_by == "customer_id":
        items.sort(key=lambda i: i.get("customer_id", ""), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
    # Paginate
    total = len(items)
    total_pages = math.ceil(total / page_size) if total > 0 else 1
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    """Get customer by ID"""
    customer = store[CUSTOMERS].get(customer_id)
    if customer:
        _log_audit_event(store, customer_id, "read", "Customer", customer_id)
    return customer

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    """Update customer profile"""
    customer = store[CUSTOMERS].get(customer_id)
    if not customer:
        return None
    
    # Validate age if date of birth updated
    if data.date_of_birth and not _validate_age(data.date_of_birth):
        raise Exception("Customer must be 18+ years old")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "date_of_birth" and value:
            customer[field] = value.isoformat()
        else:
            customer[field] = value
    
    customer["updated_at"] = datetime.utcnow()
    
    _log_audit_event(store, customer_id, "update", "Customer", customer_id, update_data)
    
    return customer

def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    """Delete customer (GDPR erasure)"""
    customer = store[CUSTOMERS].get(customer_id)
    if not customer:
        return False
    
    # Delete customer
    del store[CUSTOMERS][customer_id]
    
    # Delete related consent records
    consent_ids_to_delete = [
        c_id for c_id, consent in store[GDPR_CONSENTS].items()
        if consent.get("customer_id") == customer_id
    ]
    for consent_id in consent_ids_to_delete:
        del store[GDPR_CONSENTS][consent_id]
    
    # Delete related audit logs (GDPR right to erasure)
    audit_ids_to_delete = [
        a_id for a_id, audit in store[AUDIT_LOGS].items()
        if audit.get("customer_id") == customer_id
    ]
    for audit_id in audit_ids_to_delete:
        del store[AUDIT_LOGS][audit_id]
    
    _log_audit_event(store, None, "delete", "Customer", customer_id)
    
    return True

def export_customer_data(store: dict[str, Any], customer_id: str, format: str) -> Optional[dict]:
    """Export customer data (GDPR data portability)"""
    customer = store[CUSTOMERS].get(customer_id)
    if not customer:
        return None
    
    # Get customer consents
    consents = [
        consent for consent in store[GDPR_CONSENTS].values()
        if consent.get("customer_id") == customer_id
    ]
    
    # Get customer audit logs
    audit_logs = [
        log for log in store[AUDIT_LOGS].values()
        if log.get("customer_id") == customer_id
    ]
    
    export_data = {
        "customer_data": customer,
        "consents": consents,
        "audit_logs": audit_logs,
        "export_timestamp": datetime.utcnow(),
        "export_format": format
    }
    
    _log_audit_event(store, customer_id, "export", "Customer", customer_id)
    
    if format == "csv":
        # Simplified CSV export (in production, use proper CSV library)
        csv_lines = [
            "Field,Value",
            f"ID,{customer['id']}",
            f"Customer ID,{customer['customer_id']}",
            f"Name,{customer['first_name']} {customer['last_name']}",
            f"Email,{customer['email']}",
            f"Phone,{customer['phone_number']}",
            f"Status,{customer['status']}",
            f"Created,{customer['created_at']}"
        ]
        return "\n".join(csv_lines)
    
    return export_data

def verify_customer_email(store: dict[str, Any], customer_id: str, verification_token: str) -> Optional[dict]:
    """Verify customer email with token"""
    customer = store[CUSTOMERS].get(customer_id)
    if not customer:
        return None
    
    # In production, would validate JWT token
    # For demo, accept any non-empty token
    if not verification_token:
        return {"error": "Invalid verification token"}
    
    if customer["email_verified"]:
        return {"error": "Email already verified"}
    
    # Mark email as verified
    now = datetime.utcnow()
    customer["email_verified"] = True
    customer["email_verified_at"] = now
    customer["status"] = "active"  # Activate customer upon email verification
    customer["updated_at"] = now
    
    _log_audit_event(store, customer_id, "update", "Customer", customer_id, {"email_verified": True})
    
    return {
        "email_verified": True,
        "verified_at": now
    }

def get_gdpr_consents(store: dict[str, Any], customer_id: str = None, consent_type: str = None,
                      status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List GDPR consent records"""
    items = list(store[GDPR_CONSENTS].values())
    
    # Filter by customer_id
    if customer_id:
        items = [item for item in items if item.get("customer_id") == customer_id]
    
    # Filter by consent_type
    if consent_type:
        items = [item for item in items if item.get("consent_type") == consent_type]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    total_pages = math.ceil(total / page_size) if total > 0 else 1
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "consents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def update_gdpr_consent(store: dict[str, Any], consent_id: str, data: GdprConsentUpdateRequest) -> Optional[dict]:
    """Update GDPR consent (withdraw/re-grant)"""
    consent = store[GDPR_CONSENTS].get(consent_id)
    if not consent:
        return None
    
    now = datetime.utcnow()
    
    if data.status == "withdrawn" and consent["status"] != "withdrawn":
        consent["status"] = "withdrawn"
        consent["withdrawn_at"] = now
    elif data.status == "granted" and consent["status"] != "granted":
        consent["status"] = "granted"
        consent["granted_at"] = now
        consent["withdrawn_at"] = None
    
    if data.version:
        consent["version"] = data.version
    
    consent["updated_at"] = now
    
    _log_audit_event(store, consent["customer_id"], "consent_change", "GdprConsent", consent_id, 
                     {"status": data.status})
    
    return consent

def get_audit_logs(store: dict[str, Any], customer_id: str = None, action: str = None,
                   from_date: datetime = None, to_date: datetime = None,
                   page: int = 1, page_size: int = 20) -> dict:
    """List audit log entries"""
    items = list(store[AUDIT_LOGS].values())
    
    # Filter by customer_id
    if customer_id:
        items = [item for item in items if item.get("customer_id") == customer_id]
    
    # Filter by action
    if action:
        items = [item for item in items if item.get("action") == action]
    
    # Filter by date range
    if from_date:
        items = [item for item in items if item.get("created_at", datetime.min) >= from_date]
    if to_date:
        items = [item for item in items if item.get("created_at", datetime.max) <= to_date]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    total_pages = math.ceil(total / page_size) if total > 0 else 1
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "logs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CUSTOMERS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample customers
    customers_data = [
        {
            "id": "11111111-1111-1111-1111-111111111111",
            "customer_id": "10001",
            "first_name": "John",
            "last_name": "Doe",
            "email": "john.doe@example.com",
            "phone_number": "+1234567890",
            "password_hash": _hash_password("SecurePassword123!"),
            "street_address": "123 Main St",
            "city": "New York",
            "state_province": "NY",
            "postal_code": "10001",
            "country": "US",
            "date_of_birth": "1985-06-15",
            "company_name": "Tech Corp",
            "job_title": "Software Engineer",
            "status": "active",
            "email_verified": True,
            "email_verified_at": now - timedelta(days=1),
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": "22222222-2222-2222-2222-222222222222",
            "customer_id": "10002", 
            "first_name": "Jane",
            "last_name": "Smith",
            "email": "jane.smith@example.com",
            "phone_number": "+1987654321",
            "password_hash": _hash_password("AnotherSecure456!"),
            "street_address": "456 Oak Ave",
            "city": "Los Angeles",
            "state_province": "CA",
            "postal_code": "90210",
            "country": "US",
            "date_of_birth": "1990-03-22",
            "company_name": "Design Studio",
            "job_title": "UX Designer",
            "status": "active",
            "email_verified": True,
            "email_verified_at": now - timedelta(hours=6),
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(hours=6)
        },
        {
            "id": "33333333-3333-3333-3333-333333333333",
            "customer_id": "10003",
            "first_name": "Alice",
            "last_name": "Johnson",
            "email": "alice.johnson@example.com", 
            "phone_number": "+4412345678",
            "password_hash": _hash_password("StrongPass789!"),
            "street_address": "789 Queen St",
            "city": "London",
            "state_province": None,
            "postal_code": "SW1A 1AA",
            "country": "GB",
            "date_of_birth": "1988-11-08",
            "company_name": "Consulting Ltd",
            "job_title": "Business Analyst",
            "status": "pending",
            "email_verified": False,
            "email_verified_at": None,
            "created_at": now - timedelta(hours=12),
            "updated_at": now - timedelta(hours=12)
        }
    ]
    
    for customer in customers_data:
        store[CUSTOMERS][customer["id"]] = customer
    
    # Create sample GDPR consents
    consent_data = [
        # John Doe consents
        {
            "id": "c1111111-1111-1111-1111-111111111111",
            "customer_id": "11111111-1111-1111-1111-111111111111",
            "consent_type": "terms_of_service",
            "status": "granted",
            "version": "1.0",
            "granted_at": now - timedelta(days=2),
            "withdrawn_at": None,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2)
        },
        {
            "id": "c2222222-2222-2222-2222-222222222222",
            "customer_id": "11111111-1111-1111-1111-111111111111",
            "consent_type": "privacy_policy",
            "status": "granted",
            "version": "1.0", 
            "granted_at": now - timedelta(days=2),
            "withdrawn_at": None,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2)
        },
        {
            "id": "c3333333-3333-3333-3333-333333333333",
            "customer_id": "11111111-1111-1111-1111-111111111111",
            "consent_type": "marketing",
            "status": "withdrawn",
            "version": "1.0",
            "granted_at": now - timedelta(days=2),
            "withdrawn_at": now - timedelta(hours=8),
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(hours=8)
        }
    ]
    
    for consent in consent_data:
        store[GDPR_CONSENTS][consent["id"]] = consent
    
    # Create sample audit logs
    audit_data = [
        {
            "id": "a1111111-1111-1111-1111-111111111111",
            "customer_id": "11111111-1111-1111-1111-111111111111",
            "action": "create",
            "resource_type": "Customer",
            "resource_id": "11111111-1111-1111-1111-111111111111",
            "user_agent": None,
            "ip_address": None,
            "details": {"source": "web_registration"},
            "created_at": now - timedelta(days=2)
        },
        {
            "id": "a2222222-2222-2222-2222-222222222222",
            "customer_id": "11111111-1111-1111-1111-111111111111",
            "action": "consent_change",
            "resource_type": "GdprConsent",
            "resource_id": "c3333333-3333-3333-3333-333333333333",
            "user_agent": None,
            "ip_address": None,
            "details": {"status": "withdrawn", "consent_type": "marketing"},
            "created_at": now - timedelta(hours=8)
        }
    ]
    
    for audit in audit_data:
        store[AUDIT_LOGS][audit["id"]] = audit