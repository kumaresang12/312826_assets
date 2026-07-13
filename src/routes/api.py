from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date
from src.database import get_store
from src.schemas import (
    CandidateRequest, CandidateResponse, CandidateUpdate,
    PositionRequest, PositionResponse, PositionUpdate,
    InterviewRequest, InterviewResponse, InterviewUpdate
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Candidates
@router.get("/candidates")
def get_candidates(
    status: Optional[str] = Query(None, regex="^(new|screening|assessment|interview|offer|hired|rejected)$"),
    tier: Optional[str] = Query(None, regex="^(entry|senior|surge)$"),
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_candidates(
        store, 
        status=status,
        tier=tier,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/candidates", response_model=CandidateResponse, status_code=201)
def create_candidate(
    body: CandidateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_candidate(store, body)

@router.get("/candidates/{id}", response_model=CandidateResponse)
def get_candidate(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    candidate = core.get_candidate(store, id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Not found")
    return candidate

@router.put("/candidates/{id}", response_model=CandidateResponse)
def update_candidate(
    id: str,
    body: CandidateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    candidate = core.update_candidate(store, id, body)
    if not candidate:
        raise HTTPException(status_code=404, detail="Not found")
    return candidate

@router.delete("/candidates/{id}", status_code=204)
def delete_candidate(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_candidate(store, id):
        raise HTTPException(status_code=404, detail="Not found")

# Positions
@router.get("/positions")
def get_positions(
    status: Optional[str] = Query(None, regex="^(open|paused|filled|cancelled)$"),
    tier: Optional[str] = Query(None, regex="^(entry|senior|surge)$"),
    department: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_positions(
        store,
        status=status,
        tier=tier,
        department=department,
        page=page,
        page_size=page_size
    )

@router.post("/positions", response_model=PositionResponse, status_code=201)
def create_position(
    body: PositionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_position(store, body)

@router.get("/positions/{id}", response_model=PositionResponse)
def get_position(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    position = core.get_position(store, id)
    if not position:
        raise HTTPException(status_code=404, detail="Not found")
    return position

@router.put("/positions/{id}", response_model=PositionResponse)
def update_position(
    id: str,
    body: PositionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    position = core.update_position(store, id, body)
    if not position:
        raise HTTPException(status_code=404, detail="Not found")
    return position

# Interviews
@router.get("/interviews")
def get_interviews(
    status: Optional[str] = Query(None, regex="^(scheduled|completed|cancelled|no_show)$"),
    interviewer_id: Optional[str] = None,
    candidate_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_interviews(
        store,
        status=status,
        interviewer_id=interviewer_id,
        candidate_id=candidate_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )

@router.post("/interviews", response_model=InterviewResponse, status_code=201)
def create_interview(
    body: InterviewRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_interview(store, body)

@router.get("/interviews/{id}", response_model=InterviewResponse)
def get_interview(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    interview = core.get_interview(store, id)
    if not interview:
        raise HTTPException(status_code=404, detail="Not found")
    return interview

@router.put("/interviews/{id}", response_model=InterviewResponse)
def update_interview(
    id: str,
    body: InterviewRequest,
    store: dict[str, Any] = Depends(get_store)
):
    interview = core.update_interview(store, id, body)
    if not interview:
        raise HTTPException(status_code=404, detail="Not found")
    return interview

# Dashboard
@router.get("/dashboard/metrics")
def get_dashboard_metrics(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_metrics(store)