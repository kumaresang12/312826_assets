import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    FeatureCreate, FeatureUpdate,
    QualityMetricCreate, QualityMetricUpdate
)


# Phase functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> Optional[dict]:
    # Check if phase_number already exists
    for phase in store["phases"].values():
        if phase["phase_number"] == data.phase_number:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["phases"][record_id] = record
    return _enrich_phase(store, record)


def list_phases(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "phase_number",
    order: str = "asc"
) -> list[dict]:
    items = list(store["phases"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["phase_number", "progress_percent"]:
                return 0
            return ""
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    return [_enrich_phase(store, item) for item in items]


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    record = store["phases"].get(phase_id)
    if record:
        return _enrich_phase(store, record)
    return None


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    record = store["phases"].get(phase_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_phase(store, record)


def delete_phase(store: dict[str, Any], phase_id: str) -> bool:
    if phase_id not in store["phases"]:
        return False
    
    # Cascade delete features
    features_to_delete = [
        fid for fid, f in store["features"].items() 
        if f.get("phase_id") == phase_id
    ]
    for fid in features_to_delete:
        del store["features"][fid]
    
    # Cascade delete quality metrics
    metrics_to_delete = [
        mid for mid, m in store["quality_metrics"].items() 
        if m.get("phase_id") == phase_id
    ]
    for mid in metrics_to_delete:
        del store["quality_metrics"][mid]
    
    del store["phases"][phase_id]
    return True


def _enrich_phase(store: dict[str, Any], phase: dict) -> dict:
    feature_count = sum(
        1 for f in store["features"].values() 
        if f.get("phase_id") == phase["id"]
    )
    return {**phase, "feature_count": feature_count}


# Feature functions
def create_feature(store: dict[str, Any], data: FeatureCreate) -> Optional[dict]:
    # Verify phase exists
    if data.phase_id not in store["phases"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "test_coverage": 0,
        "rollout_percent": 0,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["features"][record_id] = record
    return _enrich_feature(store, record)


def list_features(
    store: dict[str, Any],
    search: Optional[str] = None,
    phase_id: Optional[str] = None,
    status: Optional[str] = None,
    complexity: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["features"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["test_coverage"]:
                return 0
            return ""
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_feature(store, item) for item in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_feature(store: dict[str, Any], feature_id: str) -> Optional[dict]:
    record = store["features"].get(feature_id)
    if record:
        return _enrich_feature(store, record)
    return None


def update_feature(store: dict[str, Any], feature_id: str, data: FeatureUpdate) -> Optional[Any]:
    record = store["features"].get(feature_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If phase_id is being changed, verify new phase exists
    if "phase_id" in update_data and update_data["phase_id"] not in store["phases"]:
        return "phase_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_feature(store, record)


def delete_feature(store: dict[str, Any], feature_id: str) -> bool:
    if feature_id not in store["features"]:
        return False
    del store["features"][feature_id]
    return True


def _enrich_feature(store: dict[str, Any], feature: dict) -> dict:
    phase = store["phases"].get(feature.get("phase_id"), {})
    phase_name = phase.get("name", "Unknown")
    return {**feature, "phase_name": phase_name}


# Quality Metric functions
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> Optional[dict]:
    # Verify phase exists
    if data.phase_id not in store["phases"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["quality_metrics"][record_id] = record
    return _enrich_quality_metric(store, record)


def list_quality_metrics(
    store: dict[str, Any],
    phase_id: Optional[str] = None,
    recorded_after: Optional[date] = None,
    recorded_before: Optional[date] = None,
    sort_by: str = "recorded_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["quality_metrics"].values())
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if recorded_after:
        items = [i for i in items if i.get("recorded_date") and i["recorded_date"] >= recorded_after]
    
    if recorded_before:
        items = [i for i in items if i.get("recorded_date") and i["recorded_date"] <= recorded_before]
    
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["lighthouse_score", "test_coverage", "accessibility_score"]:
                return 0
            return date.min
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_quality_metric(store, item) for item in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    record = store["quality_metrics"].get(metric_id)
    if record:
        return _enrich_quality_metric(store, record)
    return None


def update_quality_metric(store: dict[str, Any], metric_id: str, data: QualityMetricUpdate) -> Optional[Any]:
    record = store["quality_metrics"].get(metric_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If phase_id is being changed, verify new phase exists
    if "phase_id" in update_data and update_data["phase_id"] not in store["phases"]:
        return "phase_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_quality_metric(store, record)


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store["quality_metrics"]:
        return False
    del store["quality_metrics"][metric_id]
    return True


def _enrich_quality_metric(store: dict[str, Any], metric: dict) -> dict:
    phase = store["phases"].get(metric.get("phase_id"), {})
    phase_name = phase.get("name", "Unknown")
    return {**metric, "phase_name": phase_name}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    phases = list(store["phases"].values())
    features = list(store["features"].values())
    quality_metrics = list(store["quality_metrics"].values())
    
    total_phases = len(phases)
    completed_phases = sum(1 for p in phases if p.get("status") == "completed")
    
    # Find current phase (first in_progress)
    current_phase = None
    for p in phases:
        if p.get("status") == "in_progress":
            current_phase = p.get("name")
            break
    
    total_features = len(features)
    features_completed = sum(1 for f in features if f.get("status") == "completed")
    features_in_progress = sum(1 for f in features if f.get("status") == "in_progress")
    features_pending = sum(1 for f in features if f.get("status") == "pending")
    
    # Calculate overall progress
    if total_features > 0:
        overall_progress_percent = round((features_completed / total_features) * 100)
    else:
        overall_progress_percent = 0
    
    # Get most recent quality metric
    current_test_coverage = None
    current_lighthouse_score = None
    current_accessibility_score = None
    
    if quality_metrics:
        sorted_metrics = sorted(
            quality_metrics,
            key=lambda m: m.get("recorded_date") or date.min,
            reverse=True
        )
        latest = sorted_metrics[0]
        current_test_coverage = latest.get("test_coverage")
        current_lighthouse_score = latest.get("lighthouse_score")
        current_accessibility_score = latest.get("accessibility_score")
    
    return {
        "total_phases": total_phases,
        "completed_phases": completed_phases,
        "current_phase": current_phase,
        "total_features": total_features,
        "features_completed": features_completed,
        "features_in_progress": features_in_progress,
        "features_pending": features_pending,
        "overall_progress_percent": overall_progress_percent,
        "current_test_coverage": current_test_coverage,
        "current_lighthouse_score": current_lighthouse_score,
        "current_accessibility_score": current_accessibility_score,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["phases"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create phases
    phase1_data = PhaseCreate(
        phase_number=0,
        name="Foundation & Setup",
        description="Set up React infrastructure, build tools, and shared components",
        duration_weeks=4,
        traffic_percent=0,
        target_test_coverage=80,
        target_lighthouse_score=90,
        target_accessibility_percent=95,
        start_date=today - timedelta(days=60),
        status="completed"
    )
    phase1 = create_phase(store, phase1_data)
    if phase1:
        store["phases"][phase1["id"]]["progress_percent"] = 100
    
    phase2_data = PhaseCreate(
        phase_number=1,
        name="Core Components Migration",
        description="Migrate navigation, header, footer, and core UI components",
        duration_weeks=6,
        traffic_percent=10,
        target_test_coverage=85,
        target_lighthouse_score=92,
        target_accessibility_percent=98,
        start_date=today - timedelta(days=32),
        status="in_progress"
    )
    phase2 = create_phase(store, phase2_data)
    if phase2:
        store["phases"][phase2["id"]]["progress_percent"] = 60
    
    phase3_data = PhaseCreate(
        phase_number=2,
        name="Feature Pages Migration",
        description="Migrate main feature pages and their associated components",
        duration_weeks=8,
        traffic_percent=50,
        target_test_coverage=90,
        target_lighthouse_score=95,
        target_accessibility_percent=100,
        start_date=today + timedelta(days=10),
        status="not_started"
    )
    phase3 = create_phase(store, phase3_data)
    
    phase4_data = PhaseCreate(
        phase_number=3,
        name="Full Rollout",
        description="Complete migration and full traffic switch to React",
        duration_weeks=4,
        traffic_percent=100,
        target_test_coverage=95,
        target_lighthouse_score=98,
        target_accessibility_percent=100,
        start_date=today + timedelta(days=66),
        status="not_started"
    )
    phase4 = create_phase(store, phase4_data)
    
    # Create features
    if phase1:
        feature1_data = FeatureCreate(
            name="React Build Configuration",
            description="Set up Webpack, Babel, and TypeScript configuration for React",
            phase_id=phase1["id"],
            complexity="medium",
            angular_components_count=0,
            estimated_hours=40,
            assigned_developer="John Smith",
            status="completed"
        )
        f1 = create_feature(store, feature1_data)
        if f1:
            store["features"][f1["id"]]["test_coverage"] = 85
            store["features"][f1["id"]]["rollout_percent"] = 100
            store["features"][f1["id"]]["actual_hours"] = 36
    
    if phase2:
        feature2_data = FeatureCreate(
            name="Navigation Component",
            description="Migrate main navigation bar from Angular to React with responsive design",
            phase_id=phase2["id"],
            complexity="high",
            angular_components_count=5,
            estimated_hours=60,
            assigned_developer="Sarah Johnson",
            status="completed"
        )
        f2 = create_feature(store, feature2_data)
        if f2:
            store["features"][f2["id"]]["test_coverage"] = 90
            store["features"][f2["id"]]["rollout_percent"] = 100
            store["features"][f2["id"]]["actual_hours"] = 55
        
        feature3_data = FeatureCreate(
            name="Footer Component",
            description="Migrate footer with dynamic links and social media integration",
            phase_id=phase2["id"],
            complexity="low",
            angular_components_count=2,
            estimated_hours=20,
            assigned_developer="Mike Wilson",
            status="in_progress"
        )
        f3 = create_feature(store, feature3_data)
        if f3:
            store["features"][f3["id"]]["test_coverage"] = 45
            store["features"][f3["id"]]["rollout_percent"] = 50
        
        feature4_data = FeatureCreate(
            name="Authentication Module",
            description="Migrate login, registration, and password recovery flows",
            phase_id=phase2["id"],
            complexity="high",
            angular_components_count=8,
            estimated_hours=80,
            assigned_developer="Emily Davis",
            status="pending"
        )
        create_feature(store, feature4_data)
    
    if phase3:
        feature5_data = FeatureCreate(
            name="Dashboard Page",
            description="Migrate main dashboard with charts and widgets",
            phase_id=phase3["id"],
            complexity="high",
            angular_components_count=15,
            estimated_hours=120,
            assigned_developer="Alex Chen",
            status="pending"
        )
        create_feature(store, feature5_data)
    
    # Create quality metrics
    if phase1:
        metric1_data = QualityMetricCreate(
            phase_id=phase1["id"],
            recorded_date=today - timedelta(days=45),
            test_coverage=75,
            lighthouse_score=88,
            accessibility_score=92,
            lcp_seconds=2.1,
            bundle_size_kb=450,
            build_time_seconds=120,
            critical_bugs=2,
            notes="Initial measurements after foundation setup"
        )
        create_quality_metric(store, metric1_data)
        
        metric2_data = QualityMetricCreate(
            phase_id=phase1["id"],
            recorded_date=today - timedelta(days=30),
            test_coverage=82,
            lighthouse_score=91,
            accessibility_score=96,
            lcp_seconds=1.8,
            bundle_size_kb=420,
            build_time_seconds=95,
            critical_bugs=0,
            notes="Foundation phase completed successfully"
        )
        create_quality_metric(store, metric2_data)
    
    if phase2:
        metric3_data = QualityMetricCreate(
            phase_id=phase2["id"],
            recorded_date=today - timedelta(days=15),
            test_coverage=78,
            lighthouse_score=89,
            accessibility_score=94,
            lcp_seconds=2.0,
            bundle_size_kb=480,
            build_time_seconds=110,
            critical_bugs=1,
            notes="Core components migration in progress"
        )
        create_quality_metric(store, metric3_data)
        
        metric4_data = QualityMetricCreate(
            phase_id=phase2["id"],
            recorded_date=today - timedelta(days=1),
            test_coverage=84,
            lighthouse_score=92,
            accessibility_score=97,
            lcp_seconds=1.7,
            bundle_size_kb=460,
            build_time_seconds=100,
            critical_bugs=0,
            notes="Good progress on navigation component"
        )
        create_quality_metric(store, metric4_data)