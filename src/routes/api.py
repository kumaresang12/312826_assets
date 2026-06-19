from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TestSuiteCreate, TestSuiteUpdate, TestSuiteResponse, TestSuiteListResponse,
    TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestCaseListResponse,
    TestExecutionCreate, TestExecutionResponse, TestExecutionListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Test Suites
@router.get("/test-suites", response_model=TestSuiteListResponse)
def list_test_suites(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_test_suites(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_test_suite(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Test suite with this name already exists")
    return result


@router.get("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def get_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_suite(store, test_suite_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.put("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def update_test_suite(
    test_suite_id: str,
    body: TestSuiteUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_suite(store, test_suite_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Test suite with this name already exists")
    return result


@router.delete("/test-suites/{test_suite_id}", status_code=204)
def delete_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_test_suite(store, test_suite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return None


# Test Cases
@router.get("/test-cases", response_model=TestCaseListResponse)
def list_test_cases(
    search: Optional[str] = Query(default=None, max_length=100),
    test_suite_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_test_cases(
        store,
        search=search,
        test_suite_id=test_suite_id,
        priority=priority,
        test_type=test_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(
    body: TestCaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_test_case(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.get("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def get_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_case(store, test_case_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.put("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def update_test_case(
    test_case_id: str,
    body: TestCaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_case(store, test_case_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    if result == "suite_not_found":
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.delete("/test-cases/{test_case_id}", status_code=204)
def delete_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_test_case(store, test_case_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


# Test Executions
@router.get("/test-executions", response_model=TestExecutionListResponse)
def list_test_executions(
    test_case_id: Optional[str] = Query(default=None),
    test_suite_id: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    executed_after: Optional[str] = Query(default=None),
    executed_before: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_test_executions(
        store,
        test_case_id=test_case_id,
        test_suite_id=test_suite_id,
        result_filter=result,
        executed_after=executed_after,
        executed_before=executed_before,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-executions", response_model=TestExecutionResponse, status_code=201)
def create_test_execution(
    body: TestExecutionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_test_execution(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.get("/test-executions/{test_execution_id}", response_model=TestExecutionResponse)
def get_test_execution(
    test_execution_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_execution(store, test_execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result


@router.delete("/test-executions/{test_execution_id}", status_code=204)
def delete_test_execution(
    test_execution_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_test_execution(store, test_execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return None


# Dashboard
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)