import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import RegistrationCreate, RegistrationUpdate

_REGISTRATIONS = "registrations"
_AUDIT_LOGS = "audit_logs"


def _normalize_email(email: str) -> str:
    """Normalize email for case-insensitive comparison."""
    return email.lower().strip()


def _normalize_phone(phone: str) -> str:
    """Normalize phone by stripping leading + for comparison."""
    return phone.lstrip("+").strip()


def _create_audit_log(
    store: dict[str, Any],
    registration_id: Optional[str],
    action: str,
    changes: Optional[dict] = None,
    ip_address: str = "unknown",
    user_agent: str = "unknown",
) -> dict:
    """Create an audit log entry."""
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log_entry = {
        "id": log_id,
        "registration_id": registration_id,
        "action": action,
        "changes": changes,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "created_at": now,
    }
    store[_AUDIT_LOGS][log_id] = log_entry
    return log_entry


def _is_email_taken(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is already in use (case-insensitive)."""
    normalized = _normalize_email(email)
    for reg_id, reg in store[_REGISTRATIONS].items():
        if exclude_id and reg_id == exclude_id:
            continue
        if _normalize_email(reg.get("email", "")) == normalized:
            return True
    return False


def _is_phone_taken(store: dict[str, Any], phone: str, exclude_id: Optional[str] = None) -> bool:
    """Check if phone is already in use."""
    normalized = _normalize_phone(phone)
    for reg_id, reg in store[_REGISTRATIONS].items():
        if exclude_id and reg_id == exclude_id:
            continue
        if _normalize_phone(reg.get("phone", "")) == normalized:
            return True
    return False


def create_registration(
    store: dict[str, Any],
    data: RegistrationCreate,
    ip_address: str = "unknown",
    user_agent: str = "unknown",
) -> dict:
    """Create a new registration."""
    # Check email uniqueness
    if _is_email_taken(store, data.email):
        return {"error": "Email address is already registered"}
    
    # Check phone uniqueness
    if _is_phone_taken(store, data.phone):
        return {"error": "Phone number is already registered"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "consent_given": data.consent_given,
        "status": "pending",
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_REGISTRATIONS][record_id] = record
    
    # Create audit log
    _create_audit_log(
        store,
        registration_id=record_id,
        action="created",
        changes={"data": data.model_dump(mode="json")},
        ip_address=ip_address,
        user_agent=user_agent,
    )
    
    return record


def get_registration(store: dict[str, Any], registration_id: str) -> Optional[dict]:
    """Get a single registration by ID."""
    return store[_REGISTRATIONS].get(registration_id)


def get_registrations(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    consent_given: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of registrations with filters."""
    items = list(store[_REGISTRATIONS].values())
    
    # Search filter (name or email)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Consent filter
    if consent_given is not None:
        items = [i for i in items if i.get("consent_given") == consent_given]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_registration(
    store: dict[str, Any],
    registration_id: str,
    data: RegistrationUpdate,
    ip_address: str = "unknown",
    user_agent: str = "unknown",
) -> Optional[dict]:
    """Update an existing registration."""
    record = store[_REGISTRATIONS].get(registration_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Email cannot be changed after creation
    if "email" in update_data:
        return {"error": "Email cannot be changed after registration"}
    
    # Check phone uniqueness if being changed
    if "phone" in update_data and update_data["phone"] != record.get("phone"):
        if _is_phone_taken(store, update_data["phone"], exclude_id=registration_id):
            return {"error": "Phone number is already registered"}
    
    # Record changes for audit
    changes = {"before": {}, "after": {}}
    for field, value in update_data.items():
        if record.get(field) != value:
            changes["before"][field] = record.get(field)
            changes["after"][field] = value
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Create audit log if there were changes
    if changes["before"]:
        _create_audit_log(
            store,
            registration_id=registration_id,
            action="updated",
            changes=changes,
            ip_address=ip_address,
            user_agent=user_agent,
        )
    
    return record


def delete_registration(
    store: dict[str, Any],
    registration_id: str,
    ip_address: str = "unknown",
    user_agent: str = "unknown",
) -> bool:
    """Delete a registration (GDPR right to erasure)."""
    if registration_id not in store[_REGISTRATIONS]:
        return False
    
    # Create audit log before deletion
    _create_audit_log(
        store,
        registration_id=None,  # Set to null as record is being deleted
        action="deleted",
        changes={"deleted_registration_id": registration_id},
        ip_address=ip_address,
        user_agent=user_agent,
    )
    
    # Update any existing audit logs to set registration_id to null
    for log in store[_AUDIT_LOGS].values():
        if log.get("registration_id") == registration_id:
            log["registration_id"] = None
    
    del store[_REGISTRATIONS][registration_id]
    return True


def check_email_availability(store: dict[str, Any], email: str) -> dict:
    """Check if email is available for registration."""
    normalized = _normalize_email(email)
    available = not _is_email_taken(store, email)
    return {"available": available, "email": normalized}


def check_phone_availability(store: dict[str, Any], phone: str) -> dict:
    """Check if phone is available for registration."""
    normalized = phone.strip()
    available = not _is_phone_taken(store, phone)
    return {"available": available, "phone": normalized}


def verify_registration(
    store: dict[str, Any],
    registration_id: str,
    ip_address: str = "unknown",
    user_agent: str = "unknown",
) -> Optional[dict]:
    """Mark a registration as verified."""
    record = store[_REGISTRATIONS].get(registration_id)
    if not record:
        return None
    
    if record.get("status") == "verified":
        return {"error": "Registration is already verified"}
    
    old_status = record.get("status")
    record["status"] = "verified"
    record["rejection_reason"] = None
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(
        store,
        registration_id=registration_id,
        action="verified",
        changes={"before": {"status": old_status}, "after": {"status": "verified"}},
        ip_address=ip_address,
        user_agent=user_agent,
    )
    
    return record


def reject_registration(
    store: dict[str, Any],
    registration_id: str,
    reason: str,
    ip_address: str = "unknown",
    user_agent: str = "unknown",
) -> Optional[dict]:
    """Mark a registration as rejected."""
    record = store[_REGISTRATIONS].get(registration_id)
    if not record:
        return None
    
    if record.get("status") == "rejected":
        return {"error": "Registration is already rejected"}
    
    old_status = record.get("status")
    record["status"] = "rejected"
    record["rejection_reason"] = reason
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(
        store,
        registration_id=registration_id,
        action="rejected",
        changes={
            "before": {"status": old_status, "rejection_reason": None},
            "after": {"status": "rejected", "rejection_reason": reason},
        },
        ip_address=ip_address,
        user_agent=user_agent,
    )
    
    return record


def get_audit_logs(
    store: dict[str, Any],
    registration_id: Optional[str] = None,
    action: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of audit logs with filters."""
    items = list(store[_AUDIT_LOGS].values())
    
    # Filter by registration_id
    if registration_id:
        items = [i for i in items if i.get("registration_id") == registration_id]
    
    # Filter by action
    if action:
        items = [i for i in items if i.get("action") == action]
    
    # Filter by date range
    if from_date:
        from_datetime = datetime.combine(from_date, datetime.min.time())
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_datetime]
    
    if to_date:
        to_datetime = datetime.combine(to_date, datetime.max.time())
        items = [i for i in items if i.get("created_at") and i["created_at"] <= to_datetime]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    items = list(store[_REGISTRATIONS].values())
    total = len(items)
    
    pending_count = sum(1 for i in items if i.get("status") == "pending")
    verified_count = sum(1 for i in items if i.get("status") == "verified")
    rejected_count = sum(1 for i in items if i.get("status") == "rejected")
    
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    
    week_start = today - timedelta(days=today.weekday())
    week_start_datetime = datetime.combine(week_start, datetime.min.time())
    
    registrations_today = sum(
        1 for i in items
        if i.get("created_at") and i["created_at"] >= today_start
    )
    
    registrations_this_week = sum(
        1 for i in items
        if i.get("created_at") and i["created_at"] >= week_start_datetime
    )
    
    return {
        "total_registrations": total,
        "pending_count": pending_count,
        "verified_count": verified_count,
        "rejected_count": rejected_count,
        "registrations_today": registrations_today,
        "registrations_this_week": registrations_this_week,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[_REGISTRATIONS]:
        return  # Already seeded
    
    # Create sample registrations
    sample_registrations = [
        RegistrationCreate(
            name="John Smith",
            email="john.smith@example.com",
            phone="+14155551234",
            date_of_birth=date(1990, 5, 15),
            consent_given=True,
        ),
        RegistrationCreate(
            name="Emily Johnson",
            email="emily.johnson@example.com",
            phone="+14155552345",
            date_of_birth=date(1985, 8, 22),
            consent_given=True,
        ),
        RegistrationCreate(
            name="Michael Brown",
            email="michael.brown@example.com",
            phone="+14155553456",
            date_of_birth=date(1995, 3, 10),
            consent_given=True,
        ),
        RegistrationCreate(
            name="Sarah Davis",
            email="sarah.davis@example.com",
            phone="+14155554567",
            date_of_birth=date(1988, 11, 28),
            consent_given=True,
        ),
        RegistrationCreate(
            name="Robert Wilson",
            email="robert.wilson@example.com",
            phone="+14155555678",
            date_of_birth=date(1992, 7, 4),
            consent_given=True,
        ),
    ]
    
    for i, reg_data in enumerate(sample_registrations):
        result = create_registration(store, reg_data, "127.0.0.1", "Seed Script")
        
        # Verify the second registration
        if i == 1 and "id" in result:
            verify_registration(store, result["id"], "127.0.0.1", "Seed Script")
        
        # Reject the fourth registration
        if i == 3 and "id" in result:
            reject_registration(
                store,
                result["id"],
                "Incomplete documentation provided",
                "127.0.0.1",
                "Seed Script",
            )