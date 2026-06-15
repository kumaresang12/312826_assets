import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    WaveCreateRequest, WaveUpdateRequest,
    ComponentCreateRequest, ComponentUpdateRequest,
    TestSuiteCreateRequest, TestSuiteUpdateRequest,
    DefectCreateRequest, DefectUpdateRequest,
    MetricCreateRequest,
    TeamMemberCreateRequest, TeamMemberUpdateRequest,
    RollbackCreateRequest, RollbackUpdateRequest,
    BudgetItemCreateRequest, BudgetItemUpdateRequest,
    ValidationGateCreateRequest, ValidationGateUpdateRequest,
)


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreateRequest) -> dict:
    waves = store["waves"]
    for wave in waves.values():
        if wave["wave_number"] == data.wave_number:
            return {"error": "Wave number already exists"}
    if data.start_week > data.end_week:
        return {"error": "start_week must be <= end_week"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "components_migrated": 0,
        "actual_bundle_reduction_kb": None,
        "actual_fcp_improvement_ms": None,
        "actual_tti_improvement_ms": None,
        "notes": None,
        "progress_percentage": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    return record


def get_waves(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["waves"].values())
    if status:
        items = [i for i in items if i.get("status") == status]
    items.sort(key=lambda i: i.get("wave_number", 0))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    for item in paginated:
        _compute_wave_progress(item)
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store["waves"].get(wave_id)
    if wave:
        _compute_wave_progress(wave)
    return wave


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdateRequest) -> Optional[dict]:
    wave = store["waves"].get(wave_id)
    if not wave:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "start_week" and value is not None:
            end_week = data.end_week if data.end_week is not None else wave.get("end_week")
            if value > end_week:
                return {"error": "start_week must be <= end_week"}
        if field == "end_week" and value is not None:
            start_week = data.start_week if data.start_week is not None else wave.get("start_week")
            if start_week > value:
                return {"error": "start_week must be <= end_week"}
        wave[field] = value
    wave["updated_at"] = datetime.utcnow()
    _compute_wave_progress(wave)
    return wave


def delete_wave(store: dict[str, Any], wave_id: str):
    if wave_id not in store["waves"]:
        return False
    components = store["components"]
    in_progress_count = sum(1 for c in components.values() if c.get("wave_id") == wave_id and c.get("status") == "in_progress")
    if in_progress_count > 0:
        return {"error": "Cannot delete wave with in_progress components"}
    for comp in components.values():
        if comp.get("wave_id") == wave_id:
            comp["wave_id"] = None
    del store["waves"][wave_id]
    return True


def _compute_wave_progress(wave: dict):
    component_count = wave.get("component_count", 1)
    components_migrated = wave.get("components_migrated", 0)
    wave["progress_percentage"] = (components_migrated / component_count * 100) if component_count > 0 else 0.0


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "assigned_to_id": None,
        "dependencies": data.dependencies or [],
        "created_at": now,
        "updated_at": now,
    }
    store["components"][record_id] = record
    return _enrich_component(store, record)


def get_components(store: dict[str, Any], wave_id: str = None, module: str = None,
                   status: str = None, complexity: str = None, search: str = None,
                   sort_by: str = None, order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["components"].values())
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if module:
        items = [i for i in items if i.get("module") == module]
    if status:
        items = [i for i in items if i.get("status") == status]
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    sort_key = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_component(store, c) for c in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    comp = store["components"].get(component_id)
    if comp:
        return _enrich_component(store, comp)
    return None


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdateRequest) -> Optional[dict]:
    comp = store["components"].get(component_id)
    if not comp:
        return None
    
    if data.wave_id is not None and data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    if data.assigned_to_id is not None and data.assigned_to_id and data.assigned_to_id not in store["team_members"]:
        return {"error": "Team member not found"}
    
    old_status = comp.get("status")
    old_wave_id = comp.get("wave_id")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        comp[field] = value
    comp["updated_at"] = datetime.utcnow()
    
    new_status = comp.get("status")
    new_wave_id = comp.get("wave_id")
    
    if old_status != "migrated" and new_status == "migrated" and new_wave_id:
        wave = store["waves"].get(new_wave_id)
        if wave:
            wave["components_migrated"] = wave.get("components_migrated", 0) + 1
            wave["updated_at"] = datetime.utcnow()
    elif old_status == "migrated" and new_status != "migrated" and old_wave_id:
        wave = store["waves"].get(old_wave_id)
        if wave:
            wave["components_migrated"] = max(0, wave.get("components_migrated", 0) - 1)
            wave["updated_at"] = datetime.utcnow()
    
    return _enrich_component(store, comp)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    comp = store["components"].get(component_id)
    if not comp:
        return False
    if comp.get("status") == "migrated" and comp.get("wave_id"):
        wave = store["waves"].get(comp["wave_id"])
        if wave:
            wave["components_migrated"] = max(0, wave.get("components_migrated", 0) - 1)
            wave["updated_at"] = datetime.utcnow()
    del store["components"][component_id]
    return True


