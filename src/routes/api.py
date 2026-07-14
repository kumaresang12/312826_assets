from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    VoterRequest, VoterResponse, VoterUpdate,
    ElectionRequest, ElectionResponse, ElectionUpdate, ElectionResults,
    BallotRequest, BallotResponse,
    AuditLogResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Voter routes
@router.get("/voters")
def get_voters(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    if status and status not in ['pending', 'verified', 'active', 'suspended']:
        raise HTTPException(status_code=400, detail="Invalid status value")
    
    result = core.get_voters(store, search=search, status=status, page=page, page_size=page_size)
    return {
        "voters": result["voters"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/voters", response_model=VoterResponse, status_code=201)
def create_voter(body: VoterRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_voter(store, body)

@router.get("/voters/{id}", response_model=VoterResponse)
def get_voter(id: str, store: dict[str, Any] = Depends(get_store)):
    voter = core.get_voter(store, id)
    if not voter:
        raise HTTPException(status_code=404, detail="Voter not found")
    return voter

@router.put("/voters/{id}", response_model=VoterResponse)
def update_voter(id: str, body: VoterRequest, store: dict[str, Any] = Depends(get_store)):
    voter = core.update_voter(store, id, body)
    if not voter:
        raise HTTPException(status_code=404, detail="Voter not found")
    return voter

@router.post("/voters/{id}/verify", response_model=VoterResponse)
def verify_voter(id: str, store: dict[str, Any] = Depends(get_store)):
    voter = core.verify_voter(store, id)
    if not voter:
        raise HTTPException(status_code=404, detail="Voter not found")
    return voter

# Election routes
@router.get("/elections")
def get_elections(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    if status and status not in ['draft', 'scheduled', 'active', 'completed', 'cancelled']:
        raise HTTPException(status_code=400, detail="Invalid status value")
    
    result = core.get_elections(store, status=status, page=page, page_size=page_size)
    return {
        "elections": result["elections"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/elections", response_model=ElectionResponse, status_code=201)
def create_election(body: ElectionRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_election(store, body)

@router.get("/elections/{id}", response_model=ElectionResponse)
def get_election(id: str, store: dict[str, Any] = Depends(get_store)):
    election = core.get_election(store, id)
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    return election

@router.put("/elections/{id}", response_model=ElectionResponse)
def update_election(id: str, body: ElectionRequest, store: dict[str, Any] = Depends(get_store)):
    election = core.update_election(store, id, body)
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    return election

@router.get("/elections/{id}/results")
def get_election_results(id: str, store: dict[str, Any] = Depends(get_store)):
    results = core.get_election_results(store, id)
    if not results:
        raise HTTPException(status_code=404, detail="Election not found or results not available")
    return results

# Ballot routes
@router.post("/ballots", response_model=BallotResponse, status_code=201)
def cast_ballot(body: BallotRequest, store: dict[str, Any] = Depends(get_store)):
    return core.cast_ballot(store, body)

# Audit log routes
@router.get("/audit-logs")
def get_audit_logs(
    event_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    if event_type and event_type not in ['voter_registration', 'voter_verification', 'ballot_cast', 'election_created', 'election_updated', 'results_calculated']:
        raise HTTPException(status_code=400, detail="Invalid event_type value")
    
    result = core.get_audit_logs(
        store, 
        event_type=event_type, 
        entity_id=entity_id,
        start_date=start_date,
        end_date=end_date,
        page=page, 
        page_size=page_size
    )
    return {
        "logs": result["logs"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }