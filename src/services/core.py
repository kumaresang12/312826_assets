import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import (
    TestSuiteRequest, TestSuiteUpdate,
    TestExecutionRequest, TestExecutionStatusUpdate,
    FrameworkConfigRequest
)
from src.database import get_store

# Collection keys
TEST_SUITES_COLLECTION = "test_suites"
TEST_EXECUTIONS_COLLECTION = "test_executions"
FRAMEWORK_CONFIGS_COLLECTION = "framework_configs"

# Test Suite Functions
def create_test_suite(store: dict[str, Any], data: TestSuiteRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "current_coverage": 0.0,
        "last_execution_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_SUITES_COLLECTION][record_id] = record
    return record

def get_test_suites(store: dict[str, Any], service_name: str = None, test_type: str = None,
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TEST_SUITES_COLLECTION].values())
    
    # Apply filters
    if service_name:
        items = [i for i in items if i.get("service_name") == service_name]
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by updated_at DESC
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    
    # Calculate coverage for each suite
    for item in items:
        item["current_coverage"] = _calculate_coverage(store, item["id"])
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_test_suite(store: dict[str, Any], suite_id: str) -> Optional[dict]:
    record = store[TEST_SUITES_COLLECTION].get(suite_id)
    if record:
        record = record.copy()
        record["current_coverage"] = _calculate_coverage(store, suite_id)
        # Find last execution
        executions = [e for e in store[TEST_EXECUTIONS_COLLECTION].values() 
                     if e.get("test_suite_id") == suite_id]
        if executions:
            last_execution = max(executions, key=lambda e: e.get("started_at", datetime.min))
            record["last_execution_id"] = last_execution["id"]
    return record

def update_test_suite(store: dict[str, Any], suite_id: str, data: TestSuiteRequest) -> Optional[dict]:
    record = store[TEST_SUITES_COLLECTION].get(suite_id)
    if not record:
        return None
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate coverage if endpoints changed
    if "endpoints" in update_data:
        record["current_coverage"] = _calculate_coverage(store, suite_id)
    
    return record

def delete_test_suite(store: dict[str, Any], suite_id: str) -> bool:
    if suite_id not in store[TEST_SUITES_COLLECTION]:
        return False
    
    # Check for running executions
    running_executions = [e for e in store[TEST_EXECUTIONS_COLLECTION].values()
                         if e.get("test_suite_id") == suite_id and e.get("status") == "running"]
    if running_executions:
        # For this implementation, we'll allow deletion and cancel running executions
        for execution in running_executions:
            execution["status"] = "cancelled"
            execution["completed_at"] = datetime.utcnow()
            execution["updated_at"] = datetime.utcnow()
    
    del store[TEST_SUITES_COLLECTION][suite_id]
    return True

