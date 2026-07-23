import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import PlayerCreate, PlayerUpdate, GameSessionCreate, GameSessionUpdate
from src.database import get_store

_PLAYERS_COLLECTION = "players"
_SESSIONS_COLLECTION = "sessions"
_LEADERBOARDS_COLLECTION = "leaderboards"

# Player functions
def create_player(store: dict[str, Any], data: PlayerCreate) -> dict:
    # Check for unique username and email
    for player in store[_PLAYERS_COLLECTION].values():
        if player["username"] == data.username:
            raise HTTPException(status_code=422, detail="Username already exists")
        if player["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "username": data.username,
        "email": data.email,
        "status": data.status,
        "prestige_level": 0,
        "total_playtime": 0,
        "games_played": 0,
        "highest_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PLAYERS_COLLECTION][record_id] = record
    return record

def get_player(store: dict[str, Any], player_id: str) -> Optional[dict]:
    return store[_PLAYERS_COLLECTION].get(player_id)

def get_players(store: dict[str, Any], search: str = None, status: str = None,
                prestige_level: int = None, sort_by: str = "created_at", 
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PLAYERS_COLLECTION].values())

    # Search by username or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("username", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by prestige level
    if prestige_level is not None:
        items = [i for i in items if i.get("prestige_level") == prestige_level]

    # Sort
    reverse = (order == "desc")
    sort_key = lambda i: i.get(sort_by) or ""
    if sort_by in ["prestige_level", "total_playtime", "games_played"]:
        sort_key = lambda i: i.get(sort_by, 0)
    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def update_player(store: dict[str, Any], player_id: str, data: PlayerUpdate) -> Optional[dict]:
    record = store[_PLAYERS_COLLECTION].get(player_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Check username uniqueness if updating username
    if "username" in update_data:
        for pid, player in store[_PLAYERS_COLLECTION].items():
            if pid != player_id and player["username"] == update_data["username"]:
                raise HTTPException(status_code=422, detail="Username already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_player(store: dict[str, Any], player_id: str) -> bool:
    if player_id not in store[_PLAYERS_COLLECTION]:
        return False
    
    # Cascade delete sessions and leaderboard entries
    sessions_to_delete = [sid for sid, session in store[_SESSIONS_COLLECTION].items()
                         if session["player_id"] == player_id]
    for sid in sessions_to_delete:
        del store[_SESSIONS_COLLECTION][sid]
    
    entries_to_delete = [eid for eid, entry in store[_LEADERBOARDS_COLLECTION].items()
                        if entry["player_id"] == player_id]
    for eid in entries_to_delete:
        del store[_LEADERBOARDS_COLLECTION][eid]
    
    del store[_PLAYERS_COLLECTION][player_id]
    return True

# Session functions
def _next_session_id(store: dict[str, Any]) -> str:
    count = len(store[_SESSIONS_COLLECTION])
    return f"SESS-{count + 1:06d}"

def create_session(store: dict[str, Any], data: GameSessionCreate) -> dict:
    # Verify player exists
    if data.player_id not in store[_PLAYERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Player not found")
    
    record_id = str(uuid.uuid4())
    session_id = _next_session_id(store)
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "player_id": data.player_id,
        "session_id": session_id,
        "status": "active",
        "biome": data.biome,
        "level_seed": data.level_seed,
        "score": 0,
        "duration": 0,
        "abilities_used": {},
        "deaths": 0,
        "started_at": now,
        "ended_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SESSIONS_COLLECTION][record_id] = record
    return record

def get_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    return store[_SESSIONS_COLLECTION].get(session_id)

def get_sessions(store: dict[str, Any], player_id: str = None, status: str = None,
                 biome: str = None, sort_by: str = "started_at", 
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SESSIONS_COLLECTION].values())

    # Filter by player_id
    if player_id:
        items = [i for i in items if i.get("player_id") == player_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by biome
    if biome:
        items = [i for i in items if i.get("biome") == biome]

    # Sort
    reverse = (order == "desc")
    sort_key = lambda i: i.get(sort_by) or ""
    if sort_by in ["duration", "score"]:
        sort_key = lambda i: i.get(sort_by, 0)
    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def update_session(store: dict[str, Any], session_id: str, data: GameSessionUpdate) -> Optional[dict]:
    record = store[_SESSIONS_COLLECTION].get(session_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-set ended_at when status changes to completed or abandoned
    if "status" in update_data and update_data["status"] in ["completed", "abandoned"]:
        if not record.get("ended_at"):
            update_data["ended_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_session(store: dict[str, Any], session_id: str) -> bool:
    if session_id not in store[_SESSIONS_COLLECTION]:
        return False
    del store[_SESSIONS_COLLECTION][session_id]
    return True

# Leaderboard functions
def get_leaderboards(store: dict[str, Any], category: str = "daily", biome: str = None,
                     region: str = "global", page: int = 1, page_size: int = 50) -> dict:
    items = list(store[_LEADERBOARDS_COLLECTION].values())

    # Filter by category
    items = [i for i in items if i.get("category") == category]

    # Filter by biome if specified
    if biome:
        items = [i for i in items if i.get("biome") == biome]

    # Filter by region
    items = [i for i in items if i.get("region") == region]

    # Sort by rank ascending
    items.sort(key=lambda i: i.get("rank", 999999))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def get_leaderboard_entry(store: dict[str, Any], entry_id: str) -> Optional[dict]:
    return store[_LEADERBOARDS_COLLECTION].get(entry_id)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed players
    if store[_PLAYERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample players
    now = datetime.utcnow()
    
    players_data = [
        {
            "id": str(uuid.uuid4()),
            "username": "TimeWarden",
            "email": "timewarden@chronoquest.com",
            "status": "active",
            "prestige_level": 5,
            "total_playtime": 7200,
            "games_played": 15,
            "highest_score": 12500,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5)
        },
        {
            "id": str(uuid.uuid4()),
            "username": "ChronoMaster", 
            "email": "chrono@example.com",
            "status": "active",
            "prestige_level": 8,
            "total_playtime": 14400,
            "games_played": 28,
            "highest_score": 18750,
            "created_at": now - timedelta(days=45),
            "updated_at": now - timedelta(days=2)
        },
        {
            "id": str(uuid.uuid4()),
            "username": "RewindRookie",
            "email": "rookie@game.net",
            "status": "active", 
            "prestige_level": 2,
            "total_playtime": 3600,
            "games_played": 8,
            "highest_score": 6800,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": str(uuid.uuid4()),
            "username": "PausedPlayer",
            "email": "paused@inactive.org",
            "status": "inactive",
            "prestige_level": 3,
            "total_playtime": 5400,
            "games_played": 12,
            "highest_score": 9200,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=20)
        }
    ]
    
    for player_data in players_data:
        store[_PLAYERS_COLLECTION][player_data["id"]] = player_data
    
    # Create sample sessions
    player_ids = list(store[_PLAYERS_COLLECTION].keys())
    
    sessions_data = [
        {
            "id": str(uuid.uuid4()),
            "player_id": player_ids[0],
            "session_id": "SESS-000001",
            "status": "completed",
            "biome": "forest",
            "level_seed": "forest_12345",
            "score": 8500,
            "duration": 1800,
            "abilities_used": {"rewind": 12, "freeze": 8, "dash": 25},
            "deaths": 3,
            "started_at": now - timedelta(hours=2),
            "ended_at": now - timedelta(hours=1, minutes=30),
            "created_at": now - timedelta(hours=2),
            "updated_at": now - timedelta(hours=1, minutes=30)
        },
        {
            "id": str(uuid.uuid4()),
            "player_id": player_ids[1], 
            "session_id": "SESS-000002",
            "status": "completed",
            "biome": "cavern",
            "level_seed": "cavern_67890",
            "score": 15200,
            "duration": 2400,
            "abilities_used": {"rewind": 18, "freeze": 15, "phase": 6},
            "deaths": 1,
            "started_at": now - timedelta(hours=4),
            "ended_at": now - timedelta(hours=3, minutes=20),
            "created_at": now - timedelta(hours=4),
            "updated_at": now - timedelta(hours=3, minutes=20)
        },
        {
            "id": str(uuid.uuid4()),
            "player_id": player_ids[2],
            "session_id": "SESS-000003",
            "status": "active",
            "biome": "ruins",
            "level_seed": "ruins_54321",
            "score": 3200,
            "duration": 900,
            "abilities_used": {"rewind": 5, "slow": 3},
            "deaths": 2,
            "started_at": now - timedelta(minutes=15),
            "ended_at": None,
            "created_at": now - timedelta(minutes=15),
            "updated_at": now - timedelta(minutes=5)
        }
    ]
    
    for session_data in sessions_data:
        store[_SESSIONS_COLLECTION][session_data["id"]] = session_data
    
    # Create sample leaderboard entries
    leaderboard_data = [
        {
            "id": str(uuid.uuid4()),
            "player_id": player_ids[1],
            "username": "ChronoMaster",
            "score": 18750,
            "duration": 2800,
            "biome": "cavern",
            "rank": 1,
            "category": "daily",
            "region": "global",
            "verified": True,
            "achieved_at": now - timedelta(hours=6),
            "created_at": now - timedelta(hours=6)
        },
        {
            "id": str(uuid.uuid4()),
            "player_id": player_ids[0],
            "username": "TimeWarden", 
            "score": 12500,
            "duration": 2100,
            "biome": "forest",
            "rank": 2,
            "category": "daily",
            "region": "global",
            "verified": True,
            "achieved_at": now - timedelta(hours=8),
            "created_at": now - timedelta(hours=8)
        },
        {
            "id": str(uuid.uuid4()),
            "player_id": player_ids[3],
            "username": "PausedPlayer",
            "score": 9200,
            "duration": 1950,
            "biome": "ruins",
            "rank": 3,
            "category": "weekly",
            "region": "global",
            "verified": False,
            "achieved_at": now - timedelta(days=3),
            "created_at": now - timedelta(days=3)
        }
    ]
    
    for entry_data in leaderboard_data:
        store[_LEADERBOARDS_COLLECTION][entry_data["id"]] = entry_data