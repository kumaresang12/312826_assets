"""Core business logic for Migration Tracker API."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    QualityReportCreate, QualityReportUpdate,
)

_WAVES = "waves"
_COMPONENTS = "components"
_QUALITY_REPORTS = "quality_reports"


# Helper functions
def _compute_component_count(store: dict[str, Any], wave_id: str) -> int:
    """Count components belonging to a wave."""
    return sum(1 for c in store[_COMPONENTS].values() if c.get("wave_id") == wave_id)


def _get_wave_name(store: dict[str, Any], wave_id: str) -> Optional[str]:
    """Get wave name by ID."""
    wave = store[_WAVES].get(wave_id)
    return wave.get("name") if wave else None


def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    """Get component name by ID."""
    component = store[_COMPONENTS].get(component_id)
    return component.get("name") if component else None


def _compute_meets_coverage_target(code_coverage: Optional[float]) -> bool:
    """Check if code coverage meets 85% target."""
    return code_coverage is not None and code_coverage >= 85.0


def _compute_meets_performance_target(performance_variance: Optional[float]) -> bool:
    """Check if performance variance is within ±10%."""
    return performance_variance is not None and -10.0 <= performance_variance <= 10.0


def _compute_passed_quality_gate(code_coverage: float, security_vulnerabilities: int, performance_score: Optional[float]) -> bool:
    """Check if quality gate passes: coverage >= 85%, zero vulnerabilities, performance >= 95%."""
    if code_coverage < 85.0:
        return False
    if security_vulnerabilities > 0:
        return False
    if performance_score is None or performance_score < 95.0:
        return False
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields to wave."""
    wave_copy = dict(wave)
    wave_copy["component_count"] = _compute_component_count(store, wave["id"])
    return wave_copy


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    """Add computed fields to component."""
    comp_copy = dict(component)
    comp_copy["wave_name"] = _get_wave_name(store, component["wave_id"])
    comp_copy["meets_coverage_target"] = _compute_meets_coverage_target(component.get("code_coverage"))
    comp_copy["meets_performance_target"] = _compute_meets_performance_target(component.get("performance_variance"))
    return comp_copy


def _enrich_quality_report(store: dict[str, Any], report: dict) -> dict:
    """Add computed fields to quality report."""
    report_copy = dict(report)
    report_copy["component_name"] = _get_component_name(store, report["component_id"])
    report_copy["passed_quality_gate"] = _compute_passed_quality_gate(
        report["code_coverage"],
        report["security_vulnerabilities"],
        report.get("performance_score")
    )
    return report_copy


