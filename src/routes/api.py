from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional

from src.database import get_store
from src.schemas import (
    WorkOrderCreate,
    WorkOrderUpdate,
    WorkOrderResponse,
    WorkOrderListResponse,
    StartTestRequest,
    TestResultCreate,
    TestResultResponse,
    TestResultListResponse,
    InspectionCreate,
    InspectionUpdate,
    InspectionResponse,
    InspectionListResponse,
    CompleteInspectionRequest,
    DefectCreate,
    DefectUpdate,
    DefectResponse,
    DefectListResponse,
    DefectDispositionRequest,
    SerialNumberResponse,
    SerialNumberListResponse,
    QuarantineRequest,
    ReleaseRequest,
    PackVerificationCreate,
    PackVerificationResponse,
    PackVerificationListResponse,
    DefectCodeCreate,
    DefectCodeUpdate,
    DefectCodeResponse,
    DefectCodeListResponse,
    DashboardMetrics,
    DefectSummary,
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# WorkOrder endpoints
@router.get("/work-orders", response_model=WorkOrderListResponse)
def list_work_orders(
    status: Optional[str] = Query(default=None),
    station: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_work_orders(store, status=status, station=station, search=search, page=page, page_size=page_size)


@router.post("/work-orders", response_model=WorkOrderResponse, status_code=201)
def create_work_order(
    body: WorkOrderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_work_order(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Work order number already exists")
    return result


@router.get("/work-orders/{id}", response_model=WorkOrderResponse)
def get_work_order(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_work_order(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Work order not found")
    return result


@router.put("/work-orders/{id}", response_model=WorkOrderResponse)
def update_work_order(
    id: str,
    body: WorkOrderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_work_order(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Work order not found")
    return result


@router.post("/work-orders/{id}/start-test", response_model=WorkOrderResponse)
def start_work_order_test(
    id: str,
    body: StartTestRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.start_work_order_test(store, id, body.operator_id, body.serial_number)
    if result is None:
        raise HTTPException(status_code=404, detail="Work order not found")
    return result


# TestResult endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    work_order_id: Optional[str] = Query(default=None),
    serial_number: Optional[str] = Query(default=None, max_length=50),
    result: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_test_results(store, work_order_id=work_order_id, serial_number=serial_number, result=result, page=page, page_size=page_size)


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_test_result(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Work order not found")
    return result


@router.get("/test-results/{id}", response_model=TestResultResponse)
def get_test_result(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_result(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


# Inspection endpoints
@router.get("/inspections", response_model=InspectionListResponse)
def list_inspections(
    work_order_id: Optional[str] = Query(default=None),
    serial_number: Optional[str] = Query(default=None, max_length=50),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_inspections(store, work_order_id=work_order_id, serial_number=serial_number, status=status, page=page, page_size=page_size)


@router.post("/inspections", response_model=InspectionResponse, status_code=201)
def create_inspection(
    body: InspectionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_inspection(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Work order not found")
    return result


@router.get("/inspections/{id}", response_model=InspectionResponse)
def get_inspection(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_inspection(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Inspection not found")
    return result


@router.put("/inspections/{id}", response_model=InspectionResponse)
def update_inspection(
    id: str,
    body: InspectionUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_inspection(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Inspection not found")
    if result == "completed":
        raise HTTPException(status_code=422, detail="Cannot modify completed inspection")
    return result


@router.post("/inspections/{id}/complete", response_model=InspectionResponse)
def complete_inspection(
    id: str,
    body: CompleteInspectionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.complete_inspection(store, id, body.operator_id, body.password, body.signature_meaning)
    if result is None:
        raise HTTPException(status_code=404, detail="Inspection not found")
    if result == "already_completed":
        raise HTTPException(status_code=422, detail="Inspection already completed")
    if result == "pending_items":
        raise HTTPException(status_code=422, detail="All checklist items must be completed")
    if result == "invalid_credentials":
        raise HTTPException(status_code=422, detail="Invalid credentials")
    return result


# Defect endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    work_order_id: Optional[str] = Query(default=None),
    serial_number: Optional[str] = Query(default=None, max_length=50),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    defect_code: Optional[str] = Query(default=None, max_length=20),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_defects(store, work_order_id=work_order_id, serial_number=serial_number, severity=severity, status=status, defect_code=defect_code, page=page, page_size=page_size)


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_defect(store, body)
    if result == "work_order_not_found":
        raise HTTPException(status_code=404, detail="Work order not found")
    if result == "defect_code_not_found":
        raise HTTPException(status_code=422, detail="Defect code not found")
    return result


@router.get("/defects/{id}", response_model=DefectResponse)
def get_defect(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{id}", response_model=DefectResponse)
def update_defect(
    id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_defect(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.post("/defects/{id}/disposition", response_model=DefectResponse)
def disposition_defect(
    id: str,
    body: DefectDispositionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.disposition_defect(store, id, body.disposition, body.approved_by, body.password, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    if result == "invalid_credentials":
        raise HTTPException(status_code=422, detail="Invalid supervisor credentials")
    return result


# SerialNumber endpoints
@router.get("/serial-numbers", response_model=SerialNumberListResponse)
def list_serial_numbers(
    work_order_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=50),
    status: Optional[str] = Query(default=None),
    is_quarantined: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_serial_numbers(store, work_order_id=work_order_id, search=search, status=status, is_quarantined=is_quarantined, page=page, page_size=page_size)


@router.get("/serial-numbers/{id}", response_model=SerialNumberResponse)
def get_serial_number(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_serial_number(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Serial number not found")
    return result


@router.post("/serial-numbers/{id}/quarantine", response_model=SerialNumberResponse)
def quarantine_serial_number(
    id: str,
    body: QuarantineRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.quarantine_serial_number(store, id, body.reason, body.quarantined_by)
    if result is None:
        raise HTTPException(status_code=404, detail="Serial number not found")
    return result


@router.post("/serial-numbers/{id}/release", response_model=SerialNumberResponse)
def release_serial_number(
    id: str,
    body: ReleaseRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.release_serial_number(store, id, body.released_by, body.password, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Serial number not found")
    if result == "invalid_credentials":
        raise HTTPException(status_code=422, detail="Invalid quality credentials")
    return result


# PackVerification endpoints
@router.get("/pack-verifications", response_model=PackVerificationListResponse)
def list_pack_verifications(
    work_order_id: Optional[str] = Query(default=None),
    container_barcode: Optional[str] = Query(default=None, max_length=50),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_pack_verifications(store, work_order_id=work_order_id, container_barcode=container_barcode, status=status, page=page, page_size=page_size)


@router.post("/pack-verifications", response_model=PackVerificationResponse, status_code=201)
def create_pack_verification(
    body: PackVerificationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_pack_verification(store, body)
    if result == "serial_not_found":
        raise HTTPException(status_code=404, detail="Serial number not found")
    return result


# DefectCode endpoints
@router.get("/defect-codes", response_model=DefectCodeListResponse)
def list_defect_codes(
    severity: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_defect_codes(store, severity=severity, is_active=is_active, page=page, page_size=page_size)


@router.post("/defect-codes", response_model=DefectCodeResponse, status_code=201)
def create_defect_code(
    body: DefectCodeCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_defect_code(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Defect code already exists")
    return result


@router.get("/defect-codes/{id}", response_model=DefectCodeResponse)
def get_defect_code(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect_code(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect code not found")
    return result


@router.put("/defect-codes/{id}", response_model=DefectCodeResponse)
def update_defect_code(
    id: str,
    body: DefectCodeUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_defect_code(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect code not found")
    return result


@router.delete("/defect-codes/{id}", status_code=204)
def delete_defect_code(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_defect_code(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect code not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/metrics", response_model=DashboardMetrics)
def get_dashboard_metrics(
    shift: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_metrics(store, shift=shift)


@router.get("/dashboard/defect-summary", response_model=DefectSummary)
def get_defect_summary(
    shift: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defect_summary(store, shift=shift)