import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    UtilityCreate, UtilityUpdate,
    MigrationJobCreate, MigrationJobUpdate,
    TestResultCreate
)

_UTILITIES = "utilities"
_MIGRATION_JOBS = "migration_jobs"
_TEST_RESULTS = "test_results"

# Job number counter
_job_counter = {"count": 0}


def _next_job_number(store: dict[str, Any]) -> str:
    existing_count = len(store[_MIGRATION_JOBS])
    _job_counter["count"] = max(_job_counter["count"], existing_count) + 1
    return f"JOB-{_job_counter['count']:04d}"


def _check_utility_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for uid, utility in store[_UTILITIES].items():
        if uid != exclude_id and utility.get("name", "").lower() == name_lower:
            return False
    return True


# Utility Functions
def create_utility(store: dict[str, Any], data: UtilityCreate) -> Optional[dict]:
    if not _check_utility_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "source_path": data.source_path,
        "commands": data.commands or [],
        "flags": data.flags or [],
        "exit_codes": data.exit_codes or [],
        "risk_level": data.risk_level,
        "priority": data.priority,
        "status": "pending",
        "dependencies": data.dependencies or [],
        "created_at": now,
        "updated_at": now,
    }
    store[_UTILITIES][record_id] = record
    return record


def get_utility(store: dict[str, Any], utility_id: str) -> Optional[dict]:
    return store[_UTILITIES].get(utility_id)


def get_utilities(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_UTILITIES].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if risk_level:
        items = [i for i in items if i.get("risk_level") == risk_level]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_utility(store: dict[str, Any], utility_id: str, data: UtilityUpdate) -> Optional[Any]:
    record = store[_UTILITIES].get(utility_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record["name"]:
        if not _check_utility_name_unique(store, update_data["name"], utility_id):
            return "name_conflict"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_utility(store: dict[str, Any], utility_id: str) -> bool:
    if utility_id not in store[_UTILITIES]:
        return False
    
    jobs_to_delete = [
        jid for jid, job in store[_MIGRATION_JOBS].items()
        if job.get("utility_id") == utility_id
    ]
    for jid in jobs_to_delete:
        results_to_delete = [
            rid for rid, result in store[_TEST_RESULTS].items()
            if result.get("job_id") == jid
        ]
        for rid in results_to_delete:
            del store[_TEST_RESULTS][rid]
        del store[_MIGRATION_JOBS][jid]
    
    del store[_UTILITIES][utility_id]
    return True


# Migration Job Functions
def create_migration_job(store: dict[str, Any], data: MigrationJobCreate) -> Optional[dict]:
    utility = store[_UTILITIES].get(data.utility_id)
    if not utility:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    job_number = _next_job_number(store)
    
    record = {
        "id": record_id,
        "utility_id": data.utility_id,
        "utility_name": utility.get("name"),
        "job_number": job_number,
        "status": "queued",
        "progress_percent": 0,
        "worker_count": data.worker_count,
        "notes": data.notes,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_JOBS][record_id] = record
    return record


def get_migration_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    job = store[_MIGRATION_JOBS].get(job_id)
    if not job:
        return None
    
    utility = store[_UTILITIES].get(job.get("utility_id"))
    job["utility_name"] = utility.get("name") if utility else None
    return job


def get_migration_jobs(
    store: dict[str, Any],
    utility_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MIGRATION_JOBS].values())
    
    for item in items:
        utility = store[_UTILITIES].get(item.get("utility_id"))
        item["utility_name"] = utility.get("name") if utility else None
    
    if utility_id:
        items = [i for i in items if i.get("utility_id") == utility_id]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_migration_job(store: dict[str, Any], job_id: str, data: MigrationJobUpdate) -> Optional[dict]:
    record = store[_MIGRATION_JOBS].get(job_id)
    if not record:
        return None
    
    old_status = record.get("status")
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    new_status = record.get("status")
    if old_status != "running" and new_status == "running":
        record["started_at"] = now
    
    if new_status in ("completed", "failed") and old_status not in ("completed", "failed"):
        record["completed_at"] = now
    
    if new_status == "completed" and record.get("progress_percent") == 100:
        test_results = [
            r for r in store[_TEST_RESULTS].values()
            if r.get("job_id") == job_id
        ]
        all_passed = all(r.get("passed") for r in test_results) if test_results else False
        
        if all_passed:
            utility = store[_UTILITIES].get(record.get("utility_id"))
            if utility:
                utility["status"] = "migrated"
                utility["updated_at"] = now
    
    record["updated_at"] = now
    
    utility = store[_UTILITIES].get(record.get("utility_id"))
    record["utility_name"] = utility.get("name") if utility else None
    
    return record


