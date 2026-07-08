from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Request
from src.database import get_store
from src.schemas import (
    StudentLookupRequest, StudentResultResponse, ResultPublicationRequest,
    ResultPublicationResponse, ValidationResponse, PublishRequest,
    AuditLogResponse, PaginationResponse, ResultPublicationUpdate
)
from src.services import core

router = APIRouter()

@router.post("/students/lookup", response_model=StudentResultResponse)
def lookup_student_result(
    body: StudentLookupRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.lookup_student_result(
        store, body.roll_number, body.date_of_birth, 
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )
    if not result:
        raise HTTPException(status_code=404, detail="Student result not found")
    return result

@router.get("/results")
def get_results(
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_result_publications(store, status=status, page=page, page_size=page_size)

@router.post("/results", response_model=ResultPublicationResponse, status_code=201)
def create_result_publication(
    body: ResultPublicationRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_result_publication(
        store, body, 
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )

@router.get("/results/{id}", response_model=ResultPublicationResponse)
def get_result_publication(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_result_publication(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Result publication not found")
    return result

@router.put("/results/{id}", response_model=ResultPublicationResponse)
def update_result_publication(
    id: str,
    body: ResultPublicationRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_result_publication(
        store, id, ResultPublicationUpdate(**body.model_dump()),
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )
    if not result:
        raise HTTPException(status_code=404, detail="Result publication not found")
    return result

@router.delete("/results/{id}", status_code=204)
def delete_result_publication(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_result_publication(
        store, id,
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )
    if not success:
        raise HTTPException(status_code=404, detail="Result publication not found")

@router.post("/results/{id}/upload", response_model=ValidationResponse)
def upload_csv_file(
    id: str,
    file: UploadFile = File(...),
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    if not file.filename or not file.filename.endswith('.csv'):
        raise HTTPException(status_code=422, detail="File must be a CSV")
    
    result = core.upload_csv_file(
        store, id, file,
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )
    if not result:
        raise HTTPException(status_code=404, detail="Result publication not found")
    return result

@router.post("/results/{id}/validate", response_model=ValidationResponse)
def validate_result_data(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.validate_result_data(
        store, id,
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )
    if not result:
        raise HTTPException(status_code=404, detail="Result publication not found")
    return result

@router.post("/results/{id}/publish", response_model=ResultPublicationResponse)
def publish_results(
    id: str,
    body: Optional[PublishRequest] = None,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    scheduled_at = body.scheduled_at if body else None
    result = core.publish_results(
        store, id, scheduled_at,
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )
    if not result:
        raise HTTPException(status_code=404, detail="Result publication not found")
    return result

@router.post("/results/{id}/unpublish", response_model=ResultPublicationResponse)
def unpublish_results(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.unpublish_results(
        store, id,
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")
    )
    if not result:
        raise HTTPException(status_code=404, detail="Result publication not found")
    return result

@router.get("/audit-logs")
def get_audit_logs(
    action: Optional[str] = Query(None),
    entity_type: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store, action=action, entity_type=entity_type,
        start_date=start_date, end_date=end_date,
        page=page, page_size=page_size
    )