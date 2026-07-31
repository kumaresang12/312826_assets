import uuid
import hashlib
import json
import csv
import io
from datetime import datetime, timedelta
from typing import Any, Optional, List
from src.schemas import (
    LocationCreate,
    LocationUpdate,
    BulkImportRequest,
)
from src.database import get_store

# IANA timezone list (common timezones)
VALID_TIMEZONES = [
    "Africa/Abidjan", "Africa/Accra", "Africa/Addis_Ababa", "Africa/Algiers", "Africa/Cairo",
    "Africa/Casablanca", "Africa/Johannesburg", "Africa/Lagos", "Africa/Nairobi", "Africa/Tunis",
    "America/Anchorage", "America/Argentina/Buenos_Aires", "America/Bogota", "America/Caracas",
    "America/Chicago", "America/Denver", "America/Detroit", "America/Edmonton", "America/Halifax",
    "America/Havana", "America/Lima", "America/Los_Angeles", "America/Mexico_City", "America/New_York",
    "America/Panama", "America/Phoenix", "America/Santiago", "America/Sao_Paulo", "America/Toronto",
    "America/Vancouver", "Asia/Almaty", "Asia/Baghdad", "Asia/Baku", "Asia/Bangkok", "Asia/Beirut",
    "Asia/Colombo", "Asia/Dhaka", "Asia/Dubai", "Asia/Ho_Chi_Minh", "Asia/Hong_Kong", "Asia/Istanbul",
    "Asia/Jakarta", "Asia/Jerusalem", "Asia/Kabul", "Asia/Karachi", "Asia/Kathmandu", "Asia/Kolkata",
    "Asia/Kuala_Lumpur", "Asia/Kuwait", "Asia/Manila", "Asia/Mumbai", "Asia/Qatar", "Asia/Riyadh",
    "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore", "Asia/Taipei", "Asia/Tehran", "Asia/Tokyo",
    "Atlantic/Azores", "Atlantic/Canary", "Atlantic/Reykjavik", "Australia/Adelaide", "Australia/Brisbane",
    "Australia/Darwin", "Australia/Hobart", "Australia/Melbourne", "Australia/Perth", "Australia/Sydney",
    "Europe/Amsterdam", "Europe/Athens", "Europe/Belgrade", "Europe/Berlin", "Europe/Brussels",
    "Europe/Bucharest", "Europe/Budapest", "Europe/Copenhagen", "Europe/Dublin", "Europe/Helsinki",
    "Europe/Kiev", "Europe/Lisbon", "Europe/London", "Europe/Madrid", "Europe/Milan", "Europe/Moscow",
    "Europe/Oslo", "Europe/Paris", "Europe/Prague", "Europe/Rome", "Europe/Stockholm", "Europe/Vienna",
    "Europe/Warsaw", "Europe/Zurich", "Pacific/Auckland", "Pacific/Fiji", "Pacific/Guam",
    "Pacific/Honolulu", "Pacific/Midway", "Pacific/Noumea", "Pacific/Samoa", "Pacific/Tahiti",
    "UTC", "GMT",
]

# UTC offset mappings (simplified - in production would use pytz or zoneinfo)
TIMEZONE_OFFSETS = {
    "America/New_York": ("-05:00", True), "America/Los_Angeles": ("-08:00", True),
    "America/Chicago": ("-06:00", True), "America/Denver": ("-07:00", True),
    "America/Phoenix": ("-07:00", False), "America/Toronto": ("-05:00", True),
    "America/Vancouver": ("-08:00", True), "America/Mexico_City": ("-06:00", True),
    "America/Sao_Paulo": ("-03:00", True), "America/Buenos_Aires": ("-03:00", False),
    "America/Argentina/Buenos_Aires": ("-03:00", False),
    "Europe/London": ("+00:00", True), "Europe/Paris": ("+01:00", True),
    "Europe/Berlin": ("+01:00", True), "Europe/Amsterdam": ("+01:00", True),
    "Europe/Rome": ("+01:00", True), "Europe/Madrid": ("+01:00", True),
    "Europe/Moscow": ("+03:00", False), "Europe/Istanbul": ("+03:00", False),
    "Asia/Dubai": ("+04:00", False), "Asia/Kolkata": ("+05:30", False),
    "Asia/Mumbai": ("+05:30", False), "Asia/Singapore": ("+08:00", False),
    "Asia/Hong_Kong": ("+08:00", False), "Asia/Shanghai": ("+08:00", False),
    "Asia/Tokyo": ("+09:00", False), "Asia/Seoul": ("+09:00", False),
    "Australia/Sydney": ("+11:00", True), "Australia/Melbourne": ("+11:00", True),
    "Pacific/Auckland": ("+13:00", True), "Pacific/Honolulu": ("-10:00", False),
    "UTC": ("+00:00", False), "GMT": ("+00:00", False),
}

