from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    ForecastCreate, ForecastUpdate, ForecastResponse, ForecastListResponse,
    ForecastVersionCreate, ForecastVersionUpdate, ForecastVersionResponse, ForecastVersionListResponse,
    TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestCaseListResponse,
    TestExecutionCreate, DashboardSummary
)
from src.services import core

router = APIRouter()


# Forecast endpoints
@router.get("/forecasts", response_model=ForecastListResponse)
def list_forecasts(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    business_unit: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_forecasts(
        store,
        search=search,
        status=status,
        business_unit=business_unit,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/forecasts", response_model=ForecastResponse, status_code=201)
def create_forecast(
    body: ForecastCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_forecast(store, body)


@router.get("/forecasts/{forecast_id}", response_model=ForecastResponse)
def get_forecast(
    forecast_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_forecast(store, forecast_id)
    if not result:
        raise HTTPException(status_code=404, detail="Forecast not found")
    return result


@router.put("/forecasts/{forecast_id}", response_model=ForecastResponse)
def update_forecast(
    forecast_id: str,
    body: ForecastUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_forecast(store, forecast_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Forecast not found")
    return result


@router.delete("/forecasts/{forecast_id}", status_code=204)
def delete_forecast(
    forecast_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_forecast(store, forecast_id)
    if not success:
        raise HTTPException(status_code=404, detail="Forecast not found")
    return None


# ForecastVersion endpoints
@router.get("/forecasts/{forecast_id}/versions", response_model=ForecastVersionListResponse)
def list_forecast_versions(
    forecast_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    forecast = core.get_forecast(store, forecast_id)
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
    return core.get_forecast_versions(store, forecast_id, page=page, page_size=page_size)


@router.post("/forecasts/{forecast_id}/versions", response_model=ForecastVersionResponse, status_code=201)
def create_forecast_version(
    forecast_id: str,
    body: ForecastVersionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    forecast = core.get_forecast(store, forecast_id)
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
    return core.create_forecast_version(store, forecast_id, body)


@router.get("/forecast-versions/{version_id}", response_model=ForecastVersionResponse)
def get_forecast_version(
    version_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_forecast_version(store, version_id)
    if not result:
        raise HTTPException(status_code=404, detail="Forecast version not found")
    return result


@router.put("/forecast-versions/{version_id}", response_model=ForecastVersionResponse)
def update_forecast_version(
    version_id: str,
    body: ForecastVersionUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_forecast_version(store, version_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Forecast version not found")
    return result


@router.delete("/forecast-versions/{version_id}", status_code=204)
def delete_forecast_version(
    version_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_forecast_version(store, version_id)
    if not success:
        raise HTTPException(status_code=404, detail="Forecast version not found")
    return None


# TestCase endpoints
@router.get("/test-cases", response_model=TestCaseListResponse)
def list_test_cases(
    search: Optional[str] = Query(default=None, max_length=255),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    forecast_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_cases(
        store,
        search=search,
        test_type=test_type,
        status=status,
        forecast_id=forecast_id,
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
    if body.forecast_id:
        forecast = core.get_forecast(store, body.forecast_id)
        if not forecast:
            raise HTTPException(status_code=404, detail="Forecast not found")
    return core.create_test_case(store, body)


@router.get("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def get_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_case(store, test_case_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.put("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def update_test_case(
    test_case_id: str,
    body: TestCaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    if body.forecast_id:
        forecast = core.get_forecast(store, body.forecast_id)
        if not forecast:
            raise HTTPException(status_code=404, detail="Forecast not found")
    result = core.update_test_case(store, test_case_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.delete("/test-cases/{test_case_id}", status_code=204)
def delete_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_case(store, test_case_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


@router.post("/test-cases/{test_case_id}/execute", response_model=TestCaseResponse, status_code=201)
def execute_test_case(
    test_case_id: str,
    body: TestExecutionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.execute_test_case(store, test_case_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)