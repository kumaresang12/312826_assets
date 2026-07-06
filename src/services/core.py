import uuid
from datetime import datetime
from typing import Any, Optional
from src.schemas import (
    CharacterRequest, CharacterUpdate,
    QuestRequest, QuestUpdate,
    ItemRequest, ItemUpdate
)

_CHARACTERS_COLLECTION = "characters"
_QUESTS_COLLECTION = "quests"
_ITEMS_COLLECTION = "items"

# Character service functions
def create_character(store: dict[str, Any], data: CharacterRequest) -> dict:
    # Check for name uniqueness
    for character in store[_CHARACTERS_COLLECTION].values():
        if character["name"].lower() == data.name.lower():
            raise ValueError("Character name already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_CHARACTERS_COLLECTION][record_id] = record
    return record

def get_character(store: dict[str, Any], character_id: str) -> Optional[dict]:
    return store[_CHARACTERS_COLLECTION].get(character_id)

def update_character(store: dict[str, Any], character_id: str, data: CharacterRequest) -> Optional[dict]:
    record = store[_CHARACTERS_COLLECTION].get(character_id)
    if not record:
        return None
    
    # Check for name uniqueness (excluding current record)
    for cid, character in store[_CHARACTERS_COLLECTION].items():
        if cid != character_id and character["name"].lower() == data.name.lower():
            raise ValueError("Character name already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_character(store: dict[str, Any], character_id: str) -> bool:
    if character_id not in store[_CHARACTERS_COLLECTION]:
        return False
    del store[_CHARACTERS_COLLECTION][character_id]
    return True

def get_characters(
    store: dict[str, Any], 
    search: str = None,
    race: str = None,
    location: str = None,
    sort_by: str = "name", 
    order: str = "asc",
    page: int = 1, 
    page_size: int = 20
) -> dict:
    items = list(store[_CHARACTERS_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Race filter
    if race:
        items = [i for i in items if i.get("race") == race]

    # Location filter
    if location:
        location_lower = location.lower()
        items = [i for i in items if location_lower in str(i.get("current_location", "")).lower()]

    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Quest service functions
def create_quest(store: dict[str, Any], data: QuestRequest) -> dict:
    # Check for title uniqueness
    for quest in store[_QUESTS_COLLECTION].values():
        if quest["title"].lower() == data.title.lower():
            raise ValueError("Quest title already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_QUESTS_COLLECTION][record_id] = record
    return record

def get_quest(store: dict[str, Any], quest_id: str) -> Optional[dict]:
    return store[_QUESTS_COLLECTION].get(quest_id)

def update_quest(store: dict[str, Any], quest_id: str, data: QuestRequest) -> Optional[dict]:
    record = store[_QUESTS_COLLECTION].get(quest_id)
    if not record:
        return None
    
    # Check for title uniqueness (excluding current record)
    for qid, quest in store[_QUESTS_COLLECTION].items():
        if qid != quest_id and quest["title"].lower() == data.title.lower():
            raise ValueError("Quest title already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_quest(store: dict[str, Any], quest_id: str) -> bool:
    if quest_id not in store[_QUESTS_COLLECTION]:
        return False
    del store[_QUESTS_COLLECTION][quest_id]
    return True

def get_quests(
    store: dict[str, Any], 
    search: str = None,
    status: str = None,
    difficulty: str = None,
    sort_by: str = "title", 
    order: str = "asc",
    page: int = 1, 
    page_size: int = 20
) -> dict:
    items = list(store[_QUESTS_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Difficulty filter
    if difficulty:
        items = [i for i in items if i.get("difficulty") == difficulty]

    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "reward_rupees":
        items.sort(key=lambda i: i.get("reward_rupees") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Item service functions
def create_item(store: dict[str, Any], data: ItemRequest) -> dict:
    # Check for name uniqueness
    for item in store[_ITEMS_COLLECTION].values():
        if item["name"].lower() == data.name.lower():
            raise ValueError("Item name already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_ITEMS_COLLECTION][record_id] = record
    return record

def get_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store[_ITEMS_COLLECTION].get(item_id)

def update_item(store: dict[str, Any], item_id: str, data: ItemRequest) -> Optional[dict]:
    record = store[_ITEMS_COLLECTION].get(item_id)
    if not record:
        return None
    
    # Check for name uniqueness (excluding current record)
    for iid, item in store[_ITEMS_COLLECTION].items():
        if iid != item_id and item["name"].lower() == data.name.lower():
            raise ValueError("Item name already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store[_ITEMS_COLLECTION]:
        return False
    del store[_ITEMS_COLLECTION][item_id]
    return True

def get_items(
    store: dict[str, Any], 
    search: str = None,
    category: str = None,
    rarity: str = None,
    sort_by: str = "name", 
    order: str = "asc",
    page: int = 1, 
    page_size: int = 20
) -> dict:
    items = list(store[_ITEMS_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Category filter
    if category:
        items = [i for i in items if i.get("category") == category]

    # Rarity filter
    if rarity:
        items = [i for i in items if i.get("rarity") == rarity]

    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "value":
        items.sort(key=lambda i: i.get("value") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed characters
    if not store[_CHARACTERS_COLLECTION]:
        characters_data = [
            {"name": "Link", "race": "Hylian", "level": 50, "health": 120, "stamina": 110, "current_location": "Central Hyrule", "description": "The legendary Hero of Hyrule"},
            {"name": "Princess Zelda", "race": "Hylian", "level": 45, "health": 100, "stamina": 100, "current_location": "Hyrule Castle", "description": "The wise princess with the power of the Triforce"},
            {"name": "Mipha", "race": "Zora", "level": 40, "health": 90, "stamina": 95, "current_location": "Zora's Domain", "description": "Champion pilot of Divine Beast Vah Ruta"},
            {"name": "Daruk", "race": "Goron", "level": 55, "health": 150, "stamina": 80, "current_location": "Death Mountain", "description": "Champion pilot of Divine Beast Vah Rudania"},
            {"name": "Urbosa", "race": "Gerudo", "level": 48, "health": 105, "stamina": 100, "current_location": "Gerudo Desert", "description": "Champion pilot of Divine Beast Vah Naboris"}
        ]
        
        for char_data in characters_data:
            try:
                create_character(store, CharacterRequest(**char_data))
            except ValueError:
                pass  # Skip if already exists
    
    # Seed quests
    if not store[_QUESTS_COLLECTION]:
        quests_data = [
            {"title": "Defeat Calamity Ganon", "description": "Stop the ancient evil that has corrupted Hyrule Castle", "difficulty": "legendary", "status": "in_progress", "reward_rupees": 10000, "reward_items": ["Master Sword", "Hylian Shield"], "location": "Hyrule Castle"},
            {"title": "Find the Lost Woods", "description": "Navigate through the mysterious forest to find the Master Sword", "difficulty": "hard", "status": "completed", "reward_rupees": 500, "reward_items": ["Master Sword"], "location": "Lost Woods"},
            {"title": "Deliver Groceries to Kakariko", "description": "Help the merchant deliver goods to the village", "difficulty": "easy", "status": "not_started", "reward_rupees": 100, "reward_items": ["Red Rupee"], "location": "Kakariko Village"},
            {"title": "Tame a Wild Horse", "description": "Catch and tame one of the wild horses in the plains", "difficulty": "medium", "status": "in_progress", "reward_rupees": 200, "reward_items": ["Saddle", "Bridle"], "location": "Central Hyrule"},
            {"title": "Shrine of Trials", "description": "Complete the ancient shrine's puzzles to earn a spirit orb", "difficulty": "medium", "status": "completed", "reward_rupees": 0, "reward_items": ["Spirit Orb"], "location": "Various"}
        ]
        
        for quest_data in quests_data:
            try:
                create_quest(store, QuestRequest(**quest_data))
            except ValueError:
                pass  # Skip if already exists
    
    # Seed items
    if not store[_ITEMS_COLLECTION]:
        items_data = [
            {"name": "Master Sword", "description": "The legendary blade that seals darkness", "category": "weapon", "rarity": "legendary", "value": 5000, "stack_size": 1, "is_tradeable": False},
            {"name": "Hylian Shield", "description": "A sturdy shield used by Hylian knights", "category": "armor", "rarity": "epic", "value": 2000, "stack_size": 1, "is_tradeable": True},
            {"name": "Red Potion", "description": "Restores health when consumed", "category": "consumable", "rarity": "common", "value": 50, "stack_size": 10, "is_tradeable": True},
            {"name": "Rupee", "description": "The standard currency of Hyrule", "category": "material", "rarity": "common", "value": 1, "stack_size": 999, "is_tradeable": True},
            {"name": "Triforce Shard", "description": "A fragment of the legendary Triforce", "category": "key_item", "rarity": "legendary", "value": 0, "stack_size": 1, "is_tradeable": False}
        ]
        
        for item_data in items_data:
            try:
                create_item(store, ItemRequest(**item_data))
            except ValueError:
                pass  # Skip if already exists