import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    FeatureCreate, FeatureUpdate,
    DefectCreate, DefectUpdate
)
from src.database import get_store

# Collection keys
WAVES_COLLECTION = "waves"
FEATURES_COLLECTION = "features"
DEFECTS_COLLECTION = "defects"

# Counters for sequential codes
_feature_counter = 0
_defect_counter = 0


def _next_feature_code(store: dict[str, Any]) -> str:
    global _feature_counter
    _feature_counter += 1
    return f"FTR-{_feature_counter:03d}"


def _next_defect_code(store: dict[str, Any]) -> str:
    global _defect_counter
    _defect_counter += 1
    return f"DEF-{_defect_counter:03d}"


def _get_feature_count(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for f in store[FEATURES_COLLECTION].values() if f.get("wave_id") == wave_id)


def _get_defect_count(store: dict[str, Any], feature_id: str) -> int:
    return sum(1 for d in store[DEFECTS_COLLECTION].values() if d.get("feature_id") == feature_id)


def _get_wave_name(store: dict[str, Any], wave_id: str) -> str:
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave["name"] if wave else ""


def _get_feature_name(store: dict[str, Any], feature_id: str) -> str:
    feature = store[FEATURES_COLLECTION].get(feature_id)
    return feature["name"] if feature else ""


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate wave_number is unique
    for wave in store[WAVES_COLLECTION].values():
        if wave["wave_number"] == data.wave_number:
            return {"error": f"Wave number {data.wave_number} already exists", "status_code": 400}
    
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "end_date must be >= start_date", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "wave_number": data.wave_number,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "target_traffic_percentage": data.target_traffic_percentage,
        "status": data.status or "planned",
        "progress_percentage": 0,
        "feature_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    return record


