from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    LocationCreate,
    LocationUpdate,
    LocationResponse,
    LocationListResponse,
    BulkImportRequest,
    BulkImportResponse,
    ImportValidationResponse,
    TimezoneListResponse,
    AdminLoginRequest,
    AdminLoginResponse,
    AdminLogoutResponse,
    AdminSessionResponse,
    AuditLogListResponse,
)
from src.services import core

router = APIRouter()


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def get_session_token(request: Request) -> Optional[str]:
    return request.cookies.get("admin_session")


@router.get("/locations", response_model=LocationListResponse)
def get_locations(
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: Optional[str] = Query(default="city", enum=["city", "timezone", "created_at"]),
    order: Optional[str] = Query(default="asc", enum=["asc", "desc"]),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_locations(store, search=search, sort_by=sort_by, order=order)


@router.post("/locations", response_model=LocationResponse, status_code=201)
def create_location(
    body: LocationCreate,
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    session = core.get_admin_session(store, session_token) if session_token else None
    if not session or not session.get("authenticated"):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    ip_address = get_client_ip(request)
    result = core.create_location(store, body, ip_address)
    if result is None:
        raise HTTPException(status_code=422, detail="Invalid timezone or duplicate location")
    return result


@router.get("/locations/{id}", response_model=LocationResponse)
def get_location(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_location(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Location not found")
    return result


@router.put("/locations/{id}", response_model=LocationResponse)
def update_location(
    id: str,
    body: LocationUpdate,
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    session = core.get_admin_session(store, session_token) if session_token else None
    if not session or not session.get("authenticated"):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    ip_address = get_client_ip(request)
    result = core.update_location(store, id, body, ip_address)
    if result is None:
        raise HTTPException(status_code=404, detail="Location not found")
    if result == "invalid":
        raise HTTPException(status_code=422, detail="Invalid timezone or duplicate location")
    return result


@router.delete("/locations/{id}", status_code=204)
def delete_location(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    session = core.get_admin_session(store, session_token) if session_token else None
    if not session or not session.get("authenticated"):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    ip_address = get_client_ip(request)
    result = core.delete_location(store, id, ip_address)
    if not result:
        raise HTTPException(status_code=404, detail="Location not found")
    return Response(status_code=204)


@router.post("/locations/bulk-import", response_model=BulkImportResponse, status_code=201)
def bulk_import_locations(
    body: BulkImportRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    session = core.get_admin_session(store, session_token) if session_token else None
    if not session or not session.get("authenticated"):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    ip_address = get_client_ip(request)
    result = core.bulk_import_locations(store, body, ip_address)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid import data format")
    return result


@router.post("/locations/validate-import", response_model=ImportValidationResponse)
def validate_import(
    body: BulkImportRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    session = core.get_admin_session(store, session_token) if session_token else None
    if not session or not session.get("authenticated"):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    result = core.validate_import(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid import data format")
    return result


@router.get("/timezones", response_model=TimezoneListResponse)
def get_timezones(
    search: Optional[str] = Query(default=None, max_length=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_timezones(search=search)


@router.post("/admin/login", response_model=AdminLoginResponse)
def admin_login(
    body: AdminLoginRequest,
    request: Request,
    response: Response,
    store: dict[str, Any] = Depends(get_store),
):
    ip_address = get_client_ip(request)
    
    if not core.check_rate_limit(store, ip_address):
        raise HTTPException(status_code=429, detail="Too many login attempts. Try again later.")
    
    result = core.admin_login(store, body.password, ip_address)
    if result is None:
        raise HTTPException(status_code=401, detail="Invalid password")
    
    response.set_cookie(
        key="admin_session",
        value=result["session_token"],
        httponly=True,
        samesite="lax",
        max_age=1800,
    )
    return {"message": "Login successful", "expires_at": result["expires_at"]}


@router.post("/admin/logout", response_model=AdminLogoutResponse)
def admin_logout(
    request: Request,
    response: Response,
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    ip_address = get_client_ip(request)
    
    if session_token:
        core.admin_logout(store, session_token, ip_address)
    
    response.delete_cookie(key="admin_session")
    return {"message": "Logged out successfully"}


@router.get("/admin/session", response_model=AdminSessionResponse)
def get_admin_session(
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    result = core.get_admin_session(store, session_token)
    if not result or not result.get("authenticated"):
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    return result


@router.get("/admin/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    request: Request,
    limit: int = Query(default=50, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    session_token = get_session_token(request)
    session = core.get_admin_session(store, session_token) if session_token else None
    if not session or not session.get("authenticated"):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    return core.get_audit_logs(store, limit=limit)