# Default offset for unknown timezones
DEFAULT_OFFSET = ("+00:00", False)

# Admin password hash (password: "admin123")
ADMIN_PASSWORD_HASH = hashlib.sha256("admin123".encode()).hexdigest()

_LOCATIONS = "locations"
_AUDIT_LOGS = "audit_logs"
_SESSIONS = "admin_sessions"
_LOGIN_ATTEMPTS = "login_attempts"


def validate_timezone(tz: str) -> bool:
    return tz in VALID_TIMEZONES


def get_utc_offset(tz: str) -> str:
    offset_data = TIMEZONE_OFFSETS.get(tz, DEFAULT_OFFSET)
    return offset_data[0]


def is_dst_active(tz: str) -> bool:
    offset_data = TIMEZONE_OFFSETS.get(tz, DEFAULT_OFFSET)
    return offset_data[1]


def _enrich_location(location: dict) -> dict:
    tz = location.get("timezone", "UTC")
    return {
        **location,
        "utc_offset": get_utc_offset(tz),
        "is_dst": is_dst_active(tz),
    }


def _check_duplicate_location(store: dict[str, Any], city: str, timezone: str, exclude_id: Optional[str] = None) -> bool:
    for loc_id, loc in store[_LOCATIONS].items():
        if loc_id == exclude_id:
            continue
        if loc["city"].lower() == city.lower() and loc["timezone"] == timezone:
            return True
    return False


def create_location(store: dict[str, Any], data: LocationCreate, ip_address: str) -> Optional[dict]:
    if not validate_timezone(data.timezone):
        return None
    
    if _check_duplicate_location(store, data.city, data.timezone):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_LOCATIONS][record_id] = record
    
    create_audit_log(store, "create", "location", data.city, ip_address, f"Created location: {data.city} ({data.timezone})")
    
    return _enrich_location(record)


def get_location(store: dict[str, Any], location_id: str) -> Optional[dict]:
    record = store[_LOCATIONS].get(location_id)
    if record:
        return _enrich_location(record)
    return None


