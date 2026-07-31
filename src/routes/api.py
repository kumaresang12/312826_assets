from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    ScenarioResponse, ScenarioUpdate, ScenarioListResponse, ValidationResult,
    ExecutionCreate, ExecutionResponse, ExecutionListResponse,
    MetricsResponse, EndpointMetricsResponse, DashboardSummary
)
from src.services import core

router = APIRouter()


@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Scenario endpoints
@router.get("/scenarios", response_model=ScenarioListResponse)
def list_scenarios(
    search: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_scenarios(
        store,
        search=search,
        type_filter=type,
        status_filter=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/scenarios", response_model=ScenarioResponse, status_code=201)
async def create_scenario(
    name: str = Form(...),
    type: str = Form(...),
    description: Optional[str] = Form(default=None),
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    file_content = await file.read()
    file_size = len(file_content)
    
    # Validate file size based on type
    max_sizes = {
        "jmeter": 52428800,   # 50MB
        "postman": 10485760,  # 10MB
        "har": 104857600      # 100MB
    }
    
    if type not in max_sizes:
        raise HTTPException(status_code=400, detail=f"Invalid type: {type}")
    
    if file_size > max_sizes[type]:
        raise HTTPException(
            status_code=400, 
            detail=f"File size exceeds maximum allowed for {type} ({max_sizes[type]} bytes)"
        )
    
    if file_size <= 0:
        raise HTTPException(status_code=400, detail="File cannot be empty")
    
    return core.create_scenario(
        store,
        name=name,
        description=description,
        scenario_type=type,
        file_name=file.filename or "unknown",
        file_size=file_size,
        file_content=file_content
    )


@router.get("/scenarios/{scenario_id}", response_model=ScenarioResponse)
def get_scenario(scenario_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_scenario(store, scenario_id)
    if not result:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return result


@router.put("/scenarios/{scenario_id}", response_model=ScenarioResponse)
def update_scenario(
    scenario_id: str,
    data: ScenarioUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_scenario(store, scenario_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return result


@router.delete("/scenarios/{scenario_id}", status_code=204)
def delete_scenario(scenario_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_scenario(store, scenario_id)
    if not success:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return None


@router.post("/scenarios/{scenario_id}/validate", response_model=ValidationResult)
def validate_scenario(scenario_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.validate_scenario(store, scenario_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return result


# Execution endpoints
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    scenario_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_executions(
        store,
        scenario_id=scenario_id,
        status_filter=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/executions", response_model=ExecutionResponse, status_code=201)
def create_execution(
    data: ExecutionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify scenario exists
    scenario = core.get_scenario(store, data.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    
    # Verify scenario is validated
    if scenario.get("status") != "validated":
        raise HTTPException(status_code=400, detail="Scenario must be validated before execution")
    
    return core.create_execution(store, data)


@router.get("/executions/{execution_id}", response_model=ExecutionResponse)
def get_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.delete("/executions/{execution_id}", status_code=204)
def delete_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    execution = core.get_execution(store, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    
    if execution.get("status") not in ["completed", "failed", "cancelled"]:
        raise HTTPException(status_code=400, detail="Can only delete completed, failed, or cancelled executions")
    
    core.delete_execution(store, execution_id)
    return None


@router.post("/executions/{execution_id}/cancel", response_model=ExecutionResponse)
def cancel_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    execution = core.get_execution(store, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    
    if execution.get("status") != "running":
        raise HTTPException(status_code=400, detail="Can only cancel running executions")
    
    result = core.cancel_execution(store, execution_id)
    return result


@router.get("/executions/{execution_id}/metrics", response_model=MetricsResponse)
def get_execution_metrics(
    execution_id: str,
    window_seconds: int = Query(default=60, ge=10, le=300),
    store: dict[str, Any] = Depends(get_store)
):
    execution = core.get_execution(store, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    
    return core.get_execution_metrics(store, execution_id, window_seconds)


@router.get("/executions/{execution_id}/metrics/endpoints", response_model=EndpointMetricsResponse)
def get_endpoint_metrics(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    execution = core.get_execution(store, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    
    return core.get_endpoint_metrics(store, execution_id)


# Dashboard endpoints
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)