def delete_migration_job(store: dict[str, Any], job_id: str) -> bool:
    if job_id not in store[_MIGRATION_JOBS]:
        return False
    
    results_to_delete = [
        rid for rid, result in store[_TEST_RESULTS].items()
        if result.get("job_id") == job_id
    ]
    for rid in results_to_delete:
        del store[_TEST_RESULTS][rid]
    
    del store[_MIGRATION_JOBS][job_id]
    return True


# Test Result Functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[dict]:
    job = store[_MIGRATION_JOBS].get(data.job_id)
    if not job:
        return None
    
    utility = store[_UTILITIES].get(job.get("utility_id"))
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "job_id": data.job_id,
        "utility_id": job.get("utility_id"),
        "utility_name": utility.get("name") if utility else None,
        "test_name": data.test_name,
        "test_command": data.test_command,
        "passed": data.passed,
        "cpp_output": data.cpp_output,
        "python_output": data.python_output,
        "cpp_exit_code": data.cpp_exit_code,
        "python_exit_code": data.python_exit_code,
        "execution_time_ms": data.execution_time_ms,
        "diff_details": data.diff_details,
        "created_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return record


def get_test_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    result = store[_TEST_RESULTS].get(result_id)
    if not result:
        return None
    
    job = store[_MIGRATION_JOBS].get(result.get("job_id"))
    if job:
        utility = store[_UTILITIES].get(job.get("utility_id"))
        result["utility_id"] = job.get("utility_id")
        result["utility_name"] = utility.get("name") if utility else None
    
    return result


