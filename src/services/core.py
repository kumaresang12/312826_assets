import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from fastapi.responses import Response
from src.schemas import UserRequest, SettingRequest, ReportRequest
from src.database import get_store

# Collection constants
USERS_COLLECTION = "users"
SETTINGS_COLLECTION = "settings"
REPORTS_COLLECTION = "reports"

# User management functions
def create_user(store: dict[str, Any], data: UserRequest) -> dict:
    # Check for email uniqueness
    existing_users = list(store[USERS_COLLECTION].values())
    if any(user.get("email", "").lower() == data.email.lower() for user in existing_users):
        raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    return record

def get_users(store: dict[str, Any], search: str = None, role: str = None, status: str = None, 
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items 
            if search_lower in item.get("first_name", "").lower() or
               search_lower in item.get("last_name", "").lower() or
               search_lower in item.get("email", "").lower()
        ]
    
    # Role filter
    if role:
        items = [item for item in items if item.get("role") == role]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "users": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserRequest) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    # Check email uniqueness if email is being changed
    if data.email.lower() != record.get("email", "").lower():
        existing_users = list(store[USERS_COLLECTION].values())
        if any(user.get("email", "").lower() == data.email.lower() for user in existing_users if user["id"] != user_id):
            raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    del store[USERS_COLLECTION][user_id]
    return True

# Settings management functions
def get_settings(store: dict[str, Any], category: str = None) -> list:
    items = list(store[SETTINGS_COLLECTION].values())
    
    if category:
        items = [item for item in items if item.get("category") == category]
    
    # Mask sensitive values
    for item in items:
        if item.get("is_sensitive"):
            item["value"] = "***MASKED***"
    
    return items

def update_setting(store: dict[str, Any], key: str, data: SettingRequest) -> Optional[dict]:
    record = store[SETTINGS_COLLECTION].get(key)
    if not record:
        return None
    
    record["value"] = data.value
    record["updated_at"] = datetime.utcnow()
    return record

# Dashboard metrics function
def get_dashboard_metrics(store: dict[str, Any], period: str = "30d") -> dict:
    users = list(store[USERS_COLLECTION].values())
    reports = list(store[REPORTS_COLLECTION].values())
    
    total_users = len(users)
    active_users = len([u for u in users if u.get("status") == "active"])
    total_reports = len(reports)
    
    # Mock system uptime based on period
    uptime_map = {"1d": 99.9, "7d": 99.5, "30d": 99.2, "90d": 98.8}
    system_uptime = uptime_map.get(period, 99.0)
    
    # Mock storage usage
    storage_used_gb = round(random.uniform(45.2, 128.7), 2)
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "total_reports": total_reports,
        "system_uptime": system_uptime,
        "storage_used_gb": storage_used_gb,
        "period": period
    }

# Report management functions
def get_reports(store: dict[str, Any], category: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[REPORTS_COLLECTION].values())
    
    if category:
        items = [item for item in items if item.get("category") == category]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "reports": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def generate_report(store: dict[str, Any], data: ReportRequest) -> dict:
    # Validate date range
    if data.date_range_end < data.date_range_start:
        raise HTTPException(status_code=422, detail="End date must be >= start date")
    
    # Check max 1 year span
    if (data.date_range_end - data.date_range_start).days > 365:
        raise HTTPException(status_code=422, detail="Date range cannot exceed 1 year")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "file_size_bytes": None,
        "row_count": None,
        "created_at": now,
        "updated_at": now,
    }
    store[REPORTS_COLLECTION][record_id] = record
    return record

def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    return store[REPORTS_COLLECTION].get(report_id)

def delete_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store[REPORTS_COLLECTION]:
        return False
    del store[REPORTS_COLLECTION][report_id]
    return True

def download_report(store: dict[str, Any], report_id: str, format: str) -> Response:
    report = store[REPORTS_COLLECTION].get(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    if report.get("status") != "completed":
        raise HTTPException(status_code=404, detail="Report not ready for download")
    
    # Mock file content
    content_map = {
        "csv": "Name,Email,Role\nJohn Doe,john@example.com,admin\n",
        "pdf": b"Mock PDF content",
        "xlsx": b"Mock Excel content"
    }
    
    content = content_map.get(format, content_map["csv"])
    filename = f"report_{report_id}.{format}"
    
    return Response(
        content=content,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        users_data = [
            {
                "email": "admin@company.com",
                "first_name": "System",
                "last_name": "Administrator",
                "role": "admin",
                "status": "active",
                "department": "IT",
                "phone": "+1-555-0101"
            },
            {
                "email": "john.doe@company.com", 
                "first_name": "John",
                "last_name": "Doe",
                "role": "user",
                "status": "active",
                "department": "Sales",
                "phone": "+1-555-0102"
            },
            {
                "email": "jane.smith@company.com",
                "first_name": "Jane", 
                "last_name": "Smith",
                "role": "user",
                "status": "active",
                "department": "Marketing",
                "phone": "+1-555-0103"
            },
            {
                "email": "viewer@company.com",
                "first_name": "Read",
                "last_name": "Only",
                "role": "viewer",
                "status": "active",
                "department": "Operations",
                "phone": None
            }
        ]
        
        for user_data in users_data:
            user_req = UserRequest(**user_data)
            create_user(store, user_req)
    
    # Seed settings
    if not store[SETTINGS_COLLECTION]:
        settings_data = [
            {
                "key": "system_name",
                "value": "Enterprise Portal",
                "category": "system",
                "description": "Display name for the system",
                "is_sensitive": False
            },
            {
                "key": "session_timeout",
                "value": "3600",
                "category": "security", 
                "description": "Session timeout in seconds",
                "is_sensitive": False
            },
            {
                "key": "email_notifications",
                "value": "enabled",
                "category": "notifications",
                "description": "Enable email notifications",
                "is_sensitive": False
            },
            {
                "key": "api_key",
                "value": "sk_live_abc123def456",
                "category": "integrations",
                "description": "External API key",
                "is_sensitive": True
            }
        ]
        
        for setting_data in settings_data:
            setting_data["updated_at"] = datetime.utcnow()
            store[SETTINGS_COLLECTION][setting_data["key"]] = setting_data
    
    # Seed reports
    if not store[REPORTS_COLLECTION]:
        today = date.today()
        reports_data = [
            {
                "name": "User Activity Report",
                "category": "user",
                "date_range_start": today - timedelta(days=30),
                "date_range_end": today,
                "filters": {"department": "Sales"},
                "status": "completed",
                "file_size_bytes": 1024000,
                "row_count": 250
            },
            {
                "name": "System Performance Report", 
                "category": "system",
                "date_range_start": today - timedelta(days=7),
                "date_range_end": today,
                "filters": None,
                "status": "completed",
                "file_size_bytes": 512000,
                "row_count": 168
            },
            {
                "name": "Security Audit Report",
                "category": "security",
                "date_range_start": today - timedelta(days=90),
                "date_range_end": today,
                "filters": {"severity": "high"},
                "status": "processing",
                "file_size_bytes": None,
                "row_count": None
            }
        ]
        
        for report_data in reports_data:
            report_req = ReportRequest(
                name=report_data["name"],
                category=report_data["category"],
                date_range_start=report_data["date_range_start"],
                date_range_end=report_data["date_range_end"],
                filters=report_data["filters"]
            )
            report = generate_report(store, report_req)
            # Update with additional fields
            report.update({
                "status": report_data["status"],
                "file_size_bytes": report_data["file_size_bytes"],
                "row_count": report_data["row_count"]
            })