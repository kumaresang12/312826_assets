from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PlayerCreate, PlayerUpdate, Player, PlayerListResponse,
    GameSessionCreate, GameSessionUpdate, GameSession, GameSessionListResponse,
    LeaderboardEntry, LeaderboardListResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Player endpoints
@router.get("/players", response_model=PlayerListResponse)
def get_players(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    prestige_level: Optional[int] = Query(None, ge=0, le=20),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_players(
        store, search=search, status=status, prestige_level=prestige_level,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/players", response_model=Player, status_code=201)
def create_player(
    body: PlayerCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_player(store, body)

@router.get("/players/{id}", response_model=Player)
def get_player(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    player = core.get_player(store, id)
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    return player

@router.put("/players/{id}", response_model=Player)
def update_player(
    id: str,
    body: PlayerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    player = core.update_player(store, id, body)
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    return player

@router.delete("/players/{id}", status_code=204)
def delete_player(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_player(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Player not found")

# Game Session endpoints
@router.get("/sessions", response_model=GameSessionListResponse)
def get_sessions(
    player_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    biome: Optional[str] = Query(None),
    sort_by: str = Query("started_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sessions(
        store, player_id=player_id, status=status, biome=biome,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/sessions", response_model=GameSession, status_code=201)
def create_session(
    body: GameSessionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_session(store, body)

@router.get("/sessions/{id}", response_model=GameSession)
def get_session(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    session = core.get_session(store, id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.put("/sessions/{id}", response_model=GameSession)
def update_session(
    id: str,
    body: GameSessionUpdate,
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

# Leaderboard endpoints
@router.get("/leaderboards", response_model=LeaderboardListResponse)
def get_leaderboards(
    category: str = Query("daily"),
    biome: Optional[str] = Query(None),
    region: str = Query("global"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leaderboards(
        store, category=category, biome=biome, region=region,
        page=page, page_size=page_size
    )

@router.get("/leaderboards/{id}", response_model=LeaderboardEntry)
def get_leaderboard_entry(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    entry = core.get_leaderboard_entry(store, id)
    if not entry:
        raise HTTPException(status_code=404, detail="Leaderboard entry not found")
    return entry