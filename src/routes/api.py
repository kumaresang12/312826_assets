from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    StudentRequest, StudentResponse, StudentListResponse,
    ChecklistItemResponse, ChecklistItemUpdate,
    DocumentRequest, DocumentResponse, DocumentListResponse, DocumentUpdate,
    IntegrationRequest, IntegrationResponse,
    DashboardStatsResponse, SyncResponse
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Student Routes
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: str = Query(default=None),
    status: str = Query(default=None),
    enrollment_term: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search=search, status=status, 
                           enrollment_term=enrollment_term, page=page, page_size=page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.get("/students/{id}/checklist", response_model=List[ChecklistItemResponse])
def get_student_checklist(id: str, store: dict[str, Any] = Depends(get_store)):
    # Verify student exists
    if not core.get_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_checklist(store, id)

@router.patch("/students/{id}/checklist/{item_id}", response_model=ChecklistItemResponse)
def update_checklist_item(
    id: str, 
    item_id: str, 
    body: ChecklistItemUpdate, 
    store: dict[str, Any] = Depends(get_store)
):
    item = core.update_checklist_item(store, id, item_id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return item

# Document Routes
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    student_id: str = Query(default=None),
    document_type: str = Query(default=None),
    status: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, student_id=student_id, document_type=document_type,
                            status=status, page=page, page_size=page_size)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_document(store, body)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document(id: str, body: DocumentUpdate, store: dict[str, Any] = Depends(get_store)):
    document = core.update_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.delete("/documents/{id}", status_code=204)
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_document(store, id):
        raise HTTPException(status_code=404, detail="Document not found")

# Integration Routes
@router.get("/integrations", response_model=List[IntegrationResponse])
def get_integrations(
    system_type: str = Query(default=None),
    status: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_integrations(store, system_type=system_type, status=status)

@router.post("/integrations", response_model=IntegrationResponse, status_code=201)
def create_integration(body: IntegrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_integration(store, body)

@router.get("/integrations/{id}", response_model=IntegrationResponse)
def get_integration(id: str, store: dict[str, Any] = Depends(get_store)):
    integration = core.get_integration(store, id)
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")
    return integration

@router.put("/integrations/{id}", response_model=IntegrationResponse)
def update_integration(id: str, body: IntegrationRequest, store: dict[str, Any] = Depends(get_store)):
    integration = core.update_integration(store, id, body)
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")
    return integration

@router.delete("/integrations/{id}", status_code=204)
def delete_integration(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_integration(store, id):
        raise HTTPException(status_code=404, detail="Integration not found")

@router.post("/integrations/{id}/sync", response_model=SyncResponse)
def sync_integration(id: str, body: dict = None, store: dict[str, Any] = Depends(get_store)):
    sync_result = core.sync_integration(store, id, body)
    if not sync_result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return sync_result

# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)