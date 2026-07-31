from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import *

router = APIRouter()

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    regulatory_domain: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, search, status, document_type, regulatory_domain, page, page_size)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
async def create_document(
    file: UploadFile = File(...),
    title: str = Form(..., max_length=255),
    description: Optional[str] = Form(default=None, max_length=1000),
    regulatory_domain: str = Form(...),
    tags: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # Parse tags from comma-separated string if provided
    tag_list = []
    if tags:
        tag_list = [tag.strip() for tag in tags.split(",") if tag.strip()][:10]
    
    file_data = await file.read()
    return core.create_document(store, file_data, title, description, regulatory_domain, tag_list, file.filename)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document(id: str, body: DocumentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    document = core.update_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.delete("/documents/{id}", status_code=204)
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_document(store, id):
        raise HTTPException(status_code=404, detail="Document not found")

@router.post("/documents/{id}/reprocess", response_model=DocumentResponse)
def reprocess_document(id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.reprocess_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

# Entity endpoints
@router.get("/entities", response_model=EntityListResponse)
def get_entities(
    search: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    confidence_min: Optional[float] = Query(default=None, ge=0, le=1),
    validation_status: Optional[str] = Query(default=None),
    document_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_entities(store, search, entity_type, confidence_min, validation_status, document_id, page, page_size)

@router.get("/entities/{id}", response_model=EntityResponse)
def get_entity(id: str, store: dict[str, Any] = Depends(get_store)):
    entity = core.get_entity(store, id)
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return entity

@router.put("/entities/{id}", response_model=EntityResponse)
def update_entity(id: str, body: EntityUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    entity = core.update_entity(store, id, body)
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return entity

@router.post("/entities/bulk-validate", response_model=BulkValidateResponse)
def bulk_validate_entities(body: BulkValidateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_validate_entities(store, body)

# Q&A endpoints
@router.post("/qa/search", response_model=QASearchResponse)
def search_qa(body: QASearchRequest, store: dict[str, Any] = Depends(get_store)):
    return core.search_qa(store, body)

@router.get("/qa/sessions", response_model=QASessionListResponse)
def get_qa_sessions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_qa_sessions(store, page, page_size)

@router.post("/qa/sessions", response_model=QASessionResponse, status_code=201)
def create_qa_session(body: QASessionCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_qa_session(store, body)

@router.get("/qa/sessions/{id}", response_model=QASessionResponse)
def get_qa_session(id: str, store: dict[str, Any] = Depends(get_store)):
    session = core.get_qa_session(store, id)
    if not session:
        raise HTTPException(status_code=404, detail="QA session not found")
    return session