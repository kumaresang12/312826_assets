import uuid
import hashlib
import random
import string
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import OnboardingUpdateRequest, CustomerUpdateRequest, SettingsUpdateRequest

_SESSIONS = "onboarding_sessions"
_CUSTOMERS = "customers"
_SETTINGS = "settings"
_COUNTRIES = "countries"

DEFAULT_SETTINGS_ID = "00000000-0000-0000-0000-000000000001"


def _now_iso() -> str:
    return datetime.utcnow().isoformat() + "Z"


def _parse_iso(dt_str: str) -> datetime:
    if dt_str.endswith("Z"):
        dt_str = dt_str[:-1]
    return datetime.fromisoformat(dt_str)


def _hash_otp(otp: str) -> str:
    return hashlib.sha256(otp.encode()).hexdigest()


def _generate_otp() -> str:
    return "".join(random.choices("0123456789", k=6))


def _get_settings(store: dict[str, Any]) -> dict:
    settings = store[_SETTINGS].get(DEFAULT_SETTINGS_ID)
    if not settings:
        settings = _create_default_settings(store)
    return settings


def _create_default_settings(store: dict[str, Any]) -> dict:
    now = _now_iso()
    settings = {
        "id": DEFAULT_SETTINGS_ID,
        "id_generation_method": "sequential",
        "id_prefix": "CUS",
        "sequential_counter": 10000001,
        "otp_expiry_minutes": 10,
        "otp_max_attempts": 3,
        "otp_resend_cooldown_seconds": 60,
        "max_resends": 2,
        "account_lock_duration_minutes": 30,
        "updated_at": now
    }
    store[_SETTINGS][DEFAULT_SETTINGS_ID] = settings
    return settings


def _generate_customer_id(store: dict[str, Any]) -> str:
    settings = _get_settings(store)
    method = settings["id_generation_method"]
    prefix = settings["id_prefix"]

    if method == "sequential":
        counter = settings["sequential_counter"]
        customer_id = str(counter)
        settings["sequential_counter"] = counter + 1
        settings["updated_at"] = _now_iso()
        return customer_id
    else:
        while True:
            random_part = "".join(random.choices(string.ascii_uppercase + string.digits, k=8))
            customer_id = f"{prefix}-{random_part}"
            existing = [c for c in store[_CUSTOMERS].values() if c.get("customer_id") == customer_id]
            if not existing:
                return customer_id


def _validate_age(date_of_birth_str: str) -> tuple[bool, str]:
    try:
        dob = date.fromisoformat(date_of_birth_str)
        today = date.today()
        age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
        if age < 18:
            return False, "Must be at least 18 years old"
        if age > 120:
            return False, "Age cannot exceed 120 years"
        return True, ""
    except ValueError:
        return False, "Invalid date format"


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: str = None) -> bool:
    for cid, customer in store[_CUSTOMERS].items():
        if exclude_id and cid == exclude_id:
            continue
        if customer.get("email", "").lower() == email.lower():
            return False
    return True


def _check_mobile_unique(store: dict[str, Any], mobile: str, exclude_id: str = None) -> bool:
    for cid, customer in store[_CUSTOMERS].items():
        if exclude_id and cid == exclude_id:
            continue
        if customer.get("mobile_number") == mobile:
            return False
    return True


def _cleanup_expired_sessions(store: dict[str, Any]) -> None:
    now = datetime.utcnow()
    expired_ids = []
    for sid, session in store[_SESSIONS].items():
        expires_at = _parse_iso(session["expires_at"])
        if expires_at < now:
            expired_ids.append(sid)
    for sid in expired_ids:
        del store[_SESSIONS][sid]


def start_onboarding(store: dict[str, Any]) -> dict:
    _cleanup_expired_sessions(store)
    
    session_id = str(uuid.uuid4())
    now = datetime.utcnow()
    now_iso = now.isoformat() + "Z"
    expires_at = (now + timedelta(minutes=30)).isoformat() + "Z"
    
    session = {
        "id": session_id,
        "current_step": 1,
        "status": "in_progress",
        "first_name": None,
        "last_name": None,
        "date_of_birth": None,
        "email": None,
        "mobile_number": None,
        "address_line_1": None,
        "city": None,
        "postal_code": None,
        "country": None,
        "email_verified": False,
        "sms_verified": False,
        "email_otp_hash": None,
        "email_otp_expires_at": None,
        "email_otp_attempts": 0,
        "email_resend_count": 0,
        "email_resend_available_at": None,
        "sms_otp_hash": None,
        "sms_otp_expires_at": None,
        "sms_otp_attempts": 0,
        "sms_resend_count": 0,
        "sms_resend_available_at": None,
        "locked_until": None,
        "expires_at": expires_at,
        "created_at": now_iso,
        "updated_at": now_iso
    }
    store[_SESSIONS][session_id] = session
    return session


