from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    IncidentResponse, 
    IncidentListResponse,
    KbDraftCreateRequest,
    KbDraftUpdateRequest,
    KbDraftResponse,
    KbDraftListResponse,
    MetricsResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}

@router.get("/incidents", response_model=IncidentListResponse)
def get_incidents(
    priority: Optional[str] = Query(None, regex="^(P1|P2|P3|P4)$"),
    status: Optional[str] = Query(None, regex="^(new|in_progress|resolved|closed)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """Get incidents with optional filtering and pagination"""
    return core.get_incidents(store, priority, status, page, page_size)

@router.get("/incidents/{id}", response_model=IncidentResponse)
def get_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get incident by ID"""
    incident = core.get_incident(store, id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

@router.get("/kb-drafts", response_model=KbDraftListResponse)
def get_kb_drafts(
    status: Optional[str] = Query(None, regex="^(pending|manual_review|approved|rejected)$"),
    accuracy_min: Optional[int] = Query(None, ge=0, le=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """Get KB drafts with optional filtering and pagination"""
    return core.get_kb_drafts(store, status, accuracy_min, page, page_size)

@router.post("/kb-drafts", response_model=KbDraftResponse, status_code=201)
def create_kb_draft(
    body: KbDraftCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    """Generate KB draft from incident"""
    # Check if incident exists
    incident = core.get_incident(store, body.incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    
    # Check if incident is eligible for KB draft generation
    if not core.is_incident_eligible(incident):
        raise HTTPException(
            status_code=400, 
            detail="Incident is not eligible for KB draft generation. Only P1/P2 incidents or incidents with 5+ occurrences are eligible."
        )
    
    return core.create_kb_draft(store, body.incident_id)

@router.get("/kb-drafts/{id}", response_model=KbDraftResponse)
def get_kb_draft(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get KB draft by ID"""
    draft = core.get_kb_draft(store, id)
    if not draft:
        raise HTTPException(status_code=404, detail="KB draft not found")
    return draft

@router.put("/kb-drafts/{id}", response_model=KbDraftResponse)
def update_kb_draft(
    id: str,
    body: KbDraftUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    """Update KB draft"""
    draft = core.update_kb_draft(store, id, body)
    if not draft:
        raise HTTPException(status_code=404, detail="KB draft not found")
    return draft

@router.delete("/kb-drafts/{id}", status_code=204)
def delete_kb_draft(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete KB draft"""
    success = core.delete_kb_draft(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="KB draft not found")

@router.get("/metrics", response_model=MetricsResponse)
def get_metrics(
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    """Get KB quality metrics"""
    return core.get_metrics(store, date_from, date_to)