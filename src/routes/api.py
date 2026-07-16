from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TestSuiteRequest, TestSuiteResponse, TestSuiteListResponse, TestSuiteUpdate,
    TestExecutionRequest, TestExecutionResponse, TestExecutionListResponse, TestExecutionStatusUpdate,
    FrameworkConfigRequest, FrameworkConfigResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Test Suite Endpoints
@router.get("/test-suites", response_model=TestSuiteListResponse)
def get_test_suites(
    service_name: Optional[str] = Query(None),
    test_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_suites(
        store, service_name=service_name, test_type=test_type, status=status,
        page=page, page_size=page_size
    )

@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_test_suite(store, body)

@router.get("/test-suites/{id}", response_model=TestSuiteResponse)
def get_test_suite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_suite(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result

@router.put("/test-suites/{id}", response_model=TestSuiteResponse)
def update_test_suite(
    id: str,
    body: TestSuiteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_suite(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result

@router.delete("/test-suites/{id}", status_code=204)
def delete_test_suite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_suite(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test suite not found")

# Test Execution Endpoints
@router.get("/test-executions", response_model=TestExecutionListResponse)
def get_test_executions(
    test_suite_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    environment: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_executions(
        store, test_suite_id=test_suite_id, status=status, environment=environment,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.post("/test-executions", response_model=TestExecutionResponse, status_code=201)
def create_test_execution(
    body: TestExecutionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_test_execution(store, body)

@router.get("/test-executions/{id}", response_model=TestExecutionResponse)
def get_test_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_execution(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result

@router.patch("/test-executions/{id}", response_model=TestExecutionResponse)
def update_test_execution_status(
    id: str,
    body: TestExecutionStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_execution_status(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result

# Framework Config Endpoints
@router.get("/framework-configs", response_model=List[FrameworkConfigResponse])
def get_framework_configs(
    environment: Optional[str] = Query(None),
    config_type: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_framework_configs(store, environment=environment, config_type=config_type)

@router.post("/framework-configs", response_model=FrameworkConfigResponse, status_code=201)
def create_framework_config(
    body: FrameworkConfigRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_framework_config(store, body)

@router.get("/framework-configs/{id}", response_model=FrameworkConfigResponse)
def get_framework_config(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_framework_config(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Framework configuration not found")
    return result

@router.put("/framework-configs/{id}", response_model=FrameworkConfigResponse)
def update_framework_config(
    id: str,
    body: FrameworkConfigRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_framework_config(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Framework configuration not found")
    return result

@router.delete("/framework-configs/{id}", status_code=204)
def delete_framework_config(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_framework_config(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Framework configuration not found")

# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    environment: Optional[str] = Query(None),
    days: int = Query(30, ge=1, le=90),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, environment=environment, days=days)