def list_waves(store: dict[str, Any], status: str = None, sort_by: str = "wave_number", order: str = "asc") -> list:
    items = list(store[WAVES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add computed feature_count
    for item in items:
        item["feature_count"] = _get_feature_count(store, item["id"])
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["wave_number", "progress_percentage", "target_traffic_percentage"]:
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    elif sort_by in ["start_date", "end_date"]:
        items.sort(key=lambda i: i.get(sort_by) or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, "") or "", reverse=reverse)
    
    return items


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if record:
        record["feature_count"] = _get_feature_count(store, wave_id)
    return record


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate end_date >= start_date if either is being updated
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end < new_start:
        return {"error": "end_date must be >= start_date", "status_code": 400}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["feature_count"] = _get_feature_count(store, wave_id)
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    if wave_id not in store[WAVES_COLLECTION]:
        return None
    
    # Check for existing features
    feature_count = _get_feature_count(store, wave_id)
    if feature_count > 0:
        return {"error": f"Cannot delete wave: {feature_count} features are associated with it", "status_code": 400}
    
    del store[WAVES_COLLECTION][wave_id]
    return {}


# Feature functions
def create_feature(store: dict[str, Any], data: FeatureCreate) -> dict:
    # Validate wave_id exists
    if data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": f"Wave {data.wave_id} not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    feature_code = _next_feature_code(store)
    
    record = {
        "id": record_id,
        "feature_code": feature_code,
        "name": data.name,
        "description": data.description,
        "wave_id": data.wave_id,
        "wave_name": _get_wave_name(store, data.wave_id),
        "priority": data.priority,
        "status": "pending",
        "angular_component": data.angular_component,
        "react_component": data.react_component,
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "assigned_to": data.assigned_to,
        "test_coverage": 0,
        "defect_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[FEATURES_COLLECTION][record_id] = record
    return record


def list_features(
    store: dict[str, Any],
    wave_id: str = None,
    status: str = None,
    priority: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[FEATURES_COLLECTION].values())
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Search in name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Add computed fields
    for item in items:
        item["wave_name"] = _get_wave_name(store, item["wave_id"])
        item["defect_count"] = _get_defect_count(store, item["id"])
    
    # Sort
    reverse = (order == "desc")
    priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"pending": 0, "in_progress": 1, "testing": 2, "completed": 3, "blocked": 4}
    
    if sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority", ""), 99), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: status_order.get(i.get("status", ""), 99), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "") or "").lower(), reverse=reverse)
    
    # Paginate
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


def get_feature(store: dict[str, Any], feature_id: str) -> Optional[dict]:
    record = store[FEATURES_COLLECTION].get(feature_id)
    if record:
        record["wave_name"] = _get_wave_name(store, record["wave_id"])
        record["defect_count"] = _get_defect_count(store, feature_id)
    return record


def update_feature(store: dict[str, Any], feature_id: str, data: FeatureUpdate) -> Optional[dict]:
    record = store[FEATURES_COLLECTION].get(feature_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate wave_id if being updated
    if "wave_id" in update_data and update_data["wave_id"] not in store[WAVES_COLLECTION]:
        return {"error": f"Wave {update_data['wave_id']} not found", "status_code": 404}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["wave_name"] = _get_wave_name(store, record["wave_id"])
    record["defect_count"] = _get_defect_count(store, feature_id)
    return record


def delete_feature(store: dict[str, Any], feature_id: str) -> Optional[dict]:
    if feature_id not in store[FEATURES_COLLECTION]:
        return None
    
    # Check for existing defects
    defect_count = _get_defect_count(store, feature_id)
    if defect_count > 0:
        return {"error": f"Cannot delete feature: {defect_count} defects are associated with it", "status_code": 400}
    
    del store[FEATURES_COLLECTION][feature_id]
    return {}


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    # Validate feature_id exists
    if data.feature_id not in store[FEATURES_COLLECTION]:
        return {"error": f"Feature {data.feature_id} not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_code = _next_defect_code(store)
    
    record = {
        "id": record_id,
        "defect_code": defect_code,
        "title": data.title,
        "description": data.description,
        "feature_id": data.feature_id,
        "feature_name": _get_feature_name(store, data.feature_id),
        "severity": data.severity,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": data.assigned_to,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS_COLLECTION][record_id] = record
    return record


def list_defects(
    store: dict[str, Any],
    feature_id: str = None,
    severity: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DEFECTS_COLLECTION].values())
    
    # Filter by feature_id
    if feature_id:
        items = [i for i in items if i.get("feature_id") == feature_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Add computed fields
    for item in items:
        item["feature_name"] = _get_feature_name(store, item["feature_id"])
    
    # Sort
    reverse = (order == "desc")
    severity_order = {"critical": 0, "major": 1, "minor": 2, "trivial": 3}
    status_order = {"open": 0, "in_progress": 1, "resolved": 2, "closed": 3}
    
    if sort_by == "severity":
        items.sort(key=lambda i: severity_order.get(i.get("severity", ""), 99), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: status_order.get(i.get("status", ""), 99), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "") or "").lower(), reverse=reverse)
    
    # Paginate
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


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if record:
        record["feature_name"] = _get_feature_name(store, record["feature_id"])
    return record


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate feature_id if being updated
    if "feature_id" in update_data and update_data["feature_id"] not in store[FEATURES_COLLECTION]:
        return {"error": f"Feature {update_data['feature_id']} not found", "status_code": 404}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["feature_name"] = _get_feature_name(store, record["feature_id"])
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    if defect_id not in store[DEFECTS_COLLECTION]:
        return None
    
    del store[DEFECTS_COLLECTION][defect_id]
    return {}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store[WAVES_COLLECTION].values())
    features = list(store[FEATURES_COLLECTION].values())
    defects = list(store[DEFECTS_COLLECTION].values())
    
    # Total counts
    total_waves = len(waves)
    total_features = len(features)
    total_defects = len(defects)
    
    # Active wave (first wave with status='in_progress')
    active_wave = None
    current_traffic_percentage = 0
    for wave in waves:
        if wave.get("status") == "in_progress":
            active_wave = {
                "id": wave["id"],
                "name": wave["name"],
                "progress_percentage": wave.get("progress_percentage", 0)
            }
            current_traffic_percentage = wave.get("target_traffic_percentage", 0)
            break
    
    # Feature status counts
    features_completed = sum(1 for f in features if f.get("status") == "completed")
    features_in_progress = sum(1 for f in features if f.get("status") == "in_progress")
    features_blocked = sum(1 for f in features if f.get("status") == "blocked")
    
    # Defect counts
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")
    
    # Overall progress percentage (average of all wave progress)
    if total_waves > 0:
        overall_progress = sum(w.get("progress_percentage", 0) for w in waves) // total_waves
    else:
        overall_progress = 0
    
    return {
        "total_waves": total_waves,
        "active_wave": active_wave,
        "total_features": total_features,
        "features_completed": features_completed,
        "features_in_progress": features_in_progress,
        "features_blocked": features_blocked,
        "total_defects": total_defects,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "overall_progress_percentage": overall_progress,
        "current_traffic_percentage": current_traffic_percentage
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return  # Already seeded
    
    global _feature_counter, _defect_counter
    _feature_counter = 0
    _defect_counter = 0
    
    today = date.today()
    
    # Create waves
    wave1 = create_wave(store, WaveCreate(
        wave_number=1,
        name="Foundation Wave",
        description="Core infrastructure and shared components migration",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        target_traffic_percentage=10,
        status="completed"
    ))
    if "error" not in wave1:
        wave1["progress_percentage"] = 100
        wave1["updated_at"] = datetime.utcnow()
    
    wave2 = create_wave(store, WaveCreate(
        wave_number=2,
        name="User Management Wave",
        description="User authentication, profiles, and settings migration",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        target_traffic_percentage=25,
        status="in_progress"
    ))
    if "error" not in wave2:
        wave2["progress_percentage"] = 45
        wave2["updated_at"] = datetime.utcnow()
    
    wave3 = create_wave(store, WaveCreate(
        wave_number=3,
        name="Dashboard Wave",
        description="Analytics dashboards and reporting features",
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=90),
        target_traffic_percentage=50,
        status="planned"
    ))
    
    wave4 = create_wave(store, WaveCreate(
        wave_number=4,
        name="E-commerce Wave",
        description="Shopping cart, checkout, and payment integration",
        start_date=today + timedelta(days=90),
        end_date=today + timedelta(days=150),
        target_traffic_percentage=75,
        status="planned"
    ))
    
    # Create features for Wave 1
    if "error" not in wave1:
        wave1_id = wave1["id"]
        
        feature1 = create_feature(store, FeatureCreate(
            name="Navigation Component",
            description="Main navigation header with responsive menu",
            wave_id=wave1_id,
            priority="critical",
            angular_component="NavigationModule",
            react_component="Navigation.tsx",
            estimated_hours=40,
            assigned_to="Alice Chen"
        ))
        if "error" not in feature1:
            feature1["status"] = "completed"
            feature1["actual_hours"] = 38
            feature1["test_coverage"] = 95
            feature1["updated_at"] = datetime.utcnow()
        
        feature2 = create_feature(store, FeatureCreate(
            name="Theme Provider",
            description="Global theming and dark mode support",
            wave_id=wave1_id,
            priority="high",
            angular_component="ThemeService",
            react_component="ThemeProvider.tsx",
            estimated_hours=24,
            assigned_to="Bob Wilson"
        ))
        if "error" not in feature2:
            feature2["status"] = "completed"
            feature2["actual_hours"] = 28
            feature2["test_coverage"] = 88
            feature2["updated_at"] = datetime.utcnow()
    
    # Create features for Wave 2
    if "error" not in wave2:
        wave2_id = wave2["id"]
        
        feature3 = create_feature(store, FeatureCreate(
            name="Login Form",
            description="User authentication with OAuth support",
            wave_id=wave2_id,
            priority="critical",
            angular_component="LoginComponent",
            react_component="LoginForm.tsx",
            estimated_hours=32,
            assigned_to="Carol Davis"
        ))
        if "error" not in feature3:
            feature3["status"] = "completed"
            feature3["actual_hours"] = 30
            feature3["test_coverage"] = 92
            feature3["updated_at"] = datetime.utcnow()
        
        feature4 = create_feature(store, FeatureCreate(
            name="User Profile",
            description="Profile management and avatar upload",
            wave_id=wave2_id,
            priority="high",
            angular_component="ProfileComponent",
            react_component="UserProfile.tsx",
            estimated_hours=48,
            assigned_to="David Lee"
        ))
        if "error" not in feature4:
            feature4["status"] = "in_progress"
            feature4["actual_hours"] = 24
            feature4["test_coverage"] = 45
            feature4["updated_at"] = datetime.utcnow()
        
        feature5 = create_feature(store, FeatureCreate(
            name="Settings Panel",
            description="User preferences and notification settings",
            wave_id=wave2_id,
            priority="medium",
            angular_component="SettingsModule",
            react_component="SettingsPanel.tsx",
            estimated_hours=36,
            assigned_to="Eve Martinez"
        ))
        if "error" not in feature5:
            feature5["status"] = "pending"
            feature5["test_coverage"] = 0
            feature5["updated_at"] = datetime.utcnow()
    
    # Create features for Wave 3
    if "error" not in wave3:
        wave3_id = wave3["id"]
        
        create_feature(store, FeatureCreate(
            name="Analytics Dashboard",
            description="Real-time metrics and KPI visualization",
            wave_id=wave3_id,
            priority="critical",
            angular_component="AnalyticsModule",
            react_component="AnalyticsDashboard.tsx",
            estimated_hours=80
        ))
        
        create_feature(store, FeatureCreate(
            name="Report Generator",
            description="PDF and Excel report generation",
            wave_id=wave3_id,
            priority="high",
            angular_component="ReportService",
            react_component="ReportGenerator.tsx",
            estimated_hours=56
        ))
    
    # Create defects
    if "error" not in feature4:
        feature4_id = feature4["id"]
        
        defect1 = create_defect(store, DefectCreate(
            title="Avatar upload fails for large images",
            description="Images over 5MB cause upload timeout without proper error message",
            feature_id=feature4_id,
            severity="major",
            reported_by="QA Team",
            assigned_to="David Lee"
        ))
        if "error" not in defect1:
            defect1["status"] = "in_progress"
            defect1["updated_at"] = datetime.utcnow()
        
        create_defect(store, DefectCreate(
            title="Profile bio character count incorrect",
            description="Character counter shows wrong count for emojis",
            feature_id=feature4_id,
            severity="minor",
            reported_by="User Support"
        ))
    
    if "error" not in feature3:
        feature3_id = feature3["id"]
        
        defect3 = create_defect(store, DefectCreate(
            title="OAuth callback race condition",
            description="Occasionally redirects to wrong page after OAuth login",
            feature_id=feature3_id,
            severity="critical",
            reported_by="Security Team",
            assigned_to="Carol Davis"
        ))
        if "error" not in defect3:
            defect3["status"] = "resolved"
            defect3["resolution_notes"] = "Added proper state handling for OAuth flow"
            defect3["updated_at"] = datetime.utcnow()