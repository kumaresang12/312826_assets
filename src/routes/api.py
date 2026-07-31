from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    HealthResponse,
    ClientCreateRequest,
    ClientUpdateRequest,
    ClientResponse,
    ClientCreateResponse,
    ClientListResponse,
    SecretRegenerateResponse,
    ConvertRequest,
    ConvertResponse,
    BatchConvertRequest,
    BatchConvertResponse,
    TimezoneListResponse,
    TimezoneDetailResponse,
    CurrentTimeResponse,
    AuditLogResponse,
    AuditLogListResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def get_health():
    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow(),
        version="1.0.0",
    )


# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def list_clients(
    search: Optional[str] = Query(default=None, max_length=100),
    tier: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(
        store,
        search=search,
        tier=tier,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/clients", response_model=ClientCreateResponse, status_code=201)
def create_client(
    body: ClientCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_client(store, client_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_client(store, client_id)
    if not success:
        raise HTTPException(status_code=404, detail="Client not found")
    return None


@router.post("/clients/{client_id}/regenerate-secret", response_model=SecretRegenerateResponse)
def regenerate_client_secret(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.regenerate_client_secret(store, client_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


# Conversion endpoints
@router.post("/convert", response_model=ConvertResponse)
def convert_timezone(
    body: ConvertRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.convert_timezone(body)
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/convert/batch", response_model=BatchConvertResponse)
def convert_timezone_batch(
    body: BatchConvertRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.convert_timezone_batch(body)


# Timezone endpoints
@router.get("/timezones", response_model=TimezoneListResponse)
def list_timezones(
    search: Optional[str] = Query(default=None, max_length=100),
    region: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_timezones(search=search, region=region)


@router.get("/timezones/{tz_name:path}", response_model=TimezoneDetailResponse)
def get_timezone(
    tz_name: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_timezone_detail(tz_name)
    if result is None:
        raise HTTPException(status_code=404, detail="Timezone not found")
    return result


@router.get("/current", response_model=CurrentTimeResponse)
def get_current_time(
    timezone: str = Query(..., max_length=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_current_time(timezone)
    if result is None:
        raise HTTPException(status_code=404, detail="Timezone not found")
    return result


# Audit Log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    client_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    sort_by: str = Query(default="timestamp"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store,
        client_id=client_id,
        action=action,
        status=status,
        from_date=from_date,
        to_date=to_date,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/audit-logs/{log_id}", response_model=AuditLogResponse)
def get_audit_log(
    log_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_audit_log(store, log_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result