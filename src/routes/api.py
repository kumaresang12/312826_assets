from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    CharacterRequest, CharacterResponse, CharacterUpdate, CharacterListResponse,
    QuestRequest, QuestResponse, QuestUpdate, QuestListResponse,
    ItemRequest, ItemResponse, ItemUpdate, ItemListResponse
)

router = APIRouter()

# Character endpoints
@router.get("/characters", response_model=CharacterListResponse)
def get_characters(
    search: Optional[str] = Query(None),
    race: Optional[str] = Query(None),
    location: Optional[str] = Query(None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_characters(
        store, search=search, race=race, location=location,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/characters", response_model=CharacterResponse, status_code=201)
def create_character(
    body: CharacterRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_character(store, body)

@router.get("/characters/{id}", response_model=CharacterResponse)
def get_character(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    character = core.get_character(store, id)
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    return character

@router.put("/characters/{id}", response_model=CharacterResponse)
def update_character(
    id: str,
    body: CharacterRequest,
    store: dict[str, Any] = Depends(get_store)
):
    character = core.update_character(store, id, body)
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    return character

@router.delete("/characters/{id}", status_code=204)
def delete_character(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_character(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Character not found")

# Quest endpoints
@router.get("/quests", response_model=QuestListResponse)
def get_quests(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    difficulty: Optional[str] = Query(None),
    sort_by: str = Query(default="title"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_quests(
        store, search=search, status=status, difficulty=difficulty,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/quests", response_model=QuestResponse, status_code=201)
def create_quest(
    body: QuestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_quest(store, body)

@router.get("/quests/{id}", response_model=QuestResponse)
def get_quest(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    quest = core.get_quest(store, id)
    if not quest:
        raise HTTPException(status_code=404, detail="Quest not found")
    return quest

@router.put("/quests/{id}", response_model=QuestResponse)
def update_quest(
    id: str,
    body: QuestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    quest = core.update_quest(store, id, body)
    if not quest:
        raise HTTPException(status_code=404, detail="Quest not found")
    return quest

@router.delete("/quests/{id}", status_code=204)
def delete_quest(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_quest(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Quest not found")

# Item endpoints
@router.get("/items", response_model=ItemListResponse)
def get_items(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    rarity: Optional[str] = Query(None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_items(
        store, search=search, category=category, rarity=rarity,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/items", response_model=ItemResponse, status_code=201)
def create_item(
    body: ItemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_item(store, body)

@router.get("/items/{id}", response_model=ItemResponse)
def get_item(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    item = core.get_item(store, id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@router.put("/items/{id}", response_model=ItemResponse)
def update_item(
    id: str,
    body: ItemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    item = core.update_item(store, id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@router.delete("/items/{id}", status_code=204)
def delete_item(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_item(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Item not found")