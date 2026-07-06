from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

# Character schemas
class CharacterBase(BaseModel):
    name: str = Field(max_length=100)
    race: Literal["Hylian", "Zora", "Goron", "Sheikah", "Gerudo"]
    level: int = Field(ge=1, le=100)
    health: int = Field(ge=1, default=100)
    stamina: int = Field(ge=1, default=100)
    current_location: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)

class CharacterRequest(CharacterBase):
    pass

class CharacterUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    race: Optional[Literal["Hylian", "Zora", "Goron", "Sheikah", "Gerudo"]] = None
    level: Optional[int] = Field(None, ge=1, le=100)
    health: Optional[int] = Field(None, ge=1)
    stamina: Optional[int] = Field(None, ge=1)
    current_location: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)

class CharacterResponse(CharacterBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Quest schemas
class QuestBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    difficulty: Literal["easy", "medium", "hard", "legendary"]
    status: Literal["not_started", "in_progress", "completed", "failed"]
    reward_rupees: int = Field(ge=0, default=0)
    reward_items: List[str] = Field(default=[])
    location: Optional[str] = Field(None, max_length=200)

class QuestRequest(QuestBase):
    pass

class QuestUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    difficulty: Optional[Literal["easy", "medium", "hard", "legendary"]] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "failed"]] = None
    reward_rupees: Optional[int] = Field(None, ge=0)
    reward_items: Optional[List[str]] = None
    location: Optional[str] = Field(None, max_length=200)

class QuestResponse(QuestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Item schemas
class ItemBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal["weapon", "armor", "consumable", "material", "key_item"]
    rarity: Literal["common", "uncommon", "rare", "epic", "legendary"]
    value: int = Field(ge=0, default=0)
    stack_size: int = Field(ge=1, default=1)
    is_tradeable: bool = Field(default=True)

class ItemRequest(ItemBase):
    pass

class ItemUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal["weapon", "armor", "consumable", "material", "key_item"]] = None
    rarity: Optional[Literal["common", "uncommon", "rare", "epic", "legendary"]] = None
    value: Optional[int] = Field(None, ge=0)
    stack_size: Optional[int] = Field(None, ge=1)
    is_tradeable: Optional[bool] = None

class ItemResponse(ItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Paginated response schemas
class CharacterListResponse(BaseModel):
    data: List[CharacterResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class QuestListResponse(BaseModel):
    data: List[QuestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class ItemListResponse(BaseModel):
    data: List[ItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None