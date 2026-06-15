import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
import random

from src.schemas import (
    WaveCreateRequest, WaveUpdateRequest,
    ApplicationCreateRequest, ApplicationUpdateRequest,
    ComponentCreateRequest, ComponentUpdateRequest, MigrationStartRequest,
    FeatureFlagCreateRequest, FeatureFlagUpdateRequest, RolloutUpdateRequest,
    TestSuiteCreateRequest, TestSuiteUpdateRequest,
    DependencyCreateRequest, DependencyUpdateRequest,
    TeamMemberCreateRequest, TeamMemberUpdateRequest,
    TrainingModuleCreateRequest, TrainingModuleUpdateRequest,
    TrainingProgressCreateRequest, TrainingProgressUpdateRequest,
    QualityGateCreateRequest, QualityGateUpdateRequest, QualityCheckRunRequest,
    MigrationTaskCreateRequest, MigrationTaskUpdateRequest, TaskStatusUpdateRequest,
    DecommissionRecordCreateRequest, DecommissionRecordUpdateRequest, RollbackRequest,
)
from src.database import get_store


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store["applications"].values())
    components = list(store["components"].values())
    waves = list(store["waves"].values())
    tasks = list(store["migration_tasks"].values())
    flags = list(store["feature_flags"].values())
    progress_records = list(store["training_progress"].values())
    team_members = list(store["team_members"].values())

    total_applications = len(applications)
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") == "migrated")

    migration_progress_percent = 0.0
    if total_components > 0:
        migration_progress_percent = (migrated_components / total_components) * 100

    total_loc = sum(c.get("lines_of_code", 0) for c in components)
    migrated_loc = sum(c.get("lines_of_code", 0) for c in components if c.get("status") == "migrated")

    current_wave = None
    days_until_wave_end = None
    for w in waves:
        if w.get("status") == "in_progress":
            current_wave = w.get("name")
            end_date = w.get("end_date")
            if end_date:
                if isinstance(end_date, str):
                    end_date = datetime.fromisoformat(end_date).date()
                days_until_wave_end = (end_date - date.today()).days
            break

    test_coverage = 0.0
    if total_components > 0:
        test_coverage = sum(c.get("test_coverage_percent", 0) for c in components) / total_components

    team_training_progress = 0.0
    if team_members and progress_records:
        total_modules = len(store["training_modules"])
        if total_modules > 0:
            completed = sum(1 for p in progress_records if p.get("status") == "completed")
            expected_total = len(team_members) * total_modules
            if expected_total > 0:
                team_training_progress = (completed / expected_total) * 100

    active_feature_flags = sum(1 for f in flags if f.get("status") in ["enabled", "rollout"])
    blocking_issues = sum(1 for t in tasks if t.get("status") == "blocked")

    return {
        "total_applications": total_applications,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "migration_progress_percent": round(migration_progress_percent, 2),
        "lines_of_code_migrated": migrated_loc,
        "total_lines_of_code": total_loc,
        "current_wave": current_wave,
        "days_until_wave_end": days_until_wave_end,
        "test_coverage_percent": round(test_coverage, 2),
        "uptime_percent": 99.9,
        "team_training_progress_percent": round(team_training_progress, 2),
        "active_feature_flags": active_feature_flags,
        "blocking_issues": blocking_issues,
    }