def _enrich_component(store: dict[str, Any], comp: dict) -> dict:
    enriched = dict(comp)
    enriched["wave_name"] = None
    enriched["assigned_to_name"] = None
    if comp.get("wave_id"):
        wave = store["waves"].get(comp["wave_id"])
        if wave:
            enriched["wave_name"] = wave.get("name")
    if comp.get("assigned_to_id"):
        member = store["team_members"].get(comp["assigned_to_id"])
        if member:
            enriched["assigned_to_name"] = member.get("name")
    return enriched


# TestSuite Functions
def create_test_suite(store: dict[str, Any], data: TestSuiteCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "pass_count": 0,
        "fail_count": 0,
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["test_suites"][record_id] = record
    return _enrich_test_suite(store, record)


def get_test_suites(store: dict[str, Any], wave_id: str = None, suite_type: str = None,
                    status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["test_suites"].values())
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if suite_type:
        items = [i for i in items if i.get("type") == suite_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_test_suite(store, s) for s in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    suite = store["test_suites"].get(test_suite_id)
    if suite:
        return _enrich_test_suite(store, suite)
    return None


def update_test_suite(store: dict[str, Any], test_suite_id: str, data: TestSuiteUpdateRequest) -> Optional[dict]:
    suite = store["test_suites"].get(test_suite_id)
    if not suite:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        suite[field] = value
    suite["updated_at"] = datetime.utcnow()
    return _enrich_test_suite(store, suite)


def delete_test_suite(store: dict[str, Any], test_suite_id: str) -> bool:
    if test_suite_id not in store["test_suites"]:
        return False
    runs_to_delete = [rid for rid, run in store["test_runs"].items() if run.get("test_suite_id") == test_suite_id]
    for rid in runs_to_delete:
        del store["test_runs"][rid]
    del store["test_suites"][test_suite_id]
    return True


def run_test_suite(store: dict[str, Any], test_suite_id: str) -> dict:
    suite = store["test_suites"].get(test_suite_id)
    if not suite:
        return {"error": "Test suite not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "test_suite_id": test_suite_id,
        "status": "running",
        "started_at": now,
        "completed_at": None,
        "duration_seconds": None,
        "tests_run": suite.get("test_count", 0),
        "tests_passed": 0,
        "tests_failed": 0,
        "error_log": None,
        "created_at": now,
    }
    store["test_runs"][record_id] = record
    suite["status"] = "running"
    suite["last_run_at"] = now
    suite["updated_at"] = now
    return _enrich_test_run(store, record)


def _enrich_test_suite(store: dict[str, Any], suite: dict) -> dict:
    enriched = dict(suite)
    enriched["wave_name"] = None
    if suite.get("wave_id"):
        wave = store["waves"].get(suite["wave_id"])
        if wave:
            enriched["wave_name"] = wave.get("name")
    test_count = suite.get("test_count", 0)
    pass_count = suite.get("pass_count", 0)
    enriched["pass_rate"] = (pass_count / test_count * 100) if test_count > 0 else 0.0
    return enriched


# TestRun Functions
def get_test_runs(store: dict[str, Any], test_suite_id: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["test_runs"].values())
    if test_suite_id:
        items = [i for i in items if i.get("test_suite_id") == test_suite_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("started_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_test_run(store, r) for r in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    run = store["test_runs"].get(test_run_id)
    if run:
        return _enrich_test_run(store, run)
    return None


def _enrich_test_run(store: dict[str, Any], run: dict) -> dict:
    enriched = dict(run)
    enriched["test_suite_name"] = ""
    if run.get("test_suite_id"):
        suite = store["test_suites"].get(run["test_suite_id"])
        if suite:
            enriched["test_suite_name"] = suite.get("name", "")
    tests_run = run.get("tests_run", 0)
    tests_passed = run.get("tests_passed", 0)
    enriched["pass_rate"] = (tests_passed / tests_run * 100) if tests_run > 0 else 0.0
    return enriched


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store["defects"])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreateRequest) -> dict:
    if data.component_id and data.component_id not in store["components"]:
        return {"error": "Component not found"}
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    if data.assigned_to_id and data.assigned_to_id not in store["team_members"]:
        return {"error": "Team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution": None,
        "created_at": now,
        "updated_at": now,
    }
    store["defects"][record_id] = record
    return _enrich_defect(store, record)


def get_defects(store: dict[str, Any], component_id: str = None, wave_id: str = None,
                severity: str = None, status: str = None, search: str = None,
                sort_by: str = None, order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["defects"].values())
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    if sort_by == "severity":
        items.sort(key=lambda i: severity_order.get(i.get("severity", "low"), 4), reverse=(order == "desc"))
    else:
        sort_key = sort_by or "created_at"
        reverse = (order == "desc")
        items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_defect(store, d) for d in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store["defects"].get(defect_id)
    if defect:
        return _enrich_defect(store, defect)
    return None


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdateRequest) -> Optional[dict]:
    defect = store["defects"].get(defect_id)
    if not defect:
        return None
    if data.assigned_to_id is not None and data.assigned_to_id and data.assigned_to_id not in store["team_members"]:
        return {"error": "Team member not found"}
    for field, value in data.model_dump(exclude_unset=True).items():
        defect[field] = value
    defect["updated_at"] = datetime.utcnow()
    return _enrich_defect(store, defect)


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store["defects"]:
        return False
    del store["defects"][defect_id]
    return True


def _enrich_defect(store: dict[str, Any], defect: dict) -> dict:
    enriched = dict(defect)
    enriched["component_name"] = None
    enriched["wave_name"] = None
    enriched["assigned_to_name"] = None
    if defect.get("component_id"):
        comp = store["components"].get(defect["component_id"])
        if comp:
            enriched["component_name"] = comp.get("name")
    if defect.get("wave_id"):
        wave = store["waves"].get(defect["wave_id"])
        if wave:
            enriched["wave_name"] = wave.get("name")
    if defect.get("assigned_to_id"):
        member = store["team_members"].get(defect["assigned_to_id"])
        if member:
            enriched["assigned_to_name"] = member.get("name")
    return enriched


# Metric Functions
def create_metric(store: dict[str, Any], data: MetricCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": data.recorded_at or now,
        "created_at": now,
    }
    store["metrics"][record_id] = record
    return _enrich_metric(store, record)


def get_metrics(store: dict[str, Any], wave_id: str = None, metric_type: str = None,
                from_date: str = None, to_date: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["metrics"].values())
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    if from_date:
        try:
            from_dt = datetime.strptime(from_date, "%Y-%m-%d")
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] >= from_dt]
        except ValueError:
            pass
    if to_date:
        try:
            to_dt = datetime.strptime(to_date, "%Y-%m-%d") + timedelta(days=1)
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] < to_dt]
        except ValueError:
            pass
    
    items.sort(key=lambda i: i.get("recorded_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_metric(store, m) for m in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store["metrics"].get(metric_id)
    if metric:
        return _enrich_metric(store, metric)
    return None


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store["metrics"]:
        return False
    del store["metrics"][metric_id]
    return True


def _enrich_metric(store: dict[str, Any], metric: dict) -> dict:
    enriched = dict(metric)
    enriched["wave_name"] = None
    if metric.get("wave_id"):
        wave = store["waves"].get(metric["wave_id"])
        if wave:
            enriched["wave_name"] = wave.get("name")
    return enriched


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store["components"].values())
    total_components = len(components)
    components_migrated = sum(1 for c in components if c.get("status") in ["migrated", "validated"])
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_pending = sum(1 for c in components if c.get("status") == "pending")
    migration_progress = (components_migrated / total_components * 100) if total_components > 0 else 0.0
    
    waves = list(store["waves"].values())
    in_progress_waves = [w for w in waves if w.get("status") == "in_progress"]
    if in_progress_waves:
        in_progress_waves.sort(key=lambda w: w.get("wave_number", 99))
        current_wave_data = in_progress_waves[0]
        current_wave = current_wave_data.get("wave_number", 1)
        current_wave_name = current_wave_data.get("name", "")
        _compute_wave_progress(current_wave_data)
        current_wave_progress = current_wave_data.get("progress_percentage", 0.0)
    else:
        current_wave = 1
        current_wave_name = "Wave 1"
        current_wave_progress = 0.0
    
    defects = list(store["defects"].values())
    open_defects = [d for d in defects if d.get("status") in ["open", "in_progress"]]
    open_defects_critical = sum(1 for d in open_defects if d.get("severity") == "critical")
    open_defects_high = sum(1 for d in open_defects if d.get("severity") == "high")
    open_defects_total = len(open_defects)
    
    test_suites = list(store["test_suites"].values())
    total_tests = sum(s.get("test_count", 0) for s in test_suites)
    total_passed = sum(s.get("pass_count", 0) for s in test_suites)
    test_pass_rate = (total_passed / total_tests * 100) if total_tests > 0 else 0.0
    
    metrics = list(store["metrics"].values())
    bundle_metrics = [m for m in metrics if m.get("metric_type") == "bundle_size"]
    fcp_metrics = [m for m in metrics if m.get("metric_type") == "fcp"]
    tti_metrics = [m for m in metrics if m.get("metric_type") == "tti"]
    
    current_bundle_size_kb = 0.0
    if bundle_metrics:
        bundle_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
        current_bundle_size_kb = bundle_metrics[0].get("value", 0.0)
    
    current_fcp_ms = 0.0
    if fcp_metrics:
        fcp_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
        current_fcp_ms = fcp_metrics[0].get("value", 0.0)
    
    current_tti_ms = 0.0
    if tti_metrics:
        tti_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
        current_tti_ms = tti_metrics[0].get("value", 0.0)
    
    target_bundle_size_kb = 500.0
    target_fcp_ms = 1500.0
    target_tti_ms = 3000.0
    
    budget_items = list(store["budget_items"].values())
    budget_total = sum(b.get("amount", 0) for b in budget_items)
    budget_spent = sum(b.get("spent", 0) for b in budget_items)
    budget_percentage = (budget_spent / budget_total * 100) if budget_total > 0 else 0.0
    
    days_remaining = 168
    on_track = migration_progress >= (100 - days_remaining / 168 * 100) and open_defects_critical == 0
    
    return {
        "total_components": total_components,
        "components_migrated": components_migrated,
        "components_in_progress": components_in_progress,
        "components_pending": components_pending,
        "migration_progress_percentage": migration_progress,
        "current_wave": current_wave,
        "current_wave_name": current_wave_name,
        "current_wave_progress": current_wave_progress,
        "open_defects_critical": open_defects_critical,
        "open_defects_high": open_defects_high,
        "open_defects_total": open_defects_total,
        "test_pass_rate": test_pass_rate,
        "current_bundle_size_kb": current_bundle_size_kb,
        "target_bundle_size_kb": target_bundle_size_kb,
        "current_fcp_ms": current_fcp_ms,
        "target_fcp_ms": target_fcp_ms,
        "current_tti_ms": current_tti_ms,
        "target_tti_ms": target_tti_ms,
        "budget_spent": budget_spent,
        "budget_total": budget_total,
        "budget_percentage": budget_percentage,
        "days_remaining": days_remaining,
        "on_track": on_track,
    }


# TeamMember Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreateRequest) -> dict:
    for member in store["team_members"].values():
        if member.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "skills": data.skills or [],
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return _enrich_team_member(store, record)


def get_team_members(store: dict[str, Any], role: str = None, search: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["team_members"].values())
    if role:
        items = [i for i in items if i.get("role") == role]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    
    items.sort(key=lambda i: i.get("name", ""))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_team_member(store, m) for m in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_team_member(store: dict[str, Any], team_member_id: str) -> Optional[dict]:
    member = store["team_members"].get(team_member_id)
    if member:
        return _enrich_team_member(store, member)
    return None


def update_team_member(store: dict[str, Any], team_member_id: str, data: TeamMemberUpdateRequest) -> Optional[dict]:
    member = store["team_members"].get(team_member_id)
    if not member:
        return None
    if data.email is not None:
        for m in store["team_members"].values():
            if m.get("email") == data.email and m.get("id") != team_member_id:
                return {"error": "Email already exists"}
    for field, value in data.model_dump(exclude_unset=True).items():
        member[field] = value
    member["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, member)


def delete_team_member(store: dict[str, Any], team_member_id: str) -> bool:
    member = store["team_members"].get(team_member_id)
    if not member:
        return False
    member["is_active"] = False
    member["updated_at"] = datetime.utcnow()
    for comp in store["components"].values():
        if comp.get("assigned_to_id") == team_member_id:
            comp["assigned_to_id"] = None
            comp["updated_at"] = datetime.utcnow()
    return True


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    enriched = dict(member)
    assigned_count = sum(1 for c in store["components"].values() if c.get("assigned_to_id") == member.get("id"))
    enriched["assigned_components_count"] = assigned_count
    return enriched


# Rollback Functions
def _next_rollback_number(store: dict[str, Any]) -> str:
    count = len(store["rollbacks"])
    return f"RB-{count + 1:03d}"


def create_rollback(store: dict[str, Any], data: RollbackCreateRequest) -> dict:
    if data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    if data.initiated_by_id and data.initiated_by_id not in store["team_members"]:
        return {"error": "Team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "rollback_number": _next_rollback_number(store),
        **data.model_dump(),
        "affected_components": data.affected_components or [],
        "status": "pending",
        "completion_notes": None,
        "duration_minutes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["rollbacks"][record_id] = record
    return _enrich_rollback(store, record)


def get_rollbacks(store: dict[str, Any], wave_id: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["rollbacks"].values())
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_rollback(store, r) for r in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_rollback(store: dict[str, Any], rollback_id: str) -> Optional[dict]:
    rollback = store["rollbacks"].get(rollback_id)
    if rollback:
        return _enrich_rollback(store, rollback)
    return None


def update_rollback(store: dict[str, Any], rollback_id: str, data: RollbackUpdateRequest) -> Optional[dict]:
    rollback = store["rollbacks"].get(rollback_id)
    if not rollback:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        rollback[field] = value
    rollback["updated_at"] = datetime.utcnow()
    return _enrich_rollback(store, rollback)


def _enrich_rollback(store: dict[str, Any], rollback: dict) -> dict:
    enriched = dict(rollback)
    enriched["wave_name"] = ""
    enriched["initiated_by_name"] = None
    if rollback.get("wave_id"):
        wave = store["waves"].get(rollback["wave_id"])
        if wave:
            enriched["wave_name"] = wave.get("name", "")
    if rollback.get("initiated_by_id"):
        member = store["team_members"].get(rollback["initiated_by_id"])
        if member:
            enriched["initiated_by_name"] = member.get("name")
    enriched["affected_components_count"] = len(rollback.get("affected_components", []))
    return enriched


# BudgetItem Functions
def create_budget_item(store: dict[str, Any], data: BudgetItemCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["budget_items"][record_id] = record
    return _enrich_budget_item(store, record)


def get_budget_items(store: dict[str, Any], wave_id: str = None, category: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["budget_items"].values())
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if category:
        items = [i for i in items if i.get("category") == category]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_budget_item(store, b) for b in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_budget_item(store: dict[str, Any], budget_item_id: str) -> Optional[dict]:
    item = store["budget_items"].get(budget_item_id)
    if item:
        return _enrich_budget_item(store, item)
    return None


def update_budget_item(store: dict[str, Any], budget_item_id: str, data: BudgetItemUpdateRequest) -> Optional[dict]:
    item = store["budget_items"].get(budget_item_id)
    if not item:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        item[field] = value
    spent = item.get("spent", 0)
    amount = item.get("amount", 0)
    if spent > amount:
        return {"error": "Spent cannot exceed amount"}
    item["updated_at"] = datetime.utcnow()
    return _enrich_budget_item(store, item)


def delete_budget_item(store: dict[str, Any], budget_item_id: str) -> bool:
    if budget_item_id not in store["budget_items"]:
        return False
    del store["budget_items"][budget_item_id]
    return True


def get_budget_summary(store: dict[str, Any]) -> dict:
    items = list(store["budget_items"].values())
    total_budget = sum(b.get("amount", 0) for b in items)
    total_spent = sum(b.get("spent", 0) for b in items)
    total_remaining = total_budget - total_spent
    utilization = (total_spent / total_budget * 100) if total_budget > 0 else 0.0
    
    by_category = {}
    for item in items:
        cat = item.get("category", "other")
        if cat not in by_category:
            by_category[cat] = {"budget": 0, "spent": 0}
        by_category[cat]["budget"] += item.get("amount", 0)
        by_category[cat]["spent"] += item.get("spent", 0)
    
    category_list = []
    for cat, data in by_category.items():
        category_list.append({
            "category": cat,
            "budget": data["budget"],
            "spent": data["spent"],
            "remaining": data["budget"] - data["spent"]
        })
    
    by_wave = {}
    for item in items:
        wave_id = item.get("wave_id")
        if wave_id:
            if wave_id not in by_wave:
                wave = store["waves"].get(wave_id)
                wave_name = wave.get("name", "") if wave else ""
                by_wave[wave_id] = {"wave_name": wave_name, "budget": 0, "spent": 0}
            by_wave[wave_id]["budget"] += item.get("amount", 0)
            by_wave[wave_id]["spent"] += item.get("spent", 0)
    
    wave_list = []
    for wave_id, data in by_wave.items():
        wave_list.append({
            "wave_id": wave_id,
            "wave_name": data["wave_name"],
            "budget": data["budget"],
            "spent": data["spent"]
        })
    
    return {
        "total_budget": total_budget,
        "total_spent": total_spent,
        "total_remaining": total_remaining,
        "utilization_percentage": utilization,
        "by_category": category_list,
        "by_wave": wave_list
    }


def _enrich_budget_item(store: dict[str, Any], item: dict) -> dict:
    enriched = dict(item)
    enriched["wave_name"] = None
    if item.get("wave_id"):
        wave = store["waves"].get(item["wave_id"])
        if wave:
            enriched["wave_name"] = wave.get("name")
    amount = item.get("amount", 0)
    spent = item.get("spent", 0)
    enriched["remaining"] = amount - spent
    enriched["utilization_percentage"] = (spent / amount * 100) if amount > 0 else 0.0
    return enriched


# ValidationGate Functions
def create_validation_gate(store: dict[str, Any], data: ValidationGateCreateRequest) -> dict:
    if data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "evaluation_result": None,
        "evaluated_at": None,
        "bypass_reason": None,
        "approved_by_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["validation_gates"][record_id] = record
    return _enrich_validation_gate(store, record)


def get_validation_gates(store: dict[str, Any], wave_id: str = None, status: str = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["validation_gates"].values())
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_validation_gate(store, g) for g in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_validation_gate(store: dict[str, Any], validation_gate_id: str) -> Optional[dict]:
    gate = store["validation_gates"].get(validation_gate_id)
    if gate:
        return _enrich_validation_gate(store, gate)
    return None


def update_validation_gate(store: dict[str, Any], validation_gate_id: str, data: ValidationGateUpdateRequest) -> Optional[dict]:
    gate = store["validation_gates"].get(validation_gate_id)
    if not gate:
        return None
    if data.approved_by_id is not None and data.approved_by_id and data.approved_by_id not in store["team_members"]:
        return {"error": "Team member not found"}
    for field, value in data.model_dump(exclude_unset=True).items():
        gate[field] = value
    gate["updated_at"] = datetime.utcnow()
    return _enrich_validation_gate(store, gate)


def evaluate_validation_gate(store: dict[str, Any], validation_gate_id: str) -> dict:
    gate = store["validation_gates"].get(validation_gate_id)
    if not gate:
        return {"error": "Validation gate not found"}
    
    gate_type = gate.get("gate_type")
    criteria = gate.get("criteria", {})
    evaluation_result = {}
    passed = False
    
    if gate_type == "test_pass_rate":
        required_rate = criteria.get("min_pass_rate", 95)
        test_suites = list(store["test_suites"].values())
        total_tests = sum(s.get("test_count", 0) for s in test_suites)
        total_passed = sum(s.get("pass_count", 0) for s in test_suites)
        actual_rate = (total_passed / total_tests * 100) if total_tests > 0 else 0.0
        passed = actual_rate >= required_rate
        evaluation_result = {
            "required_rate": required_rate,
            "actual_rate": actual_rate,
            "total_tests": total_tests,
            "total_passed": total_passed
        }
    elif gate_type == "performance":
        max_bundle = criteria.get("max_bundle_size_kb", 500)
        max_fcp = criteria.get("max_fcp_ms", 1500)
        max_tti = criteria.get("max_tti_ms", 3000)
        
        metrics = list(store["metrics"].values())
        bundle_metrics = [m for m in metrics if m.get("metric_type") == "bundle_size"]
        fcp_metrics = [m for m in metrics if m.get("metric_type") == "fcp"]
        tti_metrics = [m for m in metrics if m.get("metric_type") == "tti"]
        
        current_bundle = 0.0
        if bundle_metrics:
            bundle_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
            current_bundle = bundle_metrics[0].get("value", 0.0)
        
        current_fcp = 0.0
        if fcp_metrics:
            fcp_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
            current_fcp = fcp_metrics[0].get("value", 0.0)
        
        current_tti = 0.0
        if tti_metrics:
            tti_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
            current_tti = tti_metrics[0].get("value", 0.0)
        
        passed = current_bundle <= max_bundle and current_fcp <= max_fcp and current_tti <= max_tti
        evaluation_result = {
            "bundle_size": {"max": max_bundle, "actual": current_bundle, "passed": current_bundle <= max_bundle},
            "fcp": {"max": max_fcp, "actual": current_fcp, "passed": current_fcp <= max_fcp},
            "tti": {"max": max_tti, "actual": current_tti, "passed": current_tti <= max_tti}
        }
    elif gate_type == "security":
        max_critical = criteria.get("max_critical_defects", 0)
        max_high = criteria.get("max_high_defects", 0)
        
        defects = list(store["defects"].values())
        open_defects = [d for d in defects if d.get("status") in ["open", "in_progress"]]
        critical_count = sum(1 for d in open_defects if d.get("severity") == "critical")
        high_count = sum(1 for d in open_defects if d.get("severity") == "high")
        
        passed = critical_count <= max_critical and high_count <= max_high
        evaluation_result = {
            "critical_defects": {"max": max_critical, "actual": critical_count, "passed": critical_count <= max_critical},
            "high_defects": {"max": max_high, "actual": high_count, "passed": high_count <= max_high}
        }
    elif gate_type == "code_review":
        passed = criteria.get("approved", False)
        evaluation_result = {"requires_manual_approval": True, "approved": passed}
    elif gate_type == "manual_approval":
        passed = criteria.get("approved", False)
        evaluation_result = {"requires_manual_approval": True, "approved": passed}
    
    gate["status"] = "passed" if passed else "failed"
    gate["evaluation_result"] = evaluation_result
    gate["evaluated_at"] = datetime.utcnow()
    gate["updated_at"] = datetime.utcnow()
    
    return _enrich_validation_gate(store, gate)


def _enrich_validation_gate(store: dict[str, Any], gate: dict) -> dict:
    enriched = dict(gate)
    enriched["wave_name"] = ""
    enriched["approved_by_name"] = None
    if gate.get("wave_id"):
        wave = store["waves"].get(gate["wave_id"])
        if wave:
            enriched["wave_name"] = wave.get("name", "")
    if gate.get("approved_by_id"):
        member = store["team_members"].get(gate["approved_by_id"])
        if member:
            enriched["approved_by_name"] = member.get("name")
    return enriched


# Seed Data Function
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["waves"]:
        return
    
    now = datetime.utcnow()
    
    # Create Team Members
    team_members_data = [
        {"name": "Sarah Chen", "email": "sarah.chen@company.com", "role": "migration_director", "skills": ["Project Management", "React", "Angular"], "availability_hours_per_week": 40},
        {"name": "Marcus Johnson", "email": "marcus.johnson@company.com", "role": "react_lead", "skills": ["React", "TypeScript", "Redux"], "availability_hours_per_week": 40},
        {"name": "Elena Rodriguez", "email": "elena.rodriguez@company.com", "role": "qa_lead", "skills": ["Testing", "Automation", "Cypress"], "availability_hours_per_week": 40},
        {"name": "David Kim", "email": "david.kim@company.com", "role": "developer", "skills": ["React", "JavaScript", "CSS"], "availability_hours_per_week": 40},
        {"name": "Jessica Taylor", "email": "jessica.taylor@company.com", "role": "tester", "skills": ["Manual Testing", "E2E Testing"], "availability_hours_per_week": 32},
    ]
    
    team_member_ids = []
    for tm_data in team_members_data:
        tm_id = str(uuid.uuid4())
        team_member_ids.append(tm_id)
        store["team_members"][tm_id] = {
            "id": tm_id,
            **tm_data,
            "avatar_url": None,
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create Waves
    waves_data = [
        {"wave_number": 1, "name": "Settings Module Migration", "module": "settings", "start_week": 1, "end_week": 4, "component_count": 15, "target_bundle_reduction_kb": 50, "target_fcp_improvement_ms": 100, "target_tti_improvement_ms": 150},
        {"wave_number": 2, "name": "Search Module Migration", "module": "search", "start_week": 5, "end_week": 8, "component_count": 20, "target_bundle_reduction_kb": 75, "target_fcp_improvement_ms": 150, "target_tti_improvement_ms": 200},
        {"wave_number": 3, "name": "Dashboard Module Migration", "module": "dashboard", "start_week": 9, "end_week": 12, "component_count": 25, "target_bundle_reduction_kb": 100, "target_fcp_improvement_ms": 200, "target_tti_improvement_ms": 250},
        {"wave_number": 4, "name": "Reports Module Migration", "module": "reports", "start_week": 13, "end_week": 17, "component_count": 30, "target_bundle_reduction_kb": 125, "target_fcp_improvement_ms": 250, "target_tti_improvement_ms": 300},
    ]
    
    wave_ids = []
    for i, w_data in enumerate(waves_data):
        w_id = str(uuid.uuid4())
        wave_ids.append(w_id)
        status = "in_progress" if i == 0 else "planned"
        components_migrated = 8 if i == 0 else 0
        store["waves"][w_id] = {
            "id": w_id,
            **w_data,
            "description": f"Migration of {w_data['module']} module components to React",
            "status": status,
            "components_migrated": components_migrated,
            "actual_bundle_reduction_kb": 30.5 if i == 0 else None,
            "actual_fcp_improvement_ms": 65.0 if i == 0 else None,
            "actual_tti_improvement_ms": 95.0 if i == 0 else None,
            "notes": None,
            "progress_percentage": (components_migrated / w_data["component_count"] * 100) if w_data["component_count"] > 0 else 0,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create Components
    components_data = [
        {"name": "UserPreferencesPanel", "module": "settings", "angular_path": "/settings/user-preferences", "complexity": "medium", "wave_id": wave_ids[0], "status": "migrated"},
        {"name": "NotificationSettings", "module": "settings", "angular_path": "/settings/notifications", "complexity": "low", "wave_id": wave_ids[0], "status": "migrated"},
        {"name": "SecuritySettings", "module": "settings", "angular_path": "/settings/security", "complexity": "high", "wave_id": wave_ids[0], "status": "in_progress"},
        {"name": "SearchBar", "module": "search", "angular_path": "/search/search-bar", "complexity": "medium", "wave_id": wave_ids[1], "status": "pending"},
        {"name": "SearchResults", "module": "search", "angular_path": "/search/results", "complexity": "high", "wave_id": wave_ids[1], "status": "pending"},
        {"name": "DashboardWidget", "module": "dashboard", "angular_path": "/dashboard/widget", "complexity": "critical", "wave_id": wave_ids[2], "status": "pending", "has_websocket": True, "has_redux_state": True},
    ]
    
    for i, c_data in enumerate(components_data):
        c_id = str(uuid.uuid4())
        assigned_to = team_member_ids[3] if c_data.get("status") == "in_progress" else None
        store["components"][c_id] = {
            "id": c_id,
            **c_data,
            "react_path": f"/react{c_data['angular_path']}" if c_data.get("status") == "migrated" else None,
            "dependencies": [],
            "has_websocket": c_data.get("has_websocket", False),
            "has_redux_state": c_data.get("has_redux_state", False),
            "estimated_hours": 16.0 if c_data["complexity"] == "medium" else (8.0 if c_data["complexity"] == "low" else 32.0),
            "actual_hours": 14.0 if c_data.get("status") == "migrated" else None,
            "assigned_to_id": assigned_to,
            "notes": None,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create Test Suites
    test_suites_data = [
        {"name": "Settings Unit Tests", "type": "unit", "wave_id": wave_ids[0], "test_count": 150, "pass_count": 142, "fail_count": 8},
        {"name": "Settings Integration Tests", "type": "integration", "wave_id": wave_ids[0], "test_count": 50, "pass_count": 48, "fail_count": 2},
        {"name": "E2E Test Suite", "type": "e2e", "wave_id": None, "test_count": 75, "pass_count": 70, "fail_count": 5},
        {"name": "Performance Benchmark Suite", "type": "performance", "wave_id": None, "test_count": 20, "pass_count": 18, "fail_count": 2},
    ]
    
    for ts_data in test_suites_data:
        ts_id = str(uuid.uuid4())
        store["test_suites"][ts_id] = {
            "id": ts_id,
            **ts_data,
            "description": f"{ts_data['type'].capitalize()} test suite for migration validation",
            "status": "passed" if ts_data["fail_count"] == 0 else "failed",
            "last_run_at": now - timedelta(hours=2),
            "config": {"timeout": 30000, "retries": 2},
            "created_at": now,
            "updated_at": now,
        }
    
    # Create Defects
    defects_data = [
        {"title": "State sync issue in NotificationSettings", "severity": "high", "status": "open", "wave_id": wave_ids[0]},
        {"title": "CSS styling mismatch in UserPreferencesPanel", "severity": "medium", "status": "in_progress", "wave_id": wave_ids[0]},
        {"title": "Memory leak in SecuritySettings migration", "severity": "critical", "status": "open", "wave_id": wave_ids[0]},
    ]
    
    for i, d_data in enumerate(defects_data):
        d_id = str(uuid.uuid4())
        store["defects"][d_id] = {
            "id": d_id,
            "defect_number": f"DEF-{i+1:03d}",
            **d_data,
            "component_id": None,
            "description": f"Description for {d_data['title']}",
            "steps_to_reproduce": "1. Navigate to component\n2. Perform action\n3. Observe issue",
            "expected_behavior": "Component should work correctly",
            "actual_behavior": "Component exhibits unexpected behavior",
            "resolution": None,
            "assigned_to_id": team_member_ids[3] if d_data["status"] == "in_progress" else None,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create Metrics
    metrics_data = [
        {"metric_type": "bundle_size", "value": 850.5, "unit": "KB", "recorded_at": now - timedelta(days=7)},
        {"metric_type": "bundle_size", "value": 820.0, "unit": "KB", "recorded_at": now - timedelta(days=3)},
        {"metric_type": "bundle_size", "value": 789.5, "unit": "KB", "recorded_at": now},
        {"metric_type": "fcp", "value": 2100.0, "unit": "ms", "recorded_at": now},
        {"metric_type": "tti", "value": 3500.0, "unit": "ms", "recorded_at": now},
        {"metric_type": "memory", "value": 45.2, "unit": "MB", "recorded_at": now},
    ]
    
    for m_data in metrics_data:
        m_id = str(uuid.uuid4())
        store["metrics"][m_id] = {
            "id": m_id,
            **m_data,
            "wave_id": wave_ids[0],
            "notes": None,
            "created_at": now,
        }
    
    # Create Budget Items
    budget_items_data = [
        {"name": "React Development Team", "category": "personnel", "amount": 150000.0, "spent": 45000.0, "wave_id": wave_ids[0]},
        {"name": "Cloud Infrastructure", "category": "infrastructure", "amount": 25000.0, "spent": 8000.0, "wave_id": None},
        {"name": "Testing Tools Licenses", "category": "tooling", "amount": 15000.0, "spent": 12000.0, "wave_id": None},
        {"name": "Team Training", "category": "training", "amount": 20000.0, "spent": 5000.0, "wave_id": None},
        {"name": "Contingency Fund", "category": "contingency", "amount": 30000.0, "spent": 0.0, "wave_id": None},
    ]
    
    for b_data in budget_items_data:
        b_id = str(uuid.uuid4())
        store["budget_items"][b_id] = {
            "id": b_id,
            **b_data,
            "description": f"Budget allocation for {b_data['name']}",
            "created_at": now,
            "updated_at": now,
        }
    
    # Create Validation Gates
    validation_gates_data = [
        {"name": "Wave 1 Test Pass Rate Gate", "gate_type": "test_pass_rate", "wave_id": wave_ids[0], "criteria": {"min_pass_rate": 95}, "is_blocking": True},
        {"name": "Wave 1 Performance Gate", "gate_type": "performance", "wave_id": wave_ids[0], "criteria": {"max_bundle_size_kb": 800, "max_fcp_ms": 2000, "max_tti_ms": 3500}, "is_blocking": True},
        {"name": "Wave 1 Security Gate", "gate_type": "security", "wave_id": wave_ids[0], "criteria": {"max_critical_defects": 0, "max_high_defects": 2}, "is_blocking": True},
    ]
    
    for vg_data in validation_gates_data:
        vg_id = str(uuid.uuid4())
        store["validation_gates"][vg_id] = {
            "id": vg_id,
            **vg_data,
            "description": f"Validation gate for {vg_data['name']}",
            "status": "pending",
            "evaluation_result": None,
            "evaluated_at": None,
            "bypass_reason": None,
            "approved_by_id": None,
            "created_at": now,
            "updated_at": now,
        }