def get_locations(
    store: dict[str, Any],
    search: Optional[str] = None,
    sort_by: str = "city",
    order: str = "asc",
) -> dict:
    items = list(store[_LOCATIONS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("city", "").lower()
            or search_lower in i.get("timezone", "").lower()
        ]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    enriched_items = [_enrich_location(i) for i in items]
    
    return {
        "items": enriched_items,
        "total": len(enriched_items),
    }


def update_location(
    store: dict[str, Any],
    location_id: str,
    data: LocationUpdate,
    ip_address: str,
) -> Optional[Any]:
    record = store[_LOCATIONS].get(location_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_timezone = update_data.get("timezone", record["timezone"])
    if "timezone" in update_data and not validate_timezone(new_timezone):
        return "invalid"
    
    new_city = update_data.get("city", record["city"])
    if _check_duplicate_location(store, new_city, new_timezone, exclude_id=location_id):
        return "invalid"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "update", "location", record["city"], ip_address, f"Updated location: {record['city']}")
    
    return _enrich_location(record)


def delete_location(store: dict[str, Any], location_id: str, ip_address: str) -> bool:
    record = store[_LOCATIONS].get(location_id)
    if not record:
        return False
    
    city_name = record["city"]
    del store[_LOCATIONS][location_id]
    
    create_audit_log(store, "delete", "location", city_name, ip_address, f"Deleted location: {city_name}")
    
    return True


def get_timezones(search: Optional[str] = None) -> dict:
    timezones = VALID_TIMEZONES.copy()
    
    if search:
        search_lower = search.lower()
        timezones = [tz for tz in timezones if search_lower in tz.lower()]
    
    return {"timezones": timezones}


def _parse_import_data(data: BulkImportRequest) -> Optional[List[dict]]:
    try:
        if data.format == "json":
            parsed = json.loads(data.data)
            if isinstance(parsed, list):
                return parsed
            return None
        elif data.format == "csv":
            reader = csv.DictReader(io.StringIO(data.data))
            return list(reader)
    except (json.JSONDecodeError, csv.Error):
        return None
    return None


def validate_import(store: dict[str, Any], data: BulkImportRequest) -> Optional[dict]:
    parsed = _parse_import_data(data)
    if parsed is None:
        return None
    
    errors = []
    valid_items = []
    
    for idx, row in enumerate(parsed, start=1):
        city = row.get("city", "").strip()
        timezone = row.get("timezone", "").strip()
        label = row.get("label", "").strip() if row.get("label") else None
        
        row_errors = []
        
        if not city or len(city) < 2:
            row_errors.append({"row": idx, "field": "city", "message": "City is required and must be at least 2 characters"})
        elif len(city) > 50:
            row_errors.append({"row": idx, "field": "city", "message": "City must be 50 characters or less"})
        
        if not timezone:
            row_errors.append({"row": idx, "field": "timezone", "message": "Timezone is required"})
        elif not validate_timezone(timezone):
            row_errors.append({"row": idx, "field": "timezone", "message": f"Invalid IANA timezone: {timezone}"})
        
        if city and timezone and not row_errors:
            if _check_duplicate_location(store, city, timezone):
                row_errors.append({"row": idx, "field": "city", "message": f"Duplicate location: {city} ({timezone})"})
        
        if row_errors:
            errors.extend(row_errors)
        else:
            valid_items.append(LocationCreate(city=city, timezone=timezone, label=label))
    
    return {
        "valid": len(errors) == 0,
        "total_rows": len(parsed),
        "valid_rows": len(valid_items),
        "invalid_rows": len(parsed) - len(valid_items),
        "preview": [item.model_dump() for item in valid_items[:10]],
        "errors": errors,
    }


def bulk_import_locations(store: dict[str, Any], data: BulkImportRequest, ip_address: str) -> Optional[dict]:
    validation = validate_import(store, data)
    if validation is None:
        return None
    
    imported_count = 0
    skipped_count = 0
    errors = []
    
    parsed = _parse_import_data(data)
    if parsed is None:
        return None
    
    for idx, row in enumerate(parsed, start=1):
        city = row.get("city", "").strip()
        timezone = row.get("timezone", "").strip()
        label = row.get("label", "").strip() if row.get("label") else None
        
        if not city or len(city) < 2 or len(city) > 50:
            errors.append({"row": idx, "message": "Invalid city"})
            skipped_count += 1
            continue
        
        if not timezone or not validate_timezone(timezone):
            errors.append({"row": idx, "message": "Invalid timezone"})
            skipped_count += 1
            continue
        
        if _check_duplicate_location(store, city, timezone):
            skipped_count += 1
            continue
        
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        record = {
            "id": record_id,
            "city": city,
            "timezone": timezone,
            "label": label,
            "created_at": now,
            "updated_at": now,
        }
        store[_LOCATIONS][record_id] = record
        imported_count += 1
    
    create_audit_log(
        store, "bulk_import", "location", None, ip_address,
        f"Bulk imported {imported_count} locations, skipped {skipped_count}"
    )
    
    return {
        "imported_count": imported_count,
        "skipped_count": skipped_count,
        "errors": errors,
    }


def create_audit_log(
    store: dict[str, Any],
    action_type: str,
    entity_type: str,
    entity_name: Optional[str],
    ip_address: str,
    details: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "action_type": action_type,
        "entity_type": entity_type,
        "entity_name": entity_name,
        "ip_address": ip_address,
        "details": details,
        "created_at": now,
    }
    store[_AUDIT_LOGS][record_id] = record
    
    logs = list(store[_AUDIT_LOGS].values())
    if len(logs) > 100:
        logs.sort(key=lambda x: x["created_at"], reverse=True)
        to_remove = logs[50:]
        for log in to_remove:
            del store[_AUDIT_LOGS][log["id"]]
    
    return record


def get_audit_logs(store: dict[str, Any], limit: int = 50) -> dict:
    items = list(store[_AUDIT_LOGS].values())
    items.sort(key=lambda x: x["created_at"], reverse=True)
    limited = items[:limit]
    
    return {
        "items": limited,
        "total": len(limited),
    }


def check_rate_limit(store: dict[str, Any], ip_address: str) -> bool:
    cutoff = datetime.utcnow() - timedelta(minutes=15)
    failed_attempts = 0
    
    for attempt in store[_LOGIN_ATTEMPTS].values():
        if (
            attempt["ip_address"] == ip_address
            and not attempt["success"]
            and attempt["attempted_at"] > cutoff
        ):
            failed_attempts += 1
    
    return failed_attempts < 3


def _record_login_attempt(store: dict[str, Any], ip_address: str, success: bool) -> None:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "ip_address": ip_address,
        "attempted_at": datetime.utcnow(),
        "success": success,
    }
    store[_LOGIN_ATTEMPTS][record_id] = record
    
    cutoff = datetime.utcnow() - timedelta(hours=1)
    to_remove = [
        aid for aid, a in store[_LOGIN_ATTEMPTS].items()
        if a["attempted_at"] < cutoff
    ]
    for aid in to_remove:
        del store[_LOGIN_ATTEMPTS][aid]


