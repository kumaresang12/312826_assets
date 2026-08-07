from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    ReviewActionRequest, ProgramCreate, ProgramUpdate, ProgramResponse,
    DocumentCreate, DocumentResponse, DashboardStatsResponse,
    PaginatedApplications, PaginatedPrograms, PaginatedDocuments
)
from src.services import core

router = APIRouter()


# Application endpoints
@router.get("/applications", response_model=PaginatedApplications)
def list_applications(
    status: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    intake_term: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_applications(
        store,
        status=status,
        program_id=program_id,
        intake_term=intake_term,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_application(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.delete("/applications/{id}", status_code=204)
def delete_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["message"])
    return None


@router.post("/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.post("/applications/{id}/review", response_model=ApplicationResponse)
def review_application(
    id: str,
    body: ReviewActionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.review_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return result


# Program endpoints
@router.get("/programs", response_model=PaginatedPrograms)
def list_programs(
    search: Optional[str] = Query(default=None, max_length=255),
    level: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_programs(
        store,
        search=search,
        level=level,
        is_active=is_active,
        page=page,
        page_size=page_size
    )


@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(
    body: ProgramCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_program(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/programs/{id}", response_model=ProgramResponse)
def get_program(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_program(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.put("/programs/{id}", response_model=ProgramResponse)
def update_program(
    id: str,
    body: ProgramUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_program(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.delete("/programs/{id}", status_code=204)
def delete_program(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_program(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["message"])
    return None


# Document endpoints
@router.get("/documents", response_model=PaginatedDocuments)
def list_documents(
    application_id: str = Query(...),
    document_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_documents(
        store,
        application_id=application_id,
        document_type=document_type,
        page=page,
        page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.upload_document(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["message"])
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)