def get_test_results(
    store: dict[str, Any],
    job_id: Optional[str] = None,
    utility_id: Optional[str] = None,
    passed: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_RESULTS].values())
    
    for item in items:
        job = store[_MIGRATION_JOBS].get(item.get("job_id"))
        if job:
            utility = store[_UTILITIES].get(job.get("utility_id"))
            item["utility_id"] = job.get("utility_id")
            item["utility_name"] = utility.get("name") if utility else None
    
    if job_id:
        items = [i for i in items if i.get("job_id") == job_id]
    
    if utility_id:
        items = [i for i in items if i.get("utility_id") == utility_id]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_test_result(store: dict[str, Any], result_id: str) -> bool:
    if result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][result_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    utilities = list(store[_UTILITIES].values())
    jobs = list(store[_MIGRATION_JOBS].values())
    tests = list(store[_TEST_RESULTS].values())
    
    utilities_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "validated": 0
    }
    for u in utilities:
        status = u.get("status")
        if status in utilities_by_status:
            utilities_by_status[status] += 1
    
    utilities_by_risk = {
        "low": 0,
        "medium": 0,
        "high": 0
    }
    for u in utilities:
        risk = u.get("risk_level")
        if risk in utilities_by_risk:
            utilities_by_risk[risk] += 1
    
    jobs_by_status = {
        "queued": 0,
        "running": 0,
        "completed": 0,
        "failed": 0
    }
    for j in jobs:
        status = j.get("status")
        if status in jobs_by_status:
            jobs_by_status[status] += 1
    
    total_tests = len(tests)
    tests_passed = sum(1 for t in tests if t.get("passed"))
    tests_failed = total_tests - tests_passed
    
    overall_pass_rate = (tests_passed / total_tests * 100) if total_tests > 0 else 0.0
    
    return {
        "total_utilities": len(utilities),
        "utilities_by_status": utilities_by_status,
        "utilities_by_risk": utilities_by_risk,
        "total_jobs": len(jobs),
        "jobs_by_status": jobs_by_status,
        "total_tests": total_tests,
        "tests_passed": tests_passed,
        "tests_failed": tests_failed,
        "overall_pass_rate": round(overall_pass_rate, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_UTILITIES]:
        return
    
    utility1_id = str(uuid.uuid4())
    utility2_id = str(uuid.uuid4())
    utility3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[_UTILITIES][utility1_id] = {
        "id": utility1_id,
        "name": "file-parser",
        "description": "C++ utility for parsing configuration files with complex nested structures",
        "source_path": "/src/tools/file_parser.cpp",
        "commands": ["parse", "validate", "convert"],
        "flags": ["-f", "--format", "-o", "--output", "-v", "--verbose"],
        "exit_codes": [0, 1, 2, 255],
        "risk_level": "medium",
        "priority": 7,
        "status": "in_progress",
        "dependencies": ["libconfig", "boost-filesystem"],
        "created_at": now,
        "updated_at": now,
    }
    
    store[_UTILITIES][utility2_id] = {
        "id": utility2_id,
        "name": "log-analyzer",
        "description": "High-performance log analysis tool for production systems",
        "source_path": "/src/tools/log_analyzer.cpp",
        "commands": ["analyze", "filter", "export", "stats"],
        "flags": ["-i", "--input", "-p", "--pattern", "-t", "--threads"],
        "exit_codes": [0, 1, 3],
        "risk_level": "high",
        "priority": 9,
        "status": "pending",
        "dependencies": ["re2", "glog", "zlib"],
        "created_at": now,
        "updated_at": now,
    }
    
    store[_UTILITIES][utility3_id] = {
        "id": utility3_id,
        "name": "config-validator",
        "description": "Simple configuration file validator",
        "source_path": "/src/tools/config_validator.cpp",
        "commands": ["check", "lint"],
        "flags": ["-c", "--config", "-s", "--strict"],
        "exit_codes": [0, 1],
        "risk_level": "low",
        "priority": 3,
        "status": "validated",
        "dependencies": [],
        "created_at": now,
        "updated_at": now,
    }
    
    job1_id = str(uuid.uuid4())
    job2_id = str(uuid.uuid4())
    _job_counter["count"] = 2
    
    store[_MIGRATION_JOBS][job1_id] = {
        "id": job1_id,
        "utility_id": utility1_id,
        "utility_name": "file-parser",
        "job_number": "JOB-0001",
        "status": "running",
        "progress_percent": 65,
        "worker_count": 4,
        "notes": "Migration in progress, handling edge cases for nested configs",
        "error_message": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_MIGRATION_JOBS][job2_id] = {
        "id": job2_id,
        "utility_id": utility3_id,
        "utility_name": "config-validator",
        "job_number": "JOB-0002",
        "status": "completed",
        "progress_percent": 100,
        "worker_count": 2,
        "notes": "Successfully migrated with full test coverage",
        "error_message": None,
        "started_at": now,
        "completed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    result1_id = str(uuid.uuid4())
    result2_id = str(uuid.uuid4())
    result3_id = str(uuid.uuid4())
    
    store[_TEST_RESULTS][result1_id] = {
        "id": result1_id,
        "job_id": job1_id,
        "utility_id": utility1_id,
        "utility_name": "file-parser",
        "test_name": "parse_simple_config",
        "test_command": "./file-parser parse -f json config.json",
        "passed": True,
        "cpp_output": '{"status": "ok", "items": 5}',
        "python_output": '{"status": "ok", "items": 5}',
        "cpp_exit_code": 0,
        "python_exit_code": 0,
        "execution_time_ms": 45,
        "diff_details": None,
        "created_at": now,
    }
    
    store[_TEST_RESULTS][result2_id] = {
        "id": result2_id,
        "job_id": job1_id,
        "utility_id": utility1_id,
        "utility_name": "file-parser",
        "test_name": "parse_nested_config",
        "test_command": "./file-parser parse -f yaml nested.yaml",
        "passed": False,
        "cpp_output": '{"level1": {"level2": {"value": 42}}}',
        "python_output": '{"level1": {"level2": {"value": "42"}}}',
        "cpp_exit_code": 0,
        "python_exit_code": 0,
        "execution_time_ms": 78,
        "diff_details": "Type mismatch: expected int, got string at level1.level2.value",
        "created_at": now,
    }
    
    store[_TEST_RESULTS][result3_id] = {
        "id": result3_id,
        "job_id": job2_id,
        "utility_id": utility3_id,
        "utility_name": "config-validator",
        "test_name": "validate_strict_mode",
        "test_command": "./config-validator check -s config.ini",
        "passed": True,
        "cpp_output": "Validation passed: 0 errors, 0 warnings",
        "python_output": "Validation passed: 0 errors, 0 warnings",
        "cpp_exit_code": 0,
        "python_exit_code": 0,
        "execution_time_ms": 12,
        "diff_details": None,
        "created_at": now,
    }