def admin_login(store: dict[str, Any], password: str, ip_address: str) -> Optional[dict]:
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    if password_hash != ADMIN_PASSWORD_HASH:
        _record_login_attempt(store, ip_address, False)
        return None
    
    _record_login_attempt(store, ip_address, True)
    
    session_token = str(uuid.uuid4())
    expires_at = datetime.utcnow() + timedelta(minutes=30)
    
    session = {
        "id": str(uuid.uuid4()),
        "session_token": session_token,
        "ip_address": ip_address,
        "expires_at": expires_at,
        "created_at": datetime.utcnow(),
    }
    store[_SESSIONS][session["id"]] = session
    
    create_audit_log(store, "login", "admin", None, ip_address, "Admin logged in")
    
    return {"session_token": session_token, "expires_at": expires_at}


def admin_logout(store: dict[str, Any], session_token: str, ip_address: str) -> None:
    to_remove = None
    for sid, session in store[_SESSIONS].items():
        if session["session_token"] == session_token:
            to_remove = sid
            break
    
    if to_remove:
        del store[_SESSIONS][to_remove]
    
    create_audit_log(store, "logout", "admin", None, ip_address, "Admin logged out")


def get_admin_session(store: dict[str, Any], session_token: Optional[str]) -> Optional[dict]:
    if not session_token:
        return None
    
    now = datetime.utcnow()
    
    for session in store[_SESSIONS].values():
        if session["session_token"] == session_token:
            if session["expires_at"] > now:
                return {
                    "authenticated": True,
                    "expires_at": session["expires_at"],
                }
            break
    
    return {"authenticated": False, "expires_at": None}


def cleanup_old_sessions(store: dict[str, Any]) -> None:
    now = datetime.utcnow()
    to_remove = [
        sid for sid, session in store[_SESSIONS].items()
        if session["expires_at"] < now
    ]
    for sid in to_remove:
        del store[_SESSIONS][sid]


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_LOCATIONS]:
        return
    
    sample_locations = [
        {"city": "New York", "timezone": "America/New_York", "label": "HQ"},
        {"city": "London", "timezone": "Europe/London", "label": "EMEA Office"},
        {"city": "Tokyo", "timezone": "Asia/Tokyo", "label": "APAC Office"},
        {"city": "Sydney", "timezone": "Australia/Sydney", "label": "Australia Office"},
        {"city": "Berlin", "timezone": "Europe/Berlin", "label": "Engineering"},
    ]
    
    for loc_data in sample_locations:
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        record = {
            "id": record_id,
            "city": loc_data["city"],
            "timezone": loc_data["timezone"],
            "label": loc_data["label"],
            "created_at": now,
            "updated_at": now,
        }
        store[_LOCATIONS][record_id] = record