# Wave CRUD
def create_wave(store: dict[str, Any], data: WaveCreate) -> Optional[dict]:
    """Create a new migration wave."""
    # Check for duplicate name
    for wave in store[_WAVES].values():
        if wave["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_end_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    return _enrich_wave(store, record)


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get a specific wave by ID."""
    wave = store[_WAVES].get(wave_id)
    if wave is None:
        return None
    return _enrich_wave(store, wave)


def get_waves(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List waves with filtering, sorting, and pagination."""
    items = list(store[_WAVES].values())
    
    # Filter by status
    if status:
        items = [w for w in items if w.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    enriched = [_enrich_wave(store, w) for w in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[Any]:
    """Update a wave."""
    wave = store[_WAVES].get(wave_id)
    if wave is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for w in store[_WAVES].values():
            if w["id"] != wave_id and w["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        wave[field] = value
    
    wave["updated_at"] = datetime.utcnow()
    return _enrich_wave(store, wave)


def delete_wave(store: dict[str, Any], wave_id: str) -> str:
    """Delete a wave."""
    if wave_id not in store[_WAVES]:
        return "not_found"
    
    # Check for existing components
    component_count = _compute_component_count(store, wave_id)
    if component_count > 0:
        return "has_components"
    
    del store[_WAVES][wave_id]
    return "deleted"


# Component CRUD
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    """Create a new component."""
    # Verify wave exists
    if data.wave_id not in store[_WAVES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "code_coverage": None,
        "performance_variance": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a specific component by ID."""
    component = store[_COMPONENTS].get(component_id)
    if component is None:
        return None
    return _enrich_component(store, component)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())
    
    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    # Filter by wave_id
    if wave_id:
        items = [c for c in items if c.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [c for c in items if c.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [c for c in items if c.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        if isinstance(val, (int, float)):
            return val
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    enriched = [_enrich_component(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    """Update a component."""
    component = store[_COMPONENTS].get(component_id)
    if component is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify wave exists if wave_id is being updated
    if "wave_id" in update_data:
        if update_data["wave_id"] not in store[_WAVES]:
            return "wave_not_found"
    
    for field, value in update_data.items():
        component[field] = value
    
    component["updated_at"] = datetime.utcnow()
    return _enrich_component(store, component)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade delete quality reports."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete quality reports
    reports_to_delete = [
        r_id for r_id, r in store[_QUALITY_REPORTS].items()
        if r.get("component_id") == component_id
    ]
    for r_id in reports_to_delete:
        del store[_QUALITY_REPORTS][r_id]
    
    del store[_COMPONENTS][component_id]
    return True


# Quality Report CRUD
def create_quality_report(store: dict[str, Any], data: QualityReportCreate) -> Optional[dict]:
    """Create a new quality report."""
    # Verify component exists
    if data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_REPORTS][record_id] = record
    return _enrich_quality_report(store, record)


def get_quality_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    """Get a specific quality report by ID."""
    report = store[_QUALITY_REPORTS].get(report_id)
    if report is None:
        return None
    return _enrich_quality_report(store, report)


def get_quality_reports(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    report_type: Optional[str] = None,
    passed_quality_gate: Optional[bool] = None,
    sort_by: str = "report_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List quality reports with filtering, sorting, and pagination."""
    items = list(store[_QUALITY_REPORTS].values())
    
    # Filter by component_id
    if component_id:
        items = [r for r in items if r.get("component_id") == component_id]
    
    # Filter by report_type
    if report_type:
        items = [r for r in items if r.get("report_type") == report_type]
    
    # Filter by passed_quality_gate
    if passed_quality_gate is not None:
        items = [
            r for r in items
            if _compute_passed_quality_gate(
                r["code_coverage"],
                r["security_vulnerabilities"],
                r.get("performance_score")
            ) == passed_quality_gate
        ]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        if isinstance(val, (int, float)):
            return val
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    enriched = [_enrich_quality_report(store, r) for r in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_quality_report(store: dict[str, Any], report_id: str, data: QualityReportUpdate) -> Optional[dict]:
    """Update a quality report."""
    report = store[_QUALITY_REPORTS].get(report_id)
    if report is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        report[field] = value
    
    report["updated_at"] = datetime.utcnow()
    return _enrich_quality_report(store, report)


def delete_quality_report(store: dict[str, Any], report_id: str) -> bool:
    """Delete a quality report."""
    if report_id not in store[_QUALITY_REPORTS]:
        return False
    del store[_QUALITY_REPORTS][report_id]
    return True


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    waves = list(store[_WAVES].values())
    components = list(store[_COMPONENTS].values())
    reports = list(store[_QUALITY_REPORTS].values())
    
    total_waves = len(waves)
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")
    
    total_components = len(components)
    components_deployed = sum(1 for c in components if c.get("status") == "deployed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    
    # Calculate average code coverage from components with coverage data
    coverages = [c.get("code_coverage") for c in components if c.get("code_coverage") is not None]
    average_code_coverage = sum(coverages) / len(coverages) if coverages else None
    
    components_meeting_coverage = sum(
        1 for c in components
        if _compute_meets_coverage_target(c.get("code_coverage"))
    )
    
    components_meeting_performance = sum(
        1 for c in components
        if _compute_meets_performance_target(c.get("performance_variance"))
    )
    
    total_security_vulnerabilities = sum(
        r.get("security_vulnerabilities", 0) for r in reports
    )
    
    return {
        "total_waves": total_waves,
        "waves_completed": waves_completed,
        "waves_in_progress": waves_in_progress,
        "total_components": total_components,
        "components_deployed": components_deployed,
        "components_in_progress": components_in_progress,
        "average_code_coverage": average_code_coverage,
        "components_meeting_coverage": components_meeting_coverage,
        "components_meeting_performance": components_meeting_performance,
        "total_security_vulnerabilities": total_security_vulnerabilities,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        name="Foundation Wave",
        description="Core infrastructure and utility libraries migration",
        phase="foundation",
        status="completed",
        start_date=today - timedelta(days=90),
        target_end_date=today - timedelta(days=30),
    )
    wave1 = create_wave(store, wave1_data)
    wave1_id = wave1["id"]
    
    # Update wave1 with actual_end_date
    update_wave(store, wave1_id, WaveUpdate(actual_end_date=today - timedelta(days=25)))
    
    wave2_data = WaveCreate(
        name="Core Services Wave",
        description="Database and networking services migration",
        phase="core_services",
        status="in_progress",
        start_date=today - timedelta(days=25),
        target_end_date=today + timedelta(days=30),
    )
    wave2 = create_wave(store, wave2_data)
    wave2_id = wave2["id"]
    
    wave3_data = WaveCreate(
        name="Business Logic Wave",
        description="Business rules and domain logic migration",
        phase="business_logic",
        status="planned",
        start_date=today + timedelta(days=35),
        target_end_date=today + timedelta(days=120),
    )
    wave3 = create_wave(store, wave3_data)
    wave3_id = wave3["id"]
    
    wave4_data = WaveCreate(
        name="Performance Optimization Wave",
        description="Performance tuning and optimization",
        phase="optimization",
        status="planned",
        start_date=today + timedelta(days=125),
        target_end_date=today + timedelta(days=180),
    )
    create_wave(store, wave4_data)
    
    # Create components for Wave 1 (completed)
    comp1_data = ComponentCreate(
        name="String Utilities",
        description="String manipulation and parsing utilities",
        wave_id=wave1_id,
        original_language="C++",
        target_language="Python",
        lines_of_code=2500,
        priority="high",
        status="deployed",
        assigned_team="Platform Team",
        repository_url="https://github.com/company/string-utils-py",
    )
    comp1 = create_component(store, comp1_data)
    comp1_id = comp1["id"]
    update_component(store, comp1_id, ComponentUpdate(code_coverage=92.5, performance_variance=3.2))
    
    comp2_data = ComponentCreate(
        name="Math Library",
        description="Mathematical operations and algorithms",
        wave_id=wave1_id,
        original_language="C++",
        target_language="Python",
        lines_of_code=4200,
        priority="critical",
        status="deployed",
        assigned_team="Core Team",
        repository_url="https://github.com/company/math-lib-py",
    )
    comp2 = create_component(store, comp2_data)
    comp2_id = comp2["id"]
    update_component(store, comp2_id, ComponentUpdate(code_coverage=88.7, performance_variance=-5.1))
    
    # Create components for Wave 2 (in progress)
    comp3_data = ComponentCreate(
        name="Database Connector",
        description="Database connection pooling and query management",
        wave_id=wave2_id,
        original_language="C++",
        target_language="Python",
        lines_of_code=8500,
        priority="critical",
        status="testing",
        assigned_team="Data Team",
        repository_url="https://github.com/company/db-connector-py",
    )
    comp3 = create_component(store, comp3_data)
    comp3_id = comp3["id"]
    update_component(store, comp3_id, ComponentUpdate(code_coverage=78.3, performance_variance=-8.7))
    
    comp4_data = ComponentCreate(
        name="Network Protocol Handler",
        description="TCP/UDP protocol handling and socket management",
        wave_id=wave2_id,
        original_language="C++",
        target_language="Python",
        lines_of_code=6200,
        priority="high",
        status="in_progress",
        assigned_team="Network Team",
    )
    comp4 = create_component(store, comp4_data)
    comp4_id = comp4["id"]
    update_component(store, comp4_id, ComponentUpdate(code_coverage=45.2))
    
    # Create component for Wave 3 (planned)
    comp5_data = ComponentCreate(
        name="Order Processing Engine",
        description="Core order processing and validation logic",
        wave_id=wave3_id,
        original_language="C++",
        target_language="Python",
        lines_of_code=12000,
        priority="critical",
        status="pending",
        assigned_team="Business Team",
    )
    create_component(store, comp5_data)
    
    # Create quality reports
    report1_data = QualityReportCreate(
        component_id=comp1_id,
        report_date=today - timedelta(days=30),
        report_type="final",
        code_coverage=92.5,
        tests_passed=450,
        tests_failed=5,
        security_vulnerabilities=0,
        performance_score=97.8,
        notes="Final validation complete. Ready for production deployment.",
    )
    create_quality_report(store, report1_data)
    
    report2_data = QualityReportCreate(
        component_id=comp2_id,
        report_date=today - timedelta(days=28),
        report_type="final",
        code_coverage=88.7,
        tests_passed=680,
        tests_failed=12,
        security_vulnerabilities=0,
        performance_score=96.2,
        notes="All critical paths tested. Minor edge cases documented.",
    )
    create_quality_report(store, report2_data)
    
    report3_data = QualityReportCreate(
        component_id=comp3_id,
        report_date=today - timedelta(days=7),
        report_type="weekly",
        code_coverage=78.3,
        tests_passed=320,
        tests_failed=45,
        security_vulnerabilities=2,
        performance_score=89.5,
        notes="Coverage improving. Security issues under investigation.",
    )
    create_quality_report(store, report3_data)
    
    report4_data = QualityReportCreate(
        component_id=comp4_id,
        report_date=today - timedelta(days=3),
        report_type="weekly",
        code_coverage=45.2,
        tests_passed=180,
        tests_failed=85,
        security_vulnerabilities=1,
        performance_score=72.0,
        notes="Early development phase. Focus on core functionality.",
    )
    create_quality_report(store, report4_data)
    
    report5_data = QualityReportCreate(
        component_id=comp3_id,
        report_date=today,
        report_type="milestone",
        code_coverage=82.1,
        tests_passed=380,
        tests_failed=28,
        security_vulnerabilities=0,
        performance_score=93.4,
        notes="Milestone 2 complete. Security vulnerabilities resolved.",
    )
    create_quality_report(store, report5_data)