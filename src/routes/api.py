from datetime import datetime
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WorkOrderCreate, WorkOrderUpdate, WorkOrderResponse, WorkOrderListResponse,
    StartWorkOrderRequest, CompleteWorkOrderRequest, HoldWorkOrderRequest, ResumeWorkOrderRequest,
    StationSignoffCreate, StationSignoffUpdate, StationSignoffResponse, StationSignoffListResponse,
    QualityCheckCreate, QualityCheckUpdate, QualityCheckResponse, QualityCheckListResponse,
    MaterialIssueCreate, MaterialIssueUpdate, MaterialIssueResponse, MaterialIssueListResponse,
    ResolveMaterialIssueRequest,
    DefectCodeCreate, DefectCodeUpdate, DefectCodeResponse, DefectCodeListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Work Orders
@router.get("/work-orders", response_model=WorkOrderListResponse)
def list_work_orders(
    status: Optional[str] = Query(default=None),
    priority: Optional[int] = Query(default=None, ge=1, le=5),
    line_id: Optional[str] = Query(default=None, max_length=10),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_work_orders(
        store, status=status, priority=priority, line_id=line_id,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/work-orders", response_model=WorkOrderResponse, status_code=201)
def create_work_order(
    body: WorkOrderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_work_order(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/work-orders/{work_order_id}", response_model=WorkOrderResponse)
def get_work_order(
    work_order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_work_order(store, work_order_id)
    if not result:
        raise HTTPException(status_code=404, detail="Work order not found")
    return result


@router.put("/work-orders/{work_order_id}", response_model=WorkOrderResponse)
def update_work_order(
    work_order_id: str,
    body: WorkOrderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_work_order(store, work_order_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Work order not found")
    return result


@router.delete("/work-orders/{work_order_id}", status_code=204)
def delete_work_order(
    work_order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_work_order(store, work_order_id)
    if not success:
        raise HTTPException(status_code=404, detail="Work order not found")
    return None


@router.post("/work-orders/{work_order_id}/start", response_model=WorkOrderResponse)
def start_work_order(
    work_order_id: str,
    body: StartWorkOrderRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.start_work_order(store, work_order_id, body.operator_id)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/work-orders/{work_order_id}/complete", response_model=WorkOrderResponse)
def complete_work_order(
    work_order_id: str,
    body: CompleteWorkOrderRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.complete_work_order(
        store, work_order_id, body.operator_id, body.quantity_good, body.quantity_scrap
    )
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/work-orders/{work_order_id}/hold", response_model=WorkOrderResponse)
def hold_work_order(
    work_order_id: str,
    body: HoldWorkOrderRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.hold_work_order(store, work_order_id, body.supervisor_id, body.hold_reason)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/work-orders/{work_order_id}/resume", response_model=WorkOrderResponse)
def resume_work_order(
    work_order_id: str,
    body: ResumeWorkOrderRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.resume_work_order(store, work_order_id, body.supervisor_id)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Station Signoffs
@router.get("/station-signoffs", response_model=StationSignoffListResponse)
def list_station_signoffs(
    work_order_id: Optional[str] = Query(default=None),
    station_id: Optional[str] = Query(default=None, max_length=10),
    operator_id: Optional[str] = Query(default=None, max_length=10),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_station_signoffs(
        store, work_order_id=work_order_id, station_id=station_id,
        operator_id=operator_id, status=status, page=page, page_size=page_size
    )


@router.post("/station-signoffs", response_model=StationSignoffResponse, status_code=201)
def create_station_signoff(
    body: StationSignoffCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_station_signoff(store, body)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/station-signoffs/{signoff_id}", response_model=StationSignoffResponse)
def get_station_signoff(
    signoff_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_station_signoff(store, signoff_id)
    if not result:
        raise HTTPException(status_code=404, detail="Station signoff not found")
    return result


@router.put("/station-signoffs/{signoff_id}", response_model=StationSignoffResponse)
def update_station_signoff(
    signoff_id: str,
    body: StationSignoffUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_station_signoff(store, signoff_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Station signoff not found")
    return result


@router.delete("/station-signoffs/{signoff_id}", status_code=204)
def delete_station_signoff(
    signoff_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_station_signoff(store, signoff_id)
    if not success:
        raise HTTPException(status_code=404, detail="Station signoff not found")
    return None


# Quality Checks
@router.get("/quality-checks", response_model=QualityCheckListResponse)
def list_quality_checks(
    work_order_id: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    defect_severity: Optional[str] = Query(default=None),
    disposition: Optional[str] = Query(default=None),
    inspector_id: Optional[str] = Query(default=None, max_length=10),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_checks(
        store, work_order_id=work_order_id, result=result,
        defect_severity=defect_severity, disposition=disposition,
        inspector_id=inspector_id, page=page, page_size=page_size
    )


@router.post("/quality-checks", response_model=QualityCheckResponse, status_code=201)
def create_quality_check(
    body: QualityCheckCreate,
    store: dict[str, Any] = Depends(get_store),
):
    qc_result = core.create_quality_check(store, body)
    if "error" in qc_result:
        if qc_result.get("code") == 404:
            raise HTTPException(status_code=404, detail=qc_result["error"])
        if qc_result.get("code") == 422:
            raise HTTPException(status_code=422, detail=qc_result["error"])
        raise HTTPException(status_code=400, detail=qc_result["error"])
    return qc_result


@router.get("/quality-checks/{quality_check_id}", response_model=QualityCheckResponse)
def get_quality_check(
    quality_check_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_quality_check(store, quality_check_id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality check not found")
    return result


@router.put("/quality-checks/{quality_check_id}", response_model=QualityCheckResponse)
def update_quality_check(
    quality_check_id: str,
    body: QualityCheckUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_quality_check(store, quality_check_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Quality check not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/quality-checks/{quality_check_id}", status_code=204)
def delete_quality_check(
    quality_check_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_quality_check(store, quality_check_id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality check not found")
    return None


# Material Issues
@router.get("/material-issues", response_model=MaterialIssueListResponse)
def list_material_issues(
    work_order_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    issue_type: Optional[str] = Query(default=None),
    station_id: Optional[str] = Query(default=None, max_length=10),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_material_issues(
        store, work_order_id=work_order_id, status=status,
        issue_type=issue_type, station_id=station_id,
        search=search, page=page, page_size=page_size
    )


@router.post("/material-issues", response_model=MaterialIssueResponse, status_code=201)
def create_material_issue(
    body: MaterialIssueCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_material_issue(store, body)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/material-issues/{issue_id}", response_model=MaterialIssueResponse)
def get_material_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_material_issue(store, issue_id)
    if not result:
        raise HTTPException(status_code=404, detail="Material issue not found")
    return result


@router.put("/material-issues/{issue_id}", response_model=MaterialIssueResponse)
def update_material_issue(
    issue_id: str,
    body: MaterialIssueUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_material_issue(store, issue_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Material issue not found")
    return result


@router.delete("/material-issues/{issue_id}", status_code=204)
def delete_material_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_material_issue(store, issue_id)
    if not success:
        raise HTTPException(status_code=404, detail="Material issue not found")
    return None


@router.post("/material-issues/{issue_id}/resolve", response_model=MaterialIssueResponse)
def resolve_material_issue(
    issue_id: str,
    body: ResolveMaterialIssueRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.resolve_material_issue(store, issue_id, body.resolved_by, body.resolution_notes)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Defect Codes
@router.get("/defect-codes", response_model=DefectCodeListResponse)
def list_defect_codes(
    category: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defect_codes(
        store, category=category, is_active=is_active, page=page, page_size=page_size
    )


@router.post("/defect-codes", response_model=DefectCodeResponse, status_code=201)
def create_defect_code(
    body: DefectCodeCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_defect_code(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/defect-codes/{defect_code_id}", response_model=DefectCodeResponse)
def get_defect_code(
    defect_code_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect_code(store, defect_code_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect code not found")
    return result


@router.put("/defect-codes/{defect_code_id}", response_model=DefectCodeResponse)
def update_defect_code(
    defect_code_id: str,
    body: DefectCodeUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_defect_code(store, defect_code_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Defect code not found")
    return result


@router.delete("/defect-codes/{defect_code_id}", status_code=204)
def delete_defect_code(
    defect_code_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_defect_code(store, defect_code_id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect code not found")
    return None


# Dashboard
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)