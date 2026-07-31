import uuid
import secrets
import hashlib
from datetime import datetime, timedelta, timezone as tz
from typing import Any, Optional
from zoneinfo import ZoneInfo, available_timezones

from src.schemas import (
    ClientCreateRequest,
    ClientUpdateRequest,
    ConvertRequest,
    BatchConvertRequest,
)
from src.database import get_store

_CLIENTS = "clients"
_AUDIT_LOGS = "audit_logs"

# Rate limits per tier
TIER_RATE_LIMITS = {
    "free": 1000,
    "standard": 10000,
    "premium": 100000,
}

# DST-aware timezones (common ones)
DST_TIMEZONES = {
    "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
    "America/Toronto", "America/Vancouver", "Europe/London", "Europe/Paris",
    "Europe/Berlin", "Europe/Rome", "Europe/Madrid", "Europe/Amsterdam",
    "Australia/Sydney", "Australia/Melbourne", "Pacific/Auckland",
}


def _hash_secret(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


def _generate_secret() -> str:
    return secrets.token_hex(32)


def _format_utc_offset(offset_seconds: int) -> str:
    sign = "+" if offset_seconds >= 0 else "-"
    total_minutes = abs(offset_seconds) // 60
    hours = total_minutes // 60
    minutes = total_minutes % 60
    return f"{sign}{hours:02d}:{minutes:02d}"


def _get_timezone_info(tz_name: str) -> Optional[dict]:
    try:
        zone = ZoneInfo(tz_name)
        now = datetime.now(zone)
        offset = now.utcoffset()
        offset_seconds = int(offset.total_seconds()) if offset else 0
        
        # Determine DST status
        dst = now.dst()
        is_dst = dst is not None and dst.total_seconds() > 0
        has_dst = tz_name in DST_TIMEZONES
        
        # Get region from timezone name
        parts = tz_name.split("/")
        region = parts[0] if len(parts) > 1 else "UTC"
        
        return {
            "name": tz_name,
            "region": region,
            "utc_offset": _format_utc_offset(offset_seconds),
            "utc_offset_seconds": offset_seconds,
            "has_dst": has_dst,
            "is_dst_active": is_dst,
            "current_time": now.isoformat(),
            "abbreviation": now.strftime("%Z") or None,
        }
    except Exception:
        return None


# Client Management
def create_client(store: dict[str, Any], data: ClientCreateRequest) -> Optional[dict]:
    # Check for duplicate name
    for client in store[_CLIENTS].values():
        if client["name"] == data.name:
            return None
    
    client_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client_secret = _generate_secret()
    
    client = {
        "id": client_id,
        "name": data.name,
        "description": data.description,
        "client_secret_hash": _hash_secret(client_secret),
        "tier": data.tier,
        "status": "active",
        "scopes": data.scopes if data.scopes else ["time:read", "time:convert"],
        "rate_limit": TIER_RATE_LIMITS.get(data.tier, 1000),
        "requests_today": 0,
        "contact_email": data.contact_email,
        "last_used_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_CLIENTS][client_id] = client
    
    # Create audit log
    create_audit_log(
        store,
        client_id=client_id,
        action="client_created",
        status="success",
        ip_address="127.0.0.1",
    )
    
    return {
        "id": client_id,
        "name": client["name"],
        "client_secret": client_secret,
        "tier": client["tier"],
        "status": client["status"],
        "scopes": client["scopes"],
        "rate_limit": client["rate_limit"],
        "created_at": client["created_at"],
    }


def get_clients(
    store: dict[str, Any],
    search: str = None,
    tier: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_CLIENTS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by tier
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "tier":
        tier_order = {"free": 0, "standard": 1, "premium": 2}
        items.sort(key=lambda i: tier_order.get(i.get("tier"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store[_CLIENTS].get(client_id)


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[Any]:
    client = store[_CLIENTS].get(client_id)
    if not client:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data and update_data["name"] != client["name"]:
        for c in store[_CLIENTS].values():
            if c["id"] != client_id and c["name"] == update_data["name"]:
                return "duplicate"
    
    for field, value in update_data.items():
        client[field] = value
    
    # Recalculate rate_limit if tier changes
    if "tier" in update_data:
        client["rate_limit"] = TIER_RATE_LIMITS.get(client["tier"], 1000)
    
    client["updated_at"] = datetime.utcnow()
    
    # Create audit log
    create_audit_log(
        store,
        client_id=client_id,
        action="client_updated",
        status="success",
        ip_address="127.0.0.1",
        request_details=update_data,
    )
    
    return client


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store[_CLIENTS]:
        return False
    
    # Set client_id to None for related audit logs
    for log in store[_AUDIT_LOGS].values():
        if log.get("client_id") == client_id:
            log["client_id"] = None
            log["client_name"] = None
    
    del store[_CLIENTS][client_id]
    
    # Create audit log (with no client_id since client is deleted)
    create_audit_log(
        store,
        client_id=None,
        action="client_deleted",
        status="success",
        ip_address="127.0.0.1",
        request_details={"deleted_client_id": client_id},
    )
    
    return True


def regenerate_client_secret(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store[_CLIENTS].get(client_id)
    if not client:
        return None
    
    new_secret = _generate_secret()
    client["client_secret_hash"] = _hash_secret(new_secret)
    client["updated_at"] = datetime.utcnow()
    
    regenerated_at = datetime.utcnow()
    
    # Create audit log
    create_audit_log(
        store,
        client_id=client_id,
        action="token_revoked",
        status="success",
        ip_address="127.0.0.1",
        request_details={"action": "secret_regenerated"},
    )
    
    return {
        "client_id": client_id,
        "client_secret": new_secret,
        "regenerated_at": regenerated_at,
    }


# Time Zone Operations
def convert_timezone(data: ConvertRequest) -> Any:
    try:
        source_tz = ZoneInfo(data.source_timezone)
    except Exception:
        return f"Invalid source timezone: {data.source_timezone}"
    
    try:
        target_tz = ZoneInfo(data.target_timezone)
    except Exception:
        return f"Invalid target timezone: {data.target_timezone}"
    
    try:
        # Parse the datetime string
        dt_str = data.datetime
        if dt_str.endswith("Z"):
            dt_str = dt_str[:-1] + "+00:00"
        
        # Try parsing with timezone info first
        try:
            source_dt = datetime.fromisoformat(dt_str)
            if source_dt.tzinfo is None:
                source_dt = source_dt.replace(tzinfo=source_tz)
            else:
                source_dt = source_dt.astimezone(source_tz)
        except Exception:
            # Parse without timezone and apply source timezone
            dt_str_clean = dt_str.split("+")[0].split("-")[0] if "T" in dt_str else dt_str
            if "T" in data.datetime:
                parts = data.datetime.split("T")
                dt_str_clean = parts[0] + "T" + parts[1].split("+")[0].split("-")[0].split("Z")[0]
            source_dt = datetime.fromisoformat(dt_str_clean).replace(tzinfo=source_tz)
    except Exception as e:
        return f"Invalid datetime format: {str(e)}"
    
    # Convert to target timezone
    target_dt = source_dt.astimezone(target_tz)
    
    # Get UTC offsets
    source_offset = source_dt.utcoffset()
    target_offset = target_dt.utcoffset()
    
    source_offset_seconds = int(source_offset.total_seconds()) if source_offset else 0
    target_offset_seconds = int(target_offset.total_seconds()) if target_offset else 0
    
    # Check DST
    source_dst = source_dt.dst()
    target_dst = target_dt.dst()
    
    is_dst_source = source_dst is not None and source_dst.total_seconds() > 0
    is_dst_target = target_dst is not None and target_dst.total_seconds() > 0
    
    return {
        "source_datetime": source_dt.isoformat(),
        "source_timezone": data.source_timezone,
        "target_datetime": target_dt.isoformat(),
        "target_timezone": data.target_timezone,
        "utc_offset_source": _format_utc_offset(source_offset_seconds),
        "utc_offset_target": _format_utc_offset(target_offset_seconds),
        "is_dst_source": is_dst_source,
        "is_dst_target": is_dst_target,
    }


def convert_timezone_batch(data: BatchConvertRequest) -> dict:
    results = []
    successful = 0
    failed = 0
    
    for idx, conversion in enumerate(data.conversions):
        result = convert_timezone(conversion)
        if isinstance(result, str):
            results.append({
                "index": idx,
                "success": False,
                "result": None,
                "error": result,
            })
            failed += 1
        else:
            results.append({
                "index": idx,
                "success": True,
                "result": result,
                "error": None,
            })
            successful += 1
    
    return {
        "results": results,
        "total": len(data.conversions),
        "successful": successful,
        "failed": failed,
    }


def list_timezones(search: str = None, region: str = None) -> dict:
    all_zones = sorted(available_timezones())
    timezones = []
    
    for tz_name in all_zones:
        # Skip non-standard timezones
        if tz_name.startswith("SystemV/") or tz_name.startswith("Etc/"):
            continue
        
        # Get region
        parts = tz_name.split("/")
        tz_region = parts[0] if len(parts) > 1 else "UTC"
        
        # Filter by region
        if region and tz_region != region:
            continue
        
        # Filter by search
        if search and search.lower() not in tz_name.lower():
            continue
        
        info = _get_timezone_info(tz_name)
        if info:
            timezones.append({
                "name": info["name"],
                "region": info["region"],
                "utc_offset": info["utc_offset"],
                "has_dst": info["has_dst"],
            })
    
    return {
        "timezones": timezones,
        "total": len(timezones),
    }


def get_timezone_detail(tz_name: str) -> Optional[dict]:
    info = _get_timezone_info(tz_name)
    if not info:
        return None
    
    result = {
        "name": info["name"],
        "region": info["region"],
        "utc_offset": info["utc_offset"],
        "utc_offset_seconds": info["utc_offset_seconds"],
        "has_dst": info["has_dst"],
        "dst_offset": "+01:00" if info["has_dst"] else None,
        "dst_start": None,
        "dst_end": None,
        "current_time": info["current_time"],
        "is_dst_active": info["is_dst_active"],
        "abbreviation": info["abbreviation"],
    }
    
    return result


def get_current_time(timezone_name: str) -> Optional[dict]:
    try:
        zone = ZoneInfo(timezone_name)
        now = datetime.now(zone)
        
        offset = now.utcoffset()
        offset_seconds = int(offset.total_seconds()) if offset else 0
        
        dst = now.dst()
        is_dst = dst is not None and dst.total_seconds() > 0
        
        return {
            "timezone": timezone_name,
            "datetime": now.isoformat(),
            "utc_offset": _format_utc_offset(offset_seconds),
            "is_dst": is_dst,
            "unix_timestamp": int(now.timestamp()),
            "day_of_week": now.strftime("%A"),
            "week_number": now.isocalendar()[1],
        }
    except Exception:
        return None


# Audit Log Management
def create_audit_log(
    store: dict[str, Any],
    client_id: Optional[str],
    action: str,
    status: str,
    ip_address: str,
    user_agent: str = None,
    request_details: dict = None,
    response_time_ms: int = None,
    error_message: str = None,
) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get client name if client exists
    client_name = None
    if client_id and client_id in store[_CLIENTS]:
        client_name = store[_CLIENTS][client_id].get("name")
    
    log = {
        "id": log_id,
        "client_id": client_id,
        "client_name": client_name,
        "action": action,
        "status": status,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "request_details": request_details,
        "response_time_ms": response_time_ms,
        "error_message": error_message,
        "timestamp": now,
    }
    store[_AUDIT_LOGS][log_id] = log
    return log


def get_audit_logs(
    store: dict[str, Any],
    client_id: str = None,
    action: str = None,
    status: str = None,
    from_date: str = None,
    to_date: str = None,
    sort_by: str = "timestamp",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_AUDIT_LOGS].values())
    
    # Filter by client_id
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    # Filter by action
    if action:
        items = [i for i in items if i.get("action") == action]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if from_date:
        try:
            from_dt = datetime.fromisoformat(from_date.replace("Z", "+00:00"))
            items = [i for i in items if i.get("timestamp") and i["timestamp"] >= from_dt.replace(tzinfo=None)]
        except Exception:
            pass
    
    if to_date:
        try:
            to_dt = datetime.fromisoformat(to_date.replace("Z", "+00:00"))
            items = [i for i in items if i.get("timestamp") and i["timestamp"] <= to_dt.replace(tzinfo=None)]
        except Exception:
            pass
    
    # Sort
    reverse = order == "desc"
    if sort_by == "action":
        items.sort(key=lambda i: i.get("action", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    log = store[_AUDIT_LOGS].get(log_id)
    if not log:
        return None
    
    # Refresh client name
    if log.get("client_id") and log["client_id"] in store[_CLIENTS]:
        log["client_name"] = store[_CLIENTS][log["client_id"]].get("name")
    
    return log


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_CLIENTS]:
        return
    
    # Create sample clients
    client1_data = ClientCreateRequest(
        name="Acme Corporation",
        description="Enterprise time zone conversion service",
        tier="premium",
        scopes=["time:read", "time:convert", "admin:manage"],
        contact_email="api@acme.com",
    )
    create_client(store, client1_data)
    
    client2_data = ClientCreateRequest(
        name="Travel App Pro",
        description="Mobile travel application",
        tier="standard",
        scopes=["time:read", "time:convert"],
        contact_email="dev@travelapppro.com",
    )
    create_client(store, client2_data)
    
    client3_data = ClientCreateRequest(
        name="Free Tier Demo",
        description="Demo application for testing",
        tier="free",
        scopes=["time:read"],
        contact_email="demo@example.com",
    )
    create_client(store, client3_data)
    
    client4_data = ClientCreateRequest(
        name="Global Scheduler",
        description="Enterprise scheduling platform",
        tier="premium",
        scopes=["time:read", "time:convert"],
        contact_email="tech@globalscheduler.io",
    )
    create_client(store, client4_data)
    
    # Create some additional audit logs for conversions
    client_ids = list(store[_CLIENTS].keys())
    if client_ids:
        create_audit_log(
            store,
            client_id=client_ids[0],
            action="conversion",
            status="success",
            ip_address="192.168.1.100",
            user_agent="Mozilla/5.0",
            request_details={"source": "America/New_York", "target": "Europe/London"},
            response_time_ms=45,
        )
        
        create_audit_log(
            store,
            client_id=client_ids[1],
            action="batch_conversion",
            status="success",
            ip_address="10.0.0.50",
            user_agent="TravelApp/2.0",
            request_details={"count": 25},
            response_time_ms=120,
        )
        
        create_audit_log(
            store,
            client_id=client_ids[0],
            action="token_issued",
            status="success",
            ip_address="192.168.1.100",
            response_time_ms=15,
        )