from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TestSuiteCreate, TestSuiteUpdate, TestSuiteResponse, TestSuiteListResponse,
    TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestCaseListResponse,
    ExecutionCreate, ExecutionResponse, ExecutionListResponse,
    EnvironmentCreate, EnvironmentUpdate, EnvironmentResponse, EnvironmentListResponse,
)
from src.services import core

router = APIRouter()


# Test Suite Routes
@router.get("/test-suites", response_model=TestSuiteListResponse)
def list_test_suites(
    search: Optional[str] = Query(default=None, max_length=200),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_suites(
        store,
        search=search,
        priority=priority,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_test_suite(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Test suite with this name already exists")
    return result


@router.get("/test-suites/{id}", response_model=TestSuiteResponse)
def get_test_suite(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_suite(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.put("/test-suites/{id}", response_model=TestSuiteResponse)
def update_test_suite(
    id: str,
    body: TestSuiteUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_test_suite(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Test suite with this name already exists")
    return result


@router.delete("/test-suites/{id}", status_code=204)
def delete_test_suite(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_test_suite(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return None


# Test Case Routes
@router.get("/test-cases", response_model=TestCaseListResponse)
def list_test_cases(
    search: Optional[str] = Query(default=None, max_length=200),
    test_suite_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_cases(
        store,
        search=search,
        test_suite_id=test_suite_id,
        priority=priority,
        test_type=test_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(
    body: TestCaseCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_test_case(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.get("/test-cases/{id}", response_model=TestCaseResponse)
def get_test_case(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_case(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.put("/test-cases/{id}", response_model=TestCaseResponse)
def update_test_case(
    id: str,
    body: TestCaseUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_test_case(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.delete("/test-cases/{id}", status_code=204)
def delete_test_case(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_test_case(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


# Execution Routes
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    test_suite_id: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_executions(
        store,
        test_suite_id=test_suite_id,
        environment=environment,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/executions", response_model=ExecutionResponse, status_code=201)
def create_execution(
    body: ExecutionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_execution(store, body)
    if result == "test_suite_not_found":
        raise HTTPException(status_code=404, detail="Test suite not found")
    if result == "environment_not_found":
        raise HTTPException(status_code=404, detail="Environment not found")
    return result


@router.get("/executions/{id}", response_model=ExecutionResponse)
def get_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_execution(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.post("/executions/{id}/abort", response_model=ExecutionResponse)
def abort_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.abort_execution(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Execution cannot be aborted - must be pending or running")
    return result


# Environment Routes
@router.get("/environments", response_model=EnvironmentListResponse)
def list_environments(
    search: Optional[str] = Query(default=None, max_length=200),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_environments(
        store,
        search=search,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/environments", response_model=EnvironmentResponse, status_code=201)
def create_environment(
    body: EnvironmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_environment(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Environment with this name already exists")
    return result


@router.get("/environments/{id}", response_model=EnvironmentResponse)
def get_environment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_environment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    return result


@router.put("/environments/{id}", response_model=EnvironmentResponse)
def update_environment(
    id: str,
    body: EnvironmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_environment(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Environment with this name already exists")
    return result


@router.delete("/environments/{id}", status_code=204)
def delete_environment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_environment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if result == "has_executions":
        raise HTTPException(status_code=400, detail="Cannot delete environment with existing executions")
    return None