def get_onboarding_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    _cleanup_expired_sessions(store)
    session = store[_SESSIONS].get(session_id)
    if not session:
        return None
    
    now = datetime.utcnow()
    expires_at = _parse_iso(session["expires_at"])
    if expires_at < now:
        del store[_SESSIONS][session_id]
        return None
    
    if session.get("locked_until"):
        locked_until = _parse_iso(session["locked_until"])
        if locked_until > now:
            session["status"] = "locked"
        else:
            session["locked_until"] = None
            session["email_otp_attempts"] = 0
            session["sms_otp_attempts"] = 0
    
    return session


def update_onboarding_session(store: dict[str, Any], session_id: str, data: OnboardingUpdateRequest) -> Optional[dict]:
    session = get_onboarding_session(store, session_id)
    if not session:
        return None
    
    if session["status"] == "locked":
        return {"error": "Session is locked due to too many failed attempts"}
    
    if session["status"] == "completed":
        return {"error": "Session is already completed"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "date_of_birth" in update_data and update_data["date_of_birth"]:
        valid, msg = _validate_age(update_data["date_of_birth"])
        if not valid:
            return {"error": msg}
    
    for field, value in update_data.items():
        if value is not None:
            session[field] = value
    
    current_step = session["current_step"]
    
    if current_step == 1:
        if session.get("first_name") and session.get("last_name") and session.get("date_of_birth"):
            session["current_step"] = 2
    elif current_step == 2:
        if session.get("email") and session.get("mobile_number"):
            session["current_step"] = 3
    elif current_step == 3:
        if session.get("address_line_1") and session.get("city") and session.get("postal_code") and session.get("country"):
            country_exists = session["country"] in store[_COUNTRIES]
            if country_exists:
                session["current_step"] = 4
            else:
                return {"error": "Invalid country code"}
    
    session["updated_at"] = _now_iso()
    return session


def send_email_otp(store: dict[str, Any], session_id: str) -> Optional[dict]:
    session = get_onboarding_session(store, session_id)
    if not session:
        return None
    
    if session["status"] == "locked":
        return {"error": "Session is locked", "status_code": 429}
    
    if not session.get("email"):
        return {"error": "Email address not provided"}
    
    settings = _get_settings(store)
    max_resends = settings["max_resends"]
    cooldown_seconds = settings["otp_resend_cooldown_seconds"]
    otp_expiry_minutes = settings["otp_expiry_minutes"]
    
    if session["email_resend_count"] >= max_resends:
        return {"error": "Maximum resends exceeded", "status_code": 429}
    
    now = datetime.utcnow()
    if session.get("email_resend_available_at"):
        resend_available = _parse_iso(session["email_resend_available_at"])
        if resend_available > now:
            return {"error": "Please wait before requesting another OTP", "status_code": 429}
    
    otp = _generate_otp()
    otp_hash = _hash_otp(otp)
    expires_at = now + timedelta(minutes=otp_expiry_minutes)
    resend_available_at = now + timedelta(seconds=cooldown_seconds)
    
    session["email_otp_hash"] = otp_hash
    session["email_otp_expires_at"] = expires_at.isoformat() + "Z"
    session["email_otp_attempts"] = 0
    session["email_resend_count"] = session["email_resend_count"] + 1
    session["email_resend_available_at"] = resend_available_at.isoformat() + "Z"
    session["updated_at"] = _now_iso()
    
    max_attempts = settings["otp_max_attempts"]
    
    print(f"[DEBUG] Email OTP for session {session_id}: {otp}")
    
    return {
        "message": f"OTP sent to {session['email']}",
        "expires_at": session["email_otp_expires_at"],
        "resend_available_at": session["email_resend_available_at"],
        "attempts_remaining": max_attempts
    }


def verify_email_otp(store: dict[str, Any], session_id: str, otp_code: str) -> Optional[dict]:
    session = get_onboarding_session(store, session_id)
    if not session:
        return None
    
    if session["status"] == "locked":
        return {"error": "Session is locked", "status_code": 429}
    
    settings = _get_settings(store)
    max_attempts = settings["otp_max_attempts"]
    lock_duration = settings["account_lock_duration_minutes"]
    
    if not session.get("email_otp_hash"):
        return {"error": "No OTP requested"}
    
    now = datetime.utcnow()
    if session.get("email_otp_expires_at"):
        expires_at = _parse_iso(session["email_otp_expires_at"])
        if expires_at < now:
            return {"error": "OTP has expired"}
    
    session["email_otp_attempts"] = session["email_otp_attempts"] + 1
    attempts_remaining = max_attempts - session["email_otp_attempts"]
    
    if session["email_otp_attempts"] >= max_attempts:
        locked_until = now + timedelta(minutes=lock_duration)
        session["locked_until"] = locked_until.isoformat() + "Z"
        session["status"] = "locked"
        session["updated_at"] = _now_iso()
        return {"error": "Account locked due to too many failed attempts", "status_code": 429}
    
    otp_hash = _hash_otp(otp_code)
    if otp_hash != session["email_otp_hash"]:
        session["updated_at"] = _now_iso()
        return {
            "verified": False,
            "message": "Invalid OTP",
            "attempts_remaining": attempts_remaining
        }
    
    session["email_verified"] = True
    session["email_otp_hash"] = None
    session["email_otp_expires_at"] = None
    session["email_otp_attempts"] = 0
    session["status"] = "email_verified"
    session["updated_at"] = _now_iso()
    
    return {
        "verified": True,
        "message": "Email verified successfully",
        "attempts_remaining": None
    }


def send_sms_otp(store: dict[str, Any], session_id: str) -> Optional[dict]:
    session = get_onboarding_session(store, session_id)
    if not session:
        return None
    
    if session["status"] == "locked":
        return {"error": "Session is locked", "status_code": 429}
    
    if not session.get("email_verified"):
        return {"error": "Email must be verified first"}
    
    if not session.get("mobile_number"):
        return {"error": "Mobile number not provided"}
    
    settings = _get_settings(store)
    max_resends = settings["max_resends"]
    cooldown_seconds = settings["otp_resend_cooldown_seconds"]
    otp_expiry_minutes = settings["otp_expiry_minutes"]
    
    if session["sms_resend_count"] >= max_resends:
        return {"error": "Maximum resends exceeded", "status_code": 429}
    
    now = datetime.utcnow()
    if session.get("sms_resend_available_at"):
        resend_available = _parse_iso(session["sms_resend_available_at"])
        if resend_available > now:
            return {"error": "Please wait before requesting another OTP", "status_code": 429}
    
    otp = _generate_otp()
    otp_hash = _hash_otp(otp)
    expires_at = now + timedelta(minutes=otp_expiry_minutes)
    resend_available_at = now + timedelta(seconds=cooldown_seconds)
    
    session["sms_otp_hash"] = otp_hash
    session["sms_otp_expires_at"] = expires_at.isoformat() + "Z"
    session["sms_otp_attempts"] = 0
    session["sms_resend_count"] = session["sms_resend_count"] + 1
    session["sms_resend_available_at"] = resend_available_at.isoformat() + "Z"
    session["updated_at"] = _now_iso()
    
    max_attempts = settings["otp_max_attempts"]
    
    print(f"[DEBUG] SMS OTP for session {session_id}: {otp}")
    
    return {
        "message": f"OTP sent to {session['mobile_number']}",
        "expires_at": session["sms_otp_expires_at"],
        "resend_available_at": session["sms_resend_available_at"],
        "attempts_remaining": max_attempts
    }


def verify_sms_otp(store: dict[str, Any], session_id: str, otp_code: str) -> Optional[dict]:
    session = get_onboarding_session(store, session_id)
    if not session:
        return None
    
    if session["status"] == "locked":
        return {"error": "Session is locked", "status_code": 429}
    
    settings = _get_settings(store)
    max_attempts = settings["otp_max_attempts"]
    lock_duration = settings["account_lock_duration_minutes"]
    
    if not session.get("sms_otp_hash"):
        return {"error": "No OTP requested"}
    
    now = datetime.utcnow()
    if session.get("sms_otp_expires_at"):
        expires_at = _parse_iso(session["sms_otp_expires_at"])
        if expires_at < now:
            return {"error": "OTP has expired"}
    
    session["sms_otp_attempts"] = session["sms_otp_attempts"] + 1
    attempts_remaining = max_attempts - session["sms_otp_attempts"]
    
    if session["sms_otp_attempts"] >= max_attempts:
        locked_until = now + timedelta(minutes=lock_duration)
        session["locked_until"] = locked_until.isoformat() + "Z"
        session["status"] = "locked"
        session["updated_at"] = _now_iso()
        return {"error": "Account locked due to too many failed attempts", "status_code": 429}
    
    otp_hash = _hash_otp(otp_code)
    if otp_hash != session["sms_otp_hash"]:
        session["updated_at"] = _now_iso()
        return {
            "verified": False,
            "message": "Invalid OTP",
            "attempts_remaining": attempts_remaining
        }
    
    session["sms_verified"] = True
    session["sms_otp_hash"] = None
    session["sms_otp_expires_at"] = None
    session["sms_otp_attempts"] = 0
    session["status"] = "sms_verified"
    session["updated_at"] = _now_iso()
    
    return {
        "verified": True,
        "message": "Mobile number verified successfully",
        "attempts_remaining": None
    }


def complete_onboarding(store: dict[str, Any], session_id: str) -> Optional[dict]:
    session = get_onboarding_session(store, session_id)
    if not session:
        return None
    
    if not session.get("email_verified"):
        return {"error": "Email must be verified"}
    
    if not session.get("sms_verified"):
        return {"error": "Mobile number must be verified"}
    
    required_fields = ["first_name", "last_name", "date_of_birth", "email", "mobile_number", 
                       "address_line_1", "city", "postal_code", "country"]
    for field in required_fields:
        if not session.get(field):
            return {"error": f"Missing required field: {field}"}
    
    if not _check_email_unique(store, session["email"]):
        return {"error": "Email already registered"}
    
    if not _check_mobile_unique(store, session["mobile_number"]):
        return {"error": "Mobile number already registered"}
    
    settings = _get_settings(store)
    customer_id_value = _generate_customer_id(store)
    
    now = _now_iso()
    profile_id = str(uuid.uuid4())
    profile_reference = str(uuid.uuid4())
    
    customer = {
        "id": profile_id,
        "customer_id": customer_id_value,
        "profile_reference": profile_reference,
        "first_name": session["first_name"],
        "last_name": session["last_name"],
        "date_of_birth": session["date_of_birth"],
        "email": session["email"],
        "mobile_number": session["mobile_number"],
        "address_line_1": session["address_line_1"],
        "city": session["city"],
        "postal_code": session["postal_code"],
        "country": session["country"],
        "status": "Active",
        "email_verified": True,
        "sms_verified": True,
        "id_generation_method": settings["id_generation_method"],
        "welcome_email_sent": True,
        "welcome_sms_sent": True,
        "onboarded_at": now,
        "created_at": now,
        "updated_at": now
    }
    
    store[_CUSTOMERS][profile_id] = customer
    
    session["status"] = "completed"
    session["updated_at"] = now
    
    print(f"[DEBUG] Welcome email sent to {customer['email']}")
    print(f"[DEBUG] Welcome SMS sent to {customer['mobile_number']}")
    
    return customer


def list_customers(store: dict[str, Any], search: str = None, status: str = None,
                   country: str = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if 
                 search_lower in c.get("first_name", "").lower() or
                 search_lower in c.get("last_name", "").lower() or
                 search_lower in c.get("email", "").lower() or
                 search_lower in c.get("customer_id", "").lower()]
    
    if status:
        items = [c for c in items if c.get("status") == status]
    
    if country:
        items = [c for c in items if c.get("country") == country]
    
    reverse = (order == "desc")
    items.sort(key=lambda c: c.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS].get(customer_id)


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if not customer:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if value is not None:
            customer[field] = value
    
    customer["updated_at"] = _now_iso()
    return customer


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store[_CUSTOMERS]:
        return False
    del store[_CUSTOMERS][customer_id]
    return True


def resend_welcome_messages(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if not customer:
        return None
    
    if customer.get("status") == "Locked":
        return {"error": "Cannot send messages to locked account"}
    
    customer["welcome_email_sent"] = True
    customer["welcome_sms_sent"] = True
    customer["updated_at"] = _now_iso()
    
    print(f"[DEBUG] Welcome email resent to {customer['email']}")
    print(f"[DEBUG] Welcome SMS resent to {customer['mobile_number']}")
    
    return {
        "email_sent": True,
        "sms_sent": True,
        "message": "Welcome messages sent successfully"
    }


def get_settings(store: dict[str, Any]) -> dict:
    settings = _get_settings(store)
    return {
        "id": settings["id"],
        "id_generation_method": settings["id_generation_method"],
        "id_prefix": settings["id_prefix"],
        "sequential_start": settings.get("sequential_counter"),
        "otp_expiry_minutes": settings["otp_expiry_minutes"],
        "otp_max_attempts": settings["otp_max_attempts"],
        "otp_resend_cooldown_seconds": settings["otp_resend_cooldown_seconds"],
        "max_resends": settings.get("max_resends"),
        "account_lock_duration_minutes": settings["account_lock_duration_minutes"],
        "updated_at": settings.get("updated_at")
    }


def update_settings(store: dict[str, Any], data: SettingsUpdateRequest) -> dict:
    settings = _get_settings(store)
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if value is not None:
            settings[field] = value
    
    settings["updated_at"] = _now_iso()
    
    return get_settings(store)


def list_countries(store: dict[str, Any]) -> dict:
    items = list(store[_COUNTRIES].values())
    return {"items": items}


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[_SETTINGS]:
        return
    
    _create_default_settings(store)
    
    countries = [
        {"code": "US", "name": "United States"},
        {"code": "GB", "name": "United Kingdom"},
        {"code": "CA", "name": "Canada"},
        {"code": "AU", "name": "Australia"},
        {"code": "DE", "name": "Germany"},
        {"code": "FR", "name": "France"},
        {"code": "JP", "name": "Japan"},
        {"code": "IN", "name": "India"},
        {"code": "BR", "name": "Brazil"},
        {"code": "MX", "name": "Mexico"},
        {"code": "SG", "name": "Singapore"},
        {"code": "NZ", "name": "New Zealand"},
        {"code": "IE", "name": "Ireland"},
        {"code": "NL", "name": "Netherlands"},
        {"code": "SE", "name": "Sweden"},
    ]
    
    for country in countries:
        store[_COUNTRIES][country["code"]] = country
    
    now = _now_iso()
    
    sample_customers = [
        {
            "id": str(uuid.uuid4()),
            "customer_id": "10000001",
            "profile_reference": str(uuid.uuid4()),
            "first_name": "John",
            "last_name": "Smith",
            "date_of_birth": "1985-03-15",
            "email": "john.smith@example.com",
            "mobile_number": "+14155551234",
            "address_line_1": "123 Main Street",
            "city": "San Francisco",
            "postal_code": "94102",
            "country": "US",
            "status": "Active",
            "email_verified": True,
            "sms_verified": True,
            "id_generation_method": "sequential",
            "welcome_email_sent": True,
            "welcome_sms_sent": True,
            "onboarded_at": now,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "customer_id": "10000002",
            "profile_reference": str(uuid.uuid4()),
            "first_name": "Emma",
            "last_name": "Johnson",
            "date_of_birth": "1990-07-22",
            "email": "emma.johnson@example.com",
            "mobile_number": "+442071234567",
            "address_line_1": "45 Oxford Street",
            "city": "London",
            "postal_code": "W1D 1BS",
            "country": "GB",
            "status": "Active",
            "email_verified": True,
            "sms_verified": True,
            "id_generation_method": "sequential",
            "welcome_email_sent": True,
            "welcome_sms_sent": True,
            "onboarded_at": now,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "customer_id": "10000003",
            "profile_reference": str(uuid.uuid4()),
            "first_name": "Michael",
            "last_name": "Brown",
            "date_of_birth": "1978-11-08",
            "email": "michael.brown@example.com",
            "mobile_number": "+14165559876",
            "address_line_1": "789 King Street West",
            "city": "Toronto",
            "postal_code": "M5V 1N4",
            "country": "CA",
            "status": "Active",
            "email_verified": True,
            "sms_verified": True,
            "id_generation_method": "sequential",
            "welcome_email_sent": True,
            "welcome_sms_sent": True,
            "onboarded_at": now,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "customer_id": "10000004",
            "profile_reference": str(uuid.uuid4()),
            "first_name": "Sarah",
            "last_name": "Wilson",
            "date_of_birth": "1995-04-30",
            "email": "sarah.wilson@example.com",
            "mobile_number": "+61412345678",
            "address_line_1": "22 George Street",
            "city": "Sydney",
            "postal_code": "2000",
            "country": "AU",
            "status": "Inactive",
            "email_verified": True,
            "sms_verified": True,
            "id_generation_method": "sequential",
            "welcome_email_sent": True,
            "welcome_sms_sent": True,
            "onboarded_at": now,
            "created_at": now,
            "updated_at": now
        },
    ]
    
    for customer in sample_customers:
        store[_CUSTOMERS][customer["id"]] = customer
    
    settings = store[_SETTINGS][DEFAULT_SETTINGS_ID]
    settings["sequential_counter"] = 10000005