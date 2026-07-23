from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal, Any
from datetime import datetime

# Player schemas
class PlayerBase(BaseModel):
    username: str = Field(max_length=50)
    email: str = Field(max_length=255)
    status: Literal['active', 'inactive', 'banned'] = 'active'
    prestige_level: int = Field(ge=0, le=20)
    total_playtime: int = Field(ge=0)
    games_played: int = Field(ge=0)
    highest_score: Optional[int] = Field(ge=0, default=None)

class PlayerCreate(BaseModel):
    username: str = Field(max_length=50)
    email: str = Field(max_length=255)
    status: Literal['active', 'inactive', 'banned'] = 'active'

class PlayerUpdate(BaseModel):
    username: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal['active', 'inactive', 'banned']] = None
    prestige_level: Optional[int] = Field(None, ge=0, le=20)

class Player(PlayerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Game Session schemas
class GameSessionBase(BaseModel):
    player_id: str
    session_id: str = Field(max_length=20)
    status: Literal['active', 'completed', 'abandoned']
    biome: Literal['forest', 'cavern', 'ruins']
    level_seed: str = Field(max_length=50)
    score: int = Field(ge=0)
    duration: int = Field(ge=0)
    abilities_used: dict[str, int] = Field(default_factory=dict)
    deaths: int = Field(ge=0, default=0)
    started_at: datetime
    ended_at: Optional[datetime] = None

class GameSessionCreate(BaseModel):
    player_id: str
    biome: Literal['forest', 'cavern', 'ruins']
    level_seed: str = Field(max_length=50)

class GameSessionUpdate(BaseModel):
    status: Optional[Literal['active', 'completed', 'abandoned']] = None
    score: Optional[int] = Field(None, ge=0)
    duration: Optional[int] = Field(None, ge=0)
    abilities_used: Optional[dict[str, int]] = None
    deaths: Optional[int] = Field(None, ge=0)
    ended_at: Optional[datetime] = None

class GameSession(GameSessionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Leaderboard schemas
class LeaderboardEntryBase(BaseModel):
    player_id: str
    username: str = Field(max_length=50)
    score: int = Field(ge=0)
    duration: int = Field(ge=0)
    biome: Literal['forest', 'cavern', 'ruins']
    rank: int = Field(ge=1)
    category: Literal['daily', 'weekly', 'monthly', 'alltime']
    region: Literal['global', 'na', 'eu', 'asia']
    verified: bool = False
    achieved_at: datetime

class LeaderboardEntry(LeaderboardEntryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime

# Pagination schemas
class PlayerListResponse(BaseModel):
    items: list[Player]
    total: int
    page: int
    page_size: int
    total_pages: int

class GameSessionListResponse(BaseModel):
    items: list[GameSession]
    total: int
    page: int
    page_size: int
    total_pages: int

class LeaderboardListResponse(BaseModel):
    items: list[LeaderboardEntry]
    total: int
    page: int
    page_size: int
    total_pages: int

# Error schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None