def get_migration_velocity(store: dict[str, Any], period: str) -> dict:
    today = date.today()
    if period == "week":
        days = 7
    elif period == "quarter":
        days = 90
    else:
        days = 30

    data_points = []
    for i in range(days):
        d = today - timedelta(days=days - 1 - i)
        data_points.append({
            "date": d,
            "components_migrated": random.randint(0, 3),
            "lines_of_code_migrated": random.randint(0, 500),
        })

    return {
        "period": period if period in ["week", "month", "quarter"] else "month",
        "data_points": data_points,
    }


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreateRequest) -> dict:
    if data.end_date <= data.start_date:
        return {"error": "end_date must be after start_date"}

    for w in store["waves"].values():
        if w.get("wave_number") == data.wave_number:
            return {"error": f"Wave number {data.wave_number} already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "actual_migration_percent": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    return record


def get_waves(store: dict[str, Any], status: Optional[str] = None,
              sort_by: str = "start_date", order: str = "asc") -> list:
    items = list(store["waves"].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    return items


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    return store["waves"].get(wave_id)


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdateRequest) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store["waves"]:
        return False

    for app in store["applications"].values():
        if app.get("wave_id") == wave_id:
            app["wave_id"] = None

    for task in store["migration_tasks"].values():
        if task.get("wave_id") == wave_id:
            task["wave_id"] = None

    for gate in store["quality_gates"].values():
        if gate.get("wave_id") == wave_id:
            gate["wave_id"] = None

    del store["waves"][wave_id]
    return True


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    return _enrich_application(store, record)


def get_applications(store: dict[str, Any], search: Optional[str] = None,
                     wave_id: Optional[str] = None, status: Optional[str] = None,
                     priority: Optional[str] = None, sort_by: str = "name",
                     order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["applications"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    reverse = (order == "desc")
    if sort_by == "progress":
        items = [_enrich_application(store, i) for i in items]
        items.sort(key=lambda i: i.get("progress_percent", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
        items = [_enrich_application(store, i) for i in items]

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


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    components = [c for c in store["components"].values() if c.get("application_id") == app["id"]]
    component_count = len(components)
    migrated_count = sum(1 for c in components if c.get("status") == "migrated")
    progress_percent = (migrated_count / component_count * 100) if component_count > 0 else 0.0

    wave_name = None
    if app.get("wave_id"):
        wave = store["waves"].get(app["wave_id"])
        if wave:
            wave_name = wave.get("name")

    return {
        **app,
        "wave_name": wave_name,
        "component_count": component_count,
        "migrated_component_count": migrated_count,
        "progress_percent": round(progress_percent, 2),
    }


def get_application(store: dict[str, Any], app_id: str) -> Optional[dict]:
    record = store["applications"].get(app_id)
    if not record:
        return None
    return _enrich_application(store, record)


def update_application(store: dict[str, Any], app_id: str, data: ApplicationUpdateRequest) -> Optional[dict]:
    record = store["applications"].get(app_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], app_id: str) -> dict:
    if app_id not in store["applications"]:
        return {"success": False}

    components = [c for c in store["components"].values() if c.get("application_id") == app_id]
    if components:
        return {"error": "Cannot delete application with components. Remove components first."}

    del store["applications"][app_id]
    return {"success": True}


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreateRequest) -> dict:
    if data.application_id not in store["applications"]:
        return {"error": "Application not found"}

    if data.react_equivalent_id:
        eq = store["components"].get(data.react_equivalent_id)
        if not eq:
            return {"error": "React equivalent component not found"}
        if eq.get("framework") != "react":
            return {"error": "React equivalent must be a React component"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "test_coverage_percent": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store["components"][record_id] = record
    return _enrich_component(store, record)


def get_components(store: dict[str, Any], search: Optional[str] = None,
                   application_id: Optional[str] = None, framework: Optional[str] = None,
                   status: Optional[str] = None, component_type: Optional[str] = None,
                   sort_by: str = "name", order: str = "asc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["components"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    if framework:
        items = [i for i in items if i.get("framework") == framework]

    if status:
        items = [i for i in items if i.get("status") == status]

    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    items = [_enrich_component(store, i) for i in items]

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


def _enrich_component(store: dict[str, Any], comp: dict) -> dict:
    app = store["applications"].get(comp.get("application_id"))
    app_name = app.get("name") if app else None
    return {**comp, "application_name": app_name}


def get_component(store: dict[str, Any], comp_id: str) -> Optional[dict]:
    record = store["components"].get(comp_id)
    if not record:
        return None
    return _enrich_component(store, record)


def update_component(store: dict[str, Any], comp_id: str, data: ComponentUpdateRequest) -> Optional[dict]:
    record = store["components"].get(comp_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], comp_id: str) -> dict:
    if comp_id not in store["components"]:
        return {"success": False}

    for dep in store["dependencies"].values():
        if dep.get("source_component_id") == comp_id:
            return {"error": "Component is a source in a dependency. Remove dependency first."}

    for c in store["components"].values():
        if c.get("react_equivalent_id") == comp_id:
            c["react_equivalent_id"] = None

    del store["components"][comp_id]
    return {"success": True}


def start_component_migration(store: dict[str, Any], comp_id: str, data: MigrationStartRequest) -> dict:
    comp = store["components"].get(comp_id)
    if not comp:
        return {"error": "Component not found"}

    if comp.get("framework") != "angular":
        return {"error": "Only Angular components can be migrated"}

    if comp.get("status") != "active":
        return {"error": "Component must be active to start migration"}

    if data.assignee_id not in store["team_members"]:
        return {"error": "Assignee not found"}

    comp["status"] = "migrating"
    comp["updated_at"] = datetime.utcnow()

    task_data = MigrationTaskCreateRequest(
        title=f"Migrate {comp['name']} to React",
        description=data.notes,
        wave_id=data.target_wave_id,
        component_id=comp_id,
        assignee_id=data.assignee_id,
        priority="medium",
    )
    return create_migration_task(store, task_data)


# Feature Flag functions
def create_feature_flag(store: dict[str, Any], data: FeatureFlagCreateRequest) -> dict:
    for f in store["feature_flags"].values():
        if f.get("key") == data.key:
            return {"error": f"Feature flag key '{data.key}' already exists"}

    if data.component_id and data.component_id not in store["components"]:
        return {"error": "Component not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["feature_flags"][record_id] = record
    return _enrich_feature_flag(store, record)


def get_feature_flags(store: dict[str, Any], search: Optional[str] = None,
                      status: Optional[str] = None, component_id: Optional[str] = None,
                      sort_by: str = "name", order: str = "asc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["feature_flags"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("key", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    items = [_enrich_feature_flag(store, i) for i in items]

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


def _enrich_feature_flag(store: dict[str, Any], flag: dict) -> dict:
    comp_name = None
    if flag.get("component_id"):
        comp = store["components"].get(flag["component_id"])
        if comp:
            comp_name = comp.get("name")
    return {**flag, "component_name": comp_name}


def get_feature_flag(store: dict[str, Any], flag_id: str) -> Optional[dict]:
    record = store["feature_flags"].get(flag_id)
    if not record:
        return None
    return _enrich_feature_flag(store, record)


def update_feature_flag(store: dict[str, Any], flag_id: str, data: FeatureFlagUpdateRequest) -> Optional[dict]:
    record = store["feature_flags"].get(flag_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_feature_flag(store, record)


def delete_feature_flag(store: dict[str, Any], flag_id: str) -> bool:
    if flag_id not in store["feature_flags"]:
        return False
    del store["feature_flags"][flag_id]
    return True


def update_flag_rollout(store: dict[str, Any], flag_id: str, data: RolloutUpdateRequest) -> Optional[dict]:
    record = store["feature_flags"].get(flag_id)
    if not record:
        return None

    record["rollout_percentage"] = data.rollout_percentage
    if data.rollout_percentage == 100:
        record["status"] = "enabled"
    elif data.rollout_percentage == 0:
        record["status"] = "disabled"
    else:
        record["status"] = "rollout"
    record["updated_at"] = datetime.utcnow()
    return _enrich_feature_flag(store, record)


# Test Suite functions
def create_test_suite(store: dict[str, Any], data: TestSuiteCreateRequest) -> dict:
    angular_comp = store["components"].get(data.angular_component_id)
    if not angular_comp:
        return {"error": "Angular component not found"}
    if angular_comp.get("framework") != "angular":
        return {"error": "angular_component_id must reference an Angular component"}

    react_comp = store["components"].get(data.react_component_id)
    if not react_comp:
        return {"error": "React component not found"}
    if react_comp.get("framework") != "react":
        return {"error": "react_component_id must reference a React component"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "pass_rate": 0.0,
        "total_runs": 0,
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["test_suites"][record_id] = record
    return record


def get_test_suites(store: dict[str, Any], search: Optional[str] = None,
                    component_id: Optional[str] = None, status: Optional[str] = None,
                    sort_by: str = "last_run_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["test_suites"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if component_id:
        items = [i for i in items if i.get("angular_component_id") == component_id or
                 i.get("react_component_id") == component_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def get_test_suite(store: dict[str, Any], suite_id: str) -> Optional[dict]:
    return store["test_suites"].get(suite_id)


def update_test_suite(store: dict[str, Any], suite_id: str, data: TestSuiteUpdateRequest) -> Optional[dict]:
    record = store["test_suites"].get(suite_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_suite(store: dict[str, Any], suite_id: str) -> bool:
    if suite_id not in store["test_suites"]:
        return False

    runs_to_delete = [r_id for r_id, r in store["test_runs"].items() if r.get("suite_id") == suite_id]
    for r_id in runs_to_delete:
        del store["test_runs"][r_id]

    del store["test_suites"][suite_id]
    return True


def run_test_suite(store: dict[str, Any], suite_id: str) -> dict:
    suite = store["test_suites"].get(suite_id)
    if not suite:
        return {"error": "Test suite not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    total_assertions = random.randint(10, 50)
    passed = random.randint(int(total_assertions * 0.7), total_assertions)
    failed = total_assertions - passed
    status = "passed" if failed == 0 else "failed"
    duration = random.randint(1000, 10000)

    record = {
        "id": record_id,
        "suite_id": suite_id,
        "suite_name": suite.get("name"),
        "status": status,
        "started_at": now,
        "completed_at": now,
        "duration_ms": duration,
        "total_assertions": total_assertions,
        "passed_assertions": passed,
        "failed_assertions": failed,
        "angular_output_snapshot": "<div>Angular Output</div>",
        "react_output_snapshot": "<div>React Output</div>",
        "diff_report_url": None,
        "error_message": None if status == "passed" else "Some assertions failed",
        "created_at": now,
    }
    store["test_runs"][record_id] = record

    suite["total_runs"] = suite.get("total_runs", 0) + 1
    suite["last_run_at"] = now
    suite["status"] = status

    all_runs = [r for r in store["test_runs"].values() if r.get("suite_id") == suite_id]
    if all_runs:
        passed_runs = sum(1 for r in all_runs if r.get("status") == "passed")
        suite["pass_rate"] = round((passed_runs / len(all_runs)) * 100, 2)

    return record


def get_test_runs(store: dict[str, Any], suite_id: Optional[str] = None,
                  status: Optional[str] = None, sort_by: str = "started_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["test_runs"].values())

    if suite_id:
        items = [i for i in items if i.get("suite_id") == suite_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def get_test_run(store: dict[str, Any], run_id: str) -> Optional[dict]:
    return store["test_runs"].get(run_id)


# Dependency functions
def create_dependency(store: dict[str, Any], data: DependencyCreateRequest) -> dict:
    if data.source_component_id not in store["components"]:
        return {"error": "Source component not found"}

    if data.target_component_id:
        if data.target_component_id not in store["components"]:
            return {"error": "Target component not found"}
        if data.target_component_id == data.source_component_id:
            return {"error": "Target component cannot be the same as source"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["dependencies"][record_id] = record
    return _enrich_dependency(store, record)


def get_dependencies(store: dict[str, Any], component_id: Optional[str] = None,
                     dependency_type: Optional[str] = None, is_blocking: Optional[bool] = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["dependencies"].values())

    if component_id:
        items = [i for i in items if i.get("source_component_id") == component_id]

    if dependency_type:
        items = [i for i in items if i.get("dependency_type") == dependency_type]

    if is_blocking is not None:
        items = [i for i in items if i.get("is_blocking") == is_blocking]

    items = [_enrich_dependency(store, i) for i in items]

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


def _enrich_dependency(store: dict[str, Any], dep: dict) -> dict:
    source_comp = store["components"].get(dep.get("source_component_id"))
    target_comp = store["components"].get(dep.get("target_component_id")) if dep.get("target_component_id") else None
    return {
        **dep,
        "source_component_name": source_comp.get("name") if source_comp else None,
        "target_component_name": target_comp.get("name") if target_comp else None,
    }


def get_dependency(store: dict[str, Any], dep_id: str) -> Optional[dict]:
    record = store["dependencies"].get(dep_id)
    if not record:
        return None
    return _enrich_dependency(store, record)


def update_dependency(store: dict[str, Any], dep_id: str, data: DependencyUpdateRequest) -> Optional[dict]:
    record = store["dependencies"].get(dep_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_dependency(store, record)


def delete_dependency(store: dict[str, Any], dep_id: str) -> bool:
    if dep_id not in store["dependencies"]:
        return False
    del store["dependencies"][dep_id]
    return True


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreateRequest) -> dict:
    for m in store["team_members"].values():
        if m.get("email") == data.email:
            return {"error": f"Email '{data.email}' already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return _enrich_team_member(store, record)


def get_team_members(store: dict[str, Any], search: Optional[str] = None,
                     role: Optional[str] = None, react_skill_level: Optional[str] = None,
                     sort_by: str = "name", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["team_members"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]

    if role:
        items = [i for i in items if i.get("role") == role]

    if react_skill_level:
        items = [i for i in items if i.get("react_skill_level") == react_skill_level]

    items = [_enrich_team_member(store, i) for i in items]

    reverse = (order == "desc")
    if sort_by == "training_progress":
        items.sort(key=lambda i: i.get("training_progress_percent", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    progress_records = [p for p in store["training_progress"].values() if p.get("member_id") == member["id"]]
    total_modules = len(store["training_modules"])
    completed = sum(1 for p in progress_records if p.get("status") == "completed")
    training_progress = (completed / total_modules * 100) if total_modules > 0 else 0.0

    tasks = list(store["migration_tasks"].values())
    assigned = sum(1 for t in tasks if t.get("assignee_id") == member["id"])
    completed_tasks = sum(1 for t in tasks if t.get("assignee_id") == member["id"] and t.get("status") == "done")

    return {
        **member,
        "training_progress_percent": round(training_progress, 2),
        "assigned_tasks_count": assigned,
        "completed_tasks_count": completed_tasks,
    }


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None
    return _enrich_team_member(store, record)


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdateRequest) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store["team_members"]:
        return False

    for task in store["migration_tasks"].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None

    progress_to_delete = [p_id for p_id, p in store["training_progress"].items() if p.get("member_id") == member_id]
    for p_id in progress_to_delete:
        del store["training_progress"][p_id]

    del store["team_members"][member_id]
    return True


# Training Module functions
def create_training_module(store: dict[str, Any], data: TrainingModuleCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["training_modules"][record_id] = record
    return _enrich_training_module(store, record)


def get_training_modules(store: dict[str, Any], search: Optional[str] = None,
                         skill_level: Optional[str] = None, category: Optional[str] = None,
                         sort_by: str = "order_index", order: str = "asc") -> list:
    items = list(store["training_modules"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if skill_level:
        items = [i for i in items if i.get("skill_level") == skill_level]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    return [_enrich_training_module(store, i) for i in items]


def _enrich_training_module(store: dict[str, Any], module: dict) -> dict:
    progress_records = [p for p in store["training_progress"].values() if p.get("module_id") == module["id"]]
    enrolled_count = len(progress_records)
    completion_count = sum(1 for p in progress_records if p.get("status") == "completed")
    return {
        **module,
        "enrolled_count": enrolled_count,
        "completion_count": completion_count,
    }


def get_training_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    record = store["training_modules"].get(module_id)
    if not record:
        return None
    return _enrich_training_module(store, record)


def update_training_module(store: dict[str, Any], module_id: str, data: TrainingModuleUpdateRequest) -> Optional[dict]:
    record = store["training_modules"].get(module_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_training_module(store, record)


def delete_training_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store["training_modules"]:
        return False

    progress_to_delete = [p_id for p_id, p in store["training_progress"].items() if p.get("module_id") == module_id]
    for p_id in progress_to_delete:
        del store["training_progress"][p_id]

    del store["training_modules"][module_id]
    return True


# Training Progress functions
def create_training_progress(store: dict[str, Any], data: TrainingProgressCreateRequest) -> dict:
    if data.member_id not in store["team_members"]:
        return {"error": "Team member not found"}

    if data.module_id not in store["training_modules"]:
        return {"error": "Training module not found"}

    for p in store["training_progress"].values():
        if p.get("member_id") == data.member_id and p.get("module_id") == data.module_id:
            return {"error": "Progress record already exists for this member and module"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress_percent": 0.0,
        "started_at": None,
        "completed_at": None,
        "score": None,
        "created_at": now,
        "updated_at": now,
    }
    store["training_progress"][record_id] = record
    return _enrich_training_progress(store, record)


def get_training_progress_list(store: dict[str, Any], member_id: Optional[str] = None,
                               module_id: Optional[str] = None, status: Optional[str] = None,
                               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["training_progress"].values())

    if member_id:
        items = [i for i in items if i.get("member_id") == member_id]

    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    items = [_enrich_training_progress(store, i) for i in items]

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


def _enrich_training_progress(store: dict[str, Any], progress: dict) -> dict:
    member = store["team_members"].get(progress.get("member_id"))
    module = store["training_modules"].get(progress.get("module_id"))
    return {
        **progress,
        "member_name": member.get("name") if member else None,
        "module_name": module.get("name") if module else None,
    }


def get_training_progress_detail(store: dict[str, Any], progress_id: str) -> Optional[dict]:
    record = store["training_progress"].get(progress_id)
    if not record:
        return None
    return _enrich_training_progress(store, record)


def update_training_progress(store: dict[str, Any], progress_id: str, data: TrainingProgressUpdateRequest) -> Optional[dict]:
    record = store["training_progress"].get(progress_id)
    if not record:
        return None

    now = datetime.utcnow()
    update_data = data.model_dump(exclude_unset=True)

    old_status = record.get("status")
    new_status = update_data.get("status", old_status)

    if old_status != "in_progress" and new_status == "in_progress":
        record["started_at"] = now

    if old_status != "completed" and new_status == "completed":
        record["completed_at"] = now
        record["progress_percent"] = 100.0

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = now
    return _enrich_training_progress(store, record)


# Quality Gate functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreateRequest) -> dict:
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
    store["quality_gates"][record_id] = record
    return _enrich_quality_gate(store, record)


def get_quality_gates(store: dict[str, Any], wave_id: Optional[str] = None,
                      gate_type: Optional[str] = None) -> list:
    items = list(store["quality_gates"].values())

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if gate_type:
        items = [i for i in items if i.get("gate_type") == gate_type]

    return [_enrich_quality_gate(store, i) for i in items]


def _enrich_quality_gate(store: dict[str, Any], gate: dict) -> dict:
    wave_name = None
    if gate.get("wave_id"):
        wave = store["waves"].get(gate["wave_id"])
        if wave:
            wave_name = wave.get("name")
    return {**gate, "wave_name": wave_name}


def get_quality_gate(store: dict[str, Any], gate_id: str) -> Optional[dict]:
    record = store["quality_gates"].get(gate_id)
    if not record:
        return None
    return _enrich_quality_gate(store, record)


def update_quality_gate(store: dict[str, Any], gate_id: str, data: QualityGateUpdateRequest) -> Optional[dict]:
    record = store["quality_gates"].get(gate_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_quality_gate(store, record)


def delete_quality_gate(store: dict[str, Any], gate_id: str) -> bool:
    if gate_id not in store["quality_gates"]:
        return False

    checks_to_delete = [c_id for c_id, c in store["quality_checks"].items() if c.get("gate_id") == gate_id]
    for c_id in checks_to_delete:
        del store["quality_checks"][c_id]

    del store["quality_gates"][gate_id]
    return True


# Quality Check functions
def run_quality_check(store: dict[str, Any], data: QualityCheckRunRequest) -> dict:
    gate = store["quality_gates"].get(data.gate_id)
    if not gate:
        return {"error": "Quality gate not found"}

    comp = store["components"].get(data.component_id)
    if not comp:
        return {"error": "Component not found"}

    score = random.uniform(60, 100)

    threshold = gate.get("threshold_value", 0)
    operator = gate.get("threshold_operator", "gte")

    if operator == "gte":
        passed = score >= threshold
    elif operator == "lte":
        passed = score <= threshold
    else:
        passed = abs(score - threshold) < 0.01

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "gate_id": data.gate_id,
        "gate_name": gate.get("name"),
        "component_id": data.component_id,
        "component_name": comp.get("name"),
        "score": round(score, 2),
        "passed": passed,
        "checked_at": now,
        "details": {"threshold": threshold, "operator": operator},
        "created_at": now,
    }
    store["quality_checks"][record_id] = record
    return record


def get_quality_checks(store: dict[str, Any], gate_id: Optional[str] = None,
                       component_id: Optional[str] = None, passed: Optional[bool] = None,
                       sort_by: str = "checked_at", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["quality_checks"].values())

    if gate_id:
        items = [i for i in items if i.get("gate_id") == gate_id]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def get_quality_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    return store["quality_checks"].get(check_id)


# Migration Task functions
def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store["migration_tasks"])
    return f"MIG-{count + 1:03d}"


def create_migration_task(store: dict[str, Any], data: MigrationTaskCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}

    if data.component_id and data.component_id not in store["components"]:
        return {"error": "Component not found"}

    if data.assignee_id and data.assignee_id not in store["team_members"]:
        return {"error": "Assignee not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **data.model_dump(),
        "status": "todo",
        "actual_hours": None,
        "blockers": [],
        "created_at": now,
        "updated_at": now,
    }
    store["migration_tasks"][record_id] = record
    return _enrich_migration_task(store, record)


def get_migration_tasks(store: dict[str, Any], wave_id: Optional[str] = None,
                        component_id: Optional[str] = None, assignee_id: Optional[str] = None,
                        status: Optional[str] = None, priority: Optional[str] = None,
                        sort_by: str = "due_date", order: str = "asc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store["migration_tasks"].values())

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    items = [_enrich_migration_task(store, i) for i in items]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def _enrich_migration_task(store: dict[str, Any], task: dict) -> dict:
    wave_name = None
    if task.get("wave_id"):
        wave = store["waves"].get(task["wave_id"])
        if wave:
            wave_name = wave.get("name")

    comp_name = None
    if task.get("component_id"):
        comp = store["components"].get(task["component_id"])
        if comp:
            comp_name = comp.get("name")

    assignee_name = None
    if task.get("assignee_id"):
        member = store["team_members"].get(task["assignee_id"])
        if member:
            assignee_name = member.get("name")

    is_overdue = False
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date and status not in ("done", "blocked"):
        if isinstance(due_date, str):
            due_date = datetime.fromisoformat(due_date).date()
        is_overdue = due_date < date.today()

    return {
        **task,
        "wave_name": wave_name,
        "component_name": comp_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue,
    }


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["migration_tasks"].get(task_id)
    if not record:
        return None
    return _enrich_migration_task(store, record)


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdateRequest) -> Optional[dict]:
    record = store["migration_tasks"].get(task_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_migration_task(store, record)


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["migration_tasks"]:
        return False
    del store["migration_tasks"][task_id]
    return True


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdateRequest) -> Optional[dict]:
    record = store["migration_tasks"].get(task_id)
    if not record:
        return None

    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()
    return _enrich_migration_task(store, record)


# Decommission Record functions
def create_decommission_record(store: dict[str, Any], data: DecommissionRecordCreateRequest) -> dict:
    comp = store["components"].get(data.component_id)
    if not comp:
        return {"error": "Component not found"}
    if comp.get("framework") != "angular":
        return {"error": "Only Angular components can be decommissioned"}

    react_comp = store["components"].get(data.react_replacement_id)
    if not react_comp:
        return {"error": "React replacement component not found"}
    if react_comp.get("framework") != "react":
        return {"error": "Replacement must be a React component"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    checklist = data.verification_checklist
    if checklist:
        checklist = [{"item": c.item, "checked": c.checked} for c in checklist]

    record = {
        "id": record_id,
        "component_id": data.component_id,
        "react_replacement_id": data.react_replacement_id,
        "scheduled_date": data.scheduled_date,
        "verification_checklist": checklist or [],
        "notes": data.notes,
        "status": "scheduled",
        "completed_at": None,
        "rollback_reason": None,
        "approved_by_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["decommission_records"][record_id] = record
    return _enrich_decommission_record(store, record)


def get_decommission_records(store: dict[str, Any], component_id: Optional[str] = None,
                             status: Optional[str] = None, sort_by: str = "scheduled_date",
                             order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["decommission_records"].values())

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    items = [_enrich_decommission_record(store, i) for i in items]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def _enrich_decommission_record(store: dict[str, Any], record: dict) -> dict:
    comp = store["components"].get(record.get("component_id"))
    react_comp = store["components"].get(record.get("react_replacement_id"))
    approver = store["team_members"].get(record.get("approved_by_id")) if record.get("approved_by_id") else None

    return {
        **record,
        "component_name": comp.get("name") if comp else None,
        "react_replacement_name": react_comp.get("name") if react_comp else None,
        "approved_by_name": approver.get("name") if approver else None,
    }


def get_decommission_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["decommission_records"].get(record_id)
    if not record:
        return None
    return _enrich_decommission_record(store, record)


def update_decommission_record(store: dict[str, Any], record_id: str, data: DecommissionRecordUpdateRequest) -> Optional[dict]:
    record = store["decommission_records"].get(record_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "verification_checklist" in update_data and update_data["verification_checklist"]:
        update_data["verification_checklist"] = [
            {"item": c.item, "checked": c.checked} for c in data.verification_checklist
        ]

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_decommission_record(store, record)


def execute_decommission(store: dict[str, Any], record_id: str) -> dict:
    record = store["decommission_records"].get(record_id)
    if not record:
        return {"error": "Decommission record not found"}

    checklist = record.get("verification_checklist", [])
    if checklist:
        unchecked = [c for c in checklist if not c.get("checked")]
        if unchecked:
            return {"error": "All checklist items must be checked before execution"}

    record["status"] = "completed"
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()

    comp = store["components"].get(record.get("component_id"))
    if comp:
        comp["status"] = "decommissioned"
        comp["updated_at"] = datetime.utcnow()

    return _enrich_decommission_record(store, record)


def rollback_decommission(store: dict[str, Any], record_id: str, data: RollbackRequest) -> dict:
    record = store["decommission_records"].get(record_id)
    if not record:
        return {"error": "Decommission record not found"}

    record["status"] = "rolled_back"
    record["rollback_reason"] = data.reason
    record["updated_at"] = datetime.utcnow()

    comp = store["components"].get(record.get("component_id"))
    if comp:
        comp["status"] = "migrated"
        comp["updated_at"] = datetime.utcnow()

    return _enrich_decommission_record(store, record)


# Seed data function
def seed_data() -> None:
    store = get_store()

    if store["waves"]:
        return

    now = datetime.utcnow()
    today = date.today()

    # Create Waves
    wave1_id = str(uuid.uuid4())
    store["waves"][wave1_id] = {
        "id": wave1_id,
        "name": "Wave 1 - Foundation",
        "description": "Initial migration of core shared components and utilities",
        "wave_number": 1,
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=30),
        "status": "in_progress",
        "target_migration_percent": 25.0,
        "actual_migration_percent": 15.0,
        "objectives": ["Migrate shared UI components", "Setup React architecture", "Establish testing patterns"],
        "created_at": now,
        "updated_at": now,
    }

    wave2_id = str(uuid.uuid4())
    store["waves"][wave2_id] = {
        "id": wave2_id,
        "name": "Wave 2 - Feature Modules",
        "description": "Migration of major feature modules",
        "wave_number": 2,
        "start_date": today + timedelta(days=31),
        "end_date": today + timedelta(days=90),
        "status": "planned",
        "target_migration_percent": 60.0,
        "actual_migration_percent": 0.0,
        "objectives": ["Migrate user management", "Migrate reporting module", "Migrate dashboard"],
        "created_at": now,
        "updated_at": now,
    }

    # Create Applications
    app1_id = str(uuid.uuid4())
    store["applications"][app1_id] = {
        "id": app1_id,
        "name": "Customer Portal",
        "description": "Main customer-facing web application",
        "repository_url": "https://github.com/company/customer-portal",
        "wave_id": wave1_id,
        "status": "in_progress",
        "priority": "critical",
        "lines_of_code": 150000,
        "owner_name": "Sarah Chen",
        "created_at": now,
        "updated_at": now,
    }

    app2_id = str(uuid.uuid4())
    store["applications"][app2_id] = {
        "id": app2_id,
        "name": "Admin Dashboard",
        "description": "Internal administration dashboard",
        "repository_url": "https://github.com/company/admin-dashboard",
        "wave_id": wave1_id,
        "status": "not_started",
        "priority": "high",
        "lines_of_code": 75000,
        "owner_name": "Mike Rodriguez",
        "created_at": now,
        "updated_at": now,
    }

    # Create Components
    comp1_id = str(uuid.uuid4())
    store["components"][comp1_id] = {
        "id": comp1_id,
        "name": "HeaderComponent",
        "description": "Main application header with navigation",
        "application_id": app1_id,
        "framework": "angular",
        "component_type": "shared",
        "status": "migrating",
        "file_path": "src/app/shared/header/header.component.ts",
        "lines_of_code": 450,
        "complexity_score": 6,
        "test_coverage_percent": 85.0,
        "react_equivalent_id": None,
        "created_at": now,
        "updated_at": now,
    }

    comp2_id = str(uuid.uuid4())
    store["components"][comp2_id] = {
        "id": comp2_id,
        "name": "Header",
        "description": "React version of header component",
        "application_id": app1_id,
        "framework": "react",
        "component_type": "shared",
        "status": "active",
        "file_path": "src/components/Header/Header.tsx",
        "lines_of_code": 380,
        "complexity_score": 5,
        "test_coverage_percent": 92.0,
        "react_equivalent_id": None,
        "created_at": now,
        "updated_at": now,
    }

    store["components"][comp1_id]["react_equivalent_id"] = comp2_id

    comp3_id = str(uuid.uuid4())
    store["components"][comp3_id] = {
        "id": comp3_id,
        "name": "DataTableComponent",
        "description": "Reusable data table with sorting and pagination",
        "application_id": app1_id,
        "framework": "angular",
        "component_type": "shared",
        "status": "active",
        "file_path": "src/app/shared/data-table/data-table.component.ts",
        "lines_of_code": 890,
        "complexity_score": 8,
        "test_coverage_percent": 78.0,
        "react_equivalent_id": None,
        "created_at": now,
        "updated_at": now,
    }

    comp4_id = str(uuid.uuid4())
    store["components"][comp4_id] = {
        "id": comp4_id,
        "name": "UserProfileComponent",
        "description": "User profile page component",
        "application_id": app1_id,
        "framework": "angular",
        "component_type": "page",
        "status": "migrated",
        "file_path": "src/app/pages/user-profile/user-profile.component.ts",
        "lines_of_code": 520,
        "complexity_score": 5,
        "test_coverage_percent": 90.0,
        "react_equivalent_id": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create Team Members
    member1_id = str(uuid.uuid4())
    store["team_members"][member1_id] = {
        "id": member1_id,
        "name": "Alice Johnson",
        "email": "alice.johnson@company.com",
        "role": "tech_lead",
        "team": "Frontend Platform",
        "react_skill_level": "expert",
        "angular_skill_level": "expert",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    member2_id = str(uuid.uuid4())
    store["team_members"][member2_id] = {
        "id": member2_id,
        "name": "Bob Smith",
        "email": "bob.smith@company.com",
        "role": "developer",
        "team": "Frontend Platform",
        "react_skill_level": "intermediate",
        "angular_skill_level": "advanced",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    member3_id = str(uuid.uuid4())
    store["team_members"][member3_id] = {
        "id": member3_id,
        "name": "Carol Williams",
        "email": "carol.williams@company.com",
        "role": "developer",
        "team": "Customer Portal",
        "react_skill_level": "beginner",
        "angular_skill_level": "advanced",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create Training Modules
    module1_id = str(uuid.uuid4())
    store["training_modules"][module1_id] = {
        "id": module1_id,
        "name": "React Fundamentals",
        "description": "Introduction to React concepts including JSX, components, and props",
        "skill_level": "beginner",
        "category": "fundamentals",
        "duration_hours": 8.0,
        "order_index": 1,
        "content_url": "https://learning.company.com/react-fundamentals",
        "is_required": True,
        "created_at": now,
        "updated_at": now,
    }

    module2_id = str(uuid.uuid4())
    store["training_modules"][module2_id] = {
        "id": module2_id,
        "name": "React Hooks Deep Dive",
        "description": "Advanced hooks patterns including useState, useEffect, useContext, and custom hooks",
        "skill_level": "intermediate",
        "category": "hooks",
        "duration_hours": 12.0,
        "order_index": 2,
        "content_url": "https://learning.company.com/react-hooks",
        "is_required": True,
        "created_at": now,
        "updated_at": now,
    }

    module3_id = str(uuid.uuid4())
    store["training_modules"][module3_id] = {
        "id": module3_id,
        "name": "State Management with Redux",
        "description": "Redux toolkit and state management patterns",
        "skill_level": "intermediate",
        "category": "state_management",
        "duration_hours": 10.0,
        "order_index": 3,
        "content_url": "https://learning.company.com/redux",
        "is_required": False,
        "created_at": now,
        "updated_at": now,
    }

    # Create Training Progress
    progress1_id = str(uuid.uuid4())
    store["training_progress"][progress1_id] = {
        "id": progress1_id,
        "member_id": member2_id,
        "module_id": module1_id,
        "status": "completed",
        "progress_percent": 100.0,
        "started_at": now - timedelta(days=14),
        "completed_at": now - timedelta(days=7),
        "score": 95,
        "created_at": now,
        "updated_at": now,
    }

    progress2_id = str(uuid.uuid4())
    store["training_progress"][progress2_id] = {
        "id": progress2_id,
        "member_id": member2_id,
        "module_id": module2_id,
        "status": "in_progress",
        "progress_percent": 60.0,
        "started_at": now - timedelta(days=5),
        "completed_at": None,
        "score": None,
        "created_at": now,
        "updated_at": now,
    }

    progress3_id = str(uuid.uuid4())
    store["training_progress"][progress3_id] = {
        "id": progress3_id,
        "member_id": member3_id,
        "module_id": module1_id,
        "status": "in_progress",
        "progress_percent": 30.0,
        "started_at": now - timedelta(days=3),
        "completed_at": None,
        "score": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create Feature Flags
    flag1_id = str(uuid.uuid4())
    store["feature_flags"][flag1_id] = {
        "id": flag1_id,
        "name": "React Header",
        "key": "use-react-header",
        "description": "Enable React version of header component",
        "component_id": comp2_id,
        "status": "rollout",
        "rollout_percentage": 50,
        "target_environments": ["development", "staging"],
        "created_at": now,
        "updated_at": now,
    }

    flag2_id = str(uuid.uuid4())
    store["feature_flags"][flag2_id] = {
        "id": flag2_id,
        "name": "React User Profile",
        "key": "use-react-user-profile",
        "description": "Enable React version of user profile page",
        "component_id": None,
        "status": "enabled",
        "rollout_percentage": 100,
        "target_environments": ["development", "staging", "production"],
        "created_at": now,
        "updated_at": now,
    }

    # Create Migration Tasks
    task1_id = str(uuid.uuid4())
    store["migration_tasks"][task1_id] = {
        "id": task1_id,
        "task_number": "MIG-001",
        "title": "Migrate HeaderComponent to React",
        "description": "Convert Angular HeaderComponent to React with feature parity",
        "wave_id": wave1_id,
        "component_id": comp1_id,
        "assignee_id": member2_id,
        "status": "in_progress",
        "priority": "high",
        "estimated_hours": 16.0,
        "actual_hours": 12.0,
        "due_date": today + timedelta(days=7),
        "blockers": [],
        "created_at": now,
        "updated_at": now,
    }

    task2_id = str(uuid.uuid4())
    store["migration_tasks"][task2_id] = {
        "id": task2_id,
        "task_number": "MIG-002",
        "title": "Migrate DataTableComponent to React",
        "description": "Convert Angular DataTableComponent to React with all sorting/filtering features",
        "wave_id": wave1_id,
        "component_id": comp3_id,
        "assignee_id": member3_id,
        "status": "todo",
        "priority": "medium",
        "estimated_hours": 24.0,
        "actual_hours": None,
        "due_date": today + timedelta(days=14),
        "blockers": [],
        "created_at": now,
        "updated_at": now,
    }

    task3_id = str(uuid.uuid4())
    store["migration_tasks"][task3_id] = {
        "id": task3_id,
        "task_number": "MIG-003",
        "title": "Setup React testing infrastructure",
        "description": "Configure Jest, React Testing Library, and parallel testing setup",
        "wave_id": wave1_id,
        "component_id": None,
        "assignee_id": member1_id,
        "status": "review",
        "priority": "critical",
        "estimated_hours": 8.0,
        "actual_hours": 10.0,
        "due_date": today - timedelta(days=2),
        "blockers": [],
        "created_at": now,
        "updated_at": now,
    }

    # Create Quality Gates
    gate1_id = str(uuid.uuid4())
    store["quality_gates"][gate1_id] = {
        "id": gate1_id,
        "name": "Code Coverage Gate",
        "description": "Minimum code coverage requirement for migrated components",
        "wave_id": wave1_id,
        "gate_type": "code_coverage",
        "threshold_value": 80.0,
        "threshold_operator": "gte",
        "is_blocking": True,
        "created_at": now,
        "updated_at": now,
    }

    gate2_id = str(uuid.uuid4())
    store["quality_gates"][gate2_id] = {
        "id": gate2_id,
        "name": "Performance Gate",
        "description": "React component must not be slower than Angular equivalent",
        "wave_id": wave1_id,
        "gate_type": "performance",
        "threshold_value": 100.0,
        "threshold_operator": "lte",
        "is_blocking": True,
        "created_at": now,
        "updated_at": now,
    }

    # Create Dependencies
    dep1_id = str(uuid.uuid4())
    store["dependencies"][dep1_id] = {
        "id": dep1_id,
        "source_component_id": comp1_id,
        "target_component_id": None,
        "dependency_type": "npm",
        "package_name": "@angular/material",
        "version": "^15.0.0",
        "is_blocking": False,
        "react_alternative": "@mui/material",
        "migration_notes": "Replace Angular Material with MUI components",
        "created_at": now,
        "updated_at": now,
    }

    dep2_id = str(uuid.uuid4())
    store["dependencies"][dep2_id] = {
        "id": dep2_id,
        "source_component_id": comp3_id,
        "target_component_id": comp1_id,
        "dependency_type": "internal",
        "package_name": None,
        "version": None,
        "is_blocking": True,
        "react_alternative": None,
        "migration_notes": "DataTable depends on Header for context",
        "created_at": now,
        "updated_at": now,
    }

    # Create Test Suites
    suite1_id = str(uuid.uuid4())
    store["test_suites"][suite1_id] = {
        "id": suite1_id,
        "name": "Header Parity Tests",
        "description": "Parallel tests comparing Angular and React header outputs",
        "angular_component_id": comp1_id,
        "react_component_id": comp2_id,
        "test_type": "visual",
        "status": "passed",
        "pass_rate": 95.0,
        "total_runs": 12,
        "last_run_at": now - timedelta(hours=2),
        "created_at": now,
        "updated_at": now,
    }