# Test Execution Functions
def create_test_execution(store: dict[str, Any], data: TestExecutionRequest) -> dict:
    # Verify test suite exists
    if data.test_suite_id not in store[TEST_SUITES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Test suite not found")
    
    # Check for running executions on same suite
    running_executions = [e for e in store[TEST_EXECUTIONS_COLLECTION].values()
                         if e.get("test_suite_id") == data.test_suite_id and e.get("status") == "running"]
    if running_executions:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Test suite already has a running execution")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get test suite info for denormalization
    test_suite = store[TEST_SUITES_COLLECTION][data.test_suite_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "test_suite_name": test_suite["name"],
        "service_name": test_suite["service_name"],
        "status": "running",
        "result_summary": None,
        "duration_seconds": None,
        "tests_total": None,
        "tests_passed": None,
        "tests_failed": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_EXECUTIONS_COLLECTION][record_id] = record
    
    # Update test suite's last_execution_id
    test_suite["last_execution_id"] = record_id
    test_suite["updated_at"] = now
    
    return record

def get_test_executions(store: dict[str, Any], test_suite_id: str = None, status: str = None,
                       environment: str = None, date_from: str = None, date_to: str = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TEST_EXECUTIONS_COLLECTION].values())
    
    # Apply filters
    if test_suite_id:
        items = [i for i in items if i.get("test_suite_id") == test_suite_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from.replace('Z', '+00:00')).date()
            items = [i for i in items if i.get("started_at") and i["started_at"].date() >= from_date]
        except ValueError:
            pass
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to.replace('Z', '+00:00')).date()
            items = [i for i in items if i.get("started_at") and i["started_at"].date() <= to_date]
        except ValueError:
            pass
    
    # Sort by started_at DESC
    items.sort(key=lambda i: i.get("started_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_test_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store[TEST_EXECUTIONS_COLLECTION].get(execution_id)

def update_test_execution_status(store: dict[str, Any], execution_id: str, data: TestExecutionStatusUpdate) -> Optional[dict]:
    record = store[TEST_EXECUTIONS_COLLECTION].get(execution_id)
    if not record:
        return None
    
    # Validate status transitions
    current_status = record.get("status")
    new_status = data.status
    
    if current_status != "running" and new_status in ["passed", "failed", "cancelled"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid status transition")
    
    # Update status and result summary
    record["status"] = new_status
    if data.result_summary is not None:
        record["result_summary"] = data.result_summary
    
    # Set completed_at and calculate duration for terminal states
    if new_status in ["passed", "failed", "cancelled"]:
        now = datetime.utcnow()
        record["completed_at"] = now
        if record.get("started_at"):
            duration = (now - record["started_at"]).total_seconds()
            record["duration_seconds"] = int(duration)
        
        # Extract test counts from result summary if available
        if data.result_summary:
            record["tests_total"] = data.result_summary.get("tests_total")
            record["tests_passed"] = data.result_summary.get("tests_passed")
            record["tests_failed"] = data.result_summary.get("tests_failed")
    
    record["updated_at"] = datetime.utcnow()
    
    # Update test suite coverage if execution completed
    if new_status in ["passed", "failed"]:
        test_suite_id = record.get("test_suite_id")
        if test_suite_id and test_suite_id in store[TEST_SUITES_COLLECTION]:
            suite = store[TEST_SUITES_COLLECTION][test_suite_id]
            suite["current_coverage"] = _calculate_coverage(store, test_suite_id)
            suite["updated_at"] = datetime.utcnow()
    
    return record

# Framework Config Functions
def create_framework_config(store: dict[str, Any], data: FrameworkConfigRequest) -> dict:
    # Check unique constraint on (name, environment)
    existing = [c for c in store[FRAMEWORK_CONFIGS_COLLECTION].values()
                if c.get("name") == data.name and c.get("environment") == data.environment]
    if existing:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Configuration with this name already exists for the environment")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[FRAMEWORK_CONFIGS_COLLECTION][record_id] = record
    return record

def get_framework_configs(store: dict[str, Any], environment: str = None, config_type: str = None) -> list[dict]:
    items = list(store[FRAMEWORK_CONFIGS_COLLECTION].values())
    
    # Filter by active configs only
    items = [i for i in items if i.get("is_active", True)]
    
    # Apply filters
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    if config_type:
        items = [i for i in items if i.get("config_type") == config_type]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    return items

def get_framework_config(store: dict[str, Any], config_id: str) -> Optional[dict]:
    return store[FRAMEWORK_CONFIGS_COLLECTION].get(config_id)

def update_framework_config(store: dict[str, Any], config_id: str, data: FrameworkConfigRequest) -> Optional[dict]:
    record = store[FRAMEWORK_CONFIGS_COLLECTION].get(config_id)
    if not record:
        return None
    
    # Check unique constraint if name or environment changed
    if data.name != record.get("name") or data.environment != record.get("environment"):
        existing = [c for c in store[FRAMEWORK_CONFIGS_COLLECTION].values()
                   if c.get("id") != config_id and 
                   c.get("name") == data.name and c.get("environment") == data.environment]
        if existing:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Configuration with this name already exists for the environment")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_framework_config(store: dict[str, Any], config_id: str) -> bool:
    if config_id not in store[FRAMEWORK_CONFIGS_COLLECTION]:
        return False
    del store[FRAMEWORK_CONFIGS_COLLECTION][config_id]
    return True

# Dashboard Stats Functions
def get_dashboard_stats(store: dict[str, Any], environment: str = None, days: int = 30) -> dict:
    # Get date range
    today = date.today()
    start_date = today - timedelta(days=days)
    
    # Get all data
    test_suites = list(store[TEST_SUITES_COLLECTION].values())
    executions = list(store[TEST_EXECUTIONS_COLLECTION].values())
    
    # Filter executions by date range
    recent_executions = [
        e for e in executions
        if e.get("started_at") and e["started_at"].date() >= start_date
    ]
    
    # Filter by environment if specified
    if environment:
        recent_executions = [e for e in recent_executions if e.get("environment") == environment]
    
    # Calculate stats
    total_test_suites = len(test_suites)
    active_test_suites = len([s for s in test_suites if s.get("status") == "active"])
    total_executions = len(recent_executions)
    
    # Success rate
    completed_executions = [e for e in recent_executions if e.get("status") in ["passed", "failed"]]
    passed_executions = [e for e in completed_executions if e.get("status") == "passed"]
    success_rate = (len(passed_executions) / len(completed_executions) * 100) if completed_executions else 0.0
    
    # Average execution time
    finished_executions = [e for e in recent_executions if e.get("duration_seconds") is not None]
    avg_execution_time = (
        sum(e["duration_seconds"] for e in finished_executions) / len(finished_executions)
        if finished_executions else 0.0
    )
    
    # Coverage percentage (average of all test suites)
    coverages = [_calculate_coverage(store, s["id"]) for s in test_suites]
    coverage_percentage = sum(coverages) / len(coverages) if coverages else 0.0
    
    # Recent executions (last 10)
    recent_executions.sort(key=lambda e: e.get("started_at", datetime.min), reverse=True)
    recent_executions_limited = recent_executions[:10]
    
    return {
        "total_test_suites": total_test_suites,
        "active_test_suites": active_test_suites,
        "total_executions": total_executions,
        "success_rate": round(success_rate, 2),
        "avg_execution_time": round(avg_execution_time, 2),
        "coverage_percentage": round(coverage_percentage, 2),
        "recent_executions": recent_executions_limited
    }

# Helper Functions
def _calculate_coverage(store: dict[str, Any], suite_id: str) -> float:
    """Calculate test coverage for a test suite based on recent execution results."""
    suite = store[TEST_SUITES_COLLECTION].get(suite_id)
    if not suite:
        return 0.0
    
    endpoints = suite.get("endpoints", [])
    if not endpoints:
        return 0.0
    
    # Find the most recent completed execution
    executions = [e for e in store[TEST_EXECUTIONS_COLLECTION].values()
                 if e.get("test_suite_id") == suite_id and e.get("status") in ["passed", "failed"]]
    
    if not executions:
        return 0.0
    
    latest_execution = max(executions, key=lambda e: e.get("completed_at", datetime.min))
    
    # Calculate coverage based on passed tests vs total endpoints
    tests_passed = latest_execution.get("tests_passed", 0)
    total_endpoints = len(endpoints)
    
    if total_endpoints == 0:
        return 0.0
    
    return min((tests_passed / total_endpoints) * 100, 100.0)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed test suites
    if not store[TEST_SUITES_COLLECTION]:
        from datetime import timedelta
        
        # Create sample test suites
        suite_data = [
            {
                "name": "User Authentication API Tests",
                "description": "Comprehensive testing of user authentication endpoints",
                "service_name": "auth-service",
                "test_type": "functional",
                "endpoints": ["/api/auth/login", "/api/auth/logout", "/api/auth/refresh", "/api/auth/register"],
                "configuration": {"timeout": 30, "retry_count": 3},
                "status": "active"
            },
            {
                "name": "Payment Processing Contract Tests",
                "description": "Contract testing for payment processing API",
                "service_name": "payment-service",
                "test_type": "contract",
                "endpoints": ["/api/payments/create", "/api/payments/refund", "/api/payments/status"],
                "configuration": {"schema_validation": True, "mock_provider": "wiremock"},
                "status": "active"
            },
            {
                "name": "Order Management Performance Tests",
                "description": "Load testing for order management system",
                "service_name": "order-service",
                "test_type": "performance",
                "endpoints": ["/api/orders", "/api/orders/{id}", "/api/orders/search"],
                "configuration": {"concurrent_users": 100, "duration": 300},
                "status": "active"
            },
            {
                "name": "Notification Service Reliability Tests",
                "description": "Reliability testing for notification delivery",
                "service_name": "notification-service",
                "test_type": "reliability",
                "endpoints": ["/api/notifications/send", "/api/notifications/status"],
                "configuration": {"failure_rate": 0.01, "retry_policy": "exponential_backoff"},
                "status": "disabled"
            }
        ]
        
        for data in suite_data:
            from src.schemas import TestSuiteRequest
            suite_request = TestSuiteRequest(**data)
            create_test_suite(store, suite_request)
    
    # Seed test executions
    if not store[TEST_EXECUTIONS_COLLECTION]:
        suite_ids = list(store[TEST_SUITES_COLLECTION].keys())
        
        if suite_ids:
            execution_data = [
                {
                    "test_suite_id": suite_ids[0],
                    "environment": "dev",
                    "triggered_by": "CI/CD Pipeline",
                    "execution_parameters": {"branch": "main", "commit": "abc123"}
                },
                {
                    "test_suite_id": suite_ids[1],
                    "environment": "staging",
                    "triggered_by": "manual",
                    "execution_parameters": {"test_data_set": "staging_v1"}
                },
                {
                    "test_suite_id": suite_ids[0],
                    "environment": "production",
                    "triggered_by": "scheduler",
                    "execution_parameters": {"scheduled": True}
                }
            ]
            
            for i, data in enumerate(execution_data):
                from src.schemas import TestExecutionRequest, TestExecutionStatusUpdate
                execution_request = TestExecutionRequest(**data)
                execution = create_test_execution(store, execution_request)
                
                # Complete some executions with sample results
                if i < 2:
                    status_update = TestExecutionStatusUpdate(
                        status="passed" if i == 0 else "failed",
                        result_summary={
                            "tests_total": 10,
                            "tests_passed": 10 if i == 0 else 7,
                            "tests_failed": 0 if i == 0 else 3,
                            "execution_time": 45.2 if i == 0 else 52.1
                        }
                    )
                    update_test_execution_status(store, execution["id"], status_update)
    
    # Seed framework configs
    if not store[FRAMEWORK_CONFIGS_COLLECTION]:
        config_data = [
            {
                "name": "Default Timeout",
                "description": "Default timeout configuration for all test types",
                "config_type": "timeout",
                "environment": "dev",
                "config_value": {"request_timeout": 30, "connection_timeout": 10},
                "is_active": True
            },
            {
                "name": "Retry Policy",
                "description": "Retry configuration for flaky tests",
                "config_type": "retry",
                "environment": "staging",
                "config_value": {"max_retries": 3, "backoff_factor": 2, "retry_statuses": [500, 502, 503]},
                "is_active": True
            },
            {
                "name": "Performance Thresholds",
                "description": "Performance test thresholds",
                "config_type": "threshold",
                "environment": "production",
                "config_value": {"response_time_p95": 200, "error_rate": 0.01, "throughput": 1000},
                "is_active": True
            },
            {
                "name": "Slack Integration",
                "description": "Slack notification configuration",
                "config_type": "integration",
                "environment": "production",
                "config_value": {"webhook_url": "https://hooks.slack.com/services/...", "channel": "#testing"},
                "is_active": False
            }
        ]
        
        for data in config_data:
            from src.schemas import FrameworkConfigRequest
            config_request = FrameworkConfigRequest(**data)
            create_framework_config(store, config_request)