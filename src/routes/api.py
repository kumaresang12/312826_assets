from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    CreateCalculationRequest,
    Calculation,
    CalculationListResponse,
    CreateSessionRequest,
    UpdateSessionRequest,
    Session
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/calculations", response_model=CalculationListResponse)
def get_calculations(
    session_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_calculations(
        store,
        session_id=session_id,
        page=page,
        page_size=page_size
    )

@router.post("/calculations", response_model=Calculation, status_code=201)
def create_calculation(
    body: CreateCalculationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_calculation(store, body)

@router.delete("/calculations/{id}", status_code=204)
def delete_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_calculation(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Calculation not found")

@router.post("/sessions", response_model=Session, status_code=201)
def create_session(
    body: CreateSessionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_session(store, body)

@router.get("/sessions/{id}", response_model=Session)
def get_session(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    session = core.get_session(store, id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.put("/sessions/{id}", response_model=Session)
def update_session(
    id: str,
    body: UpdateSessionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    session = core.update_session(store, id, body)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.delete("/sessions/{id}", status_code=204)
def delete_session(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_session(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")