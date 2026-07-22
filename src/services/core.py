import uuid
import bcrypt
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional, List
from src.schemas import (
    CreateUserRequest, UpdateUserRequest,
    CreateCategoryRequest, UpdateCategoryRequest, CategoryResponse,
    CreateGroupRequest, UpdateGroupRequest, GroupResponse, AddGroupMemberRequest, GroupMemberResponse,
    CreateExpenseRequest, UpdateExpenseRequest, ExpenseResponse, ExpenseListResponse,
    CreateSettlementRequest, SettlementResponse, UserResponse
)
from src.database import get_store

# Collection constants
USERS_COLLECTION = "users"
CATEGORIES_COLLECTION = "categories"
GROUPS_COLLECTION = "groups"
GROUP_MEMBERS_COLLECTION = "group_members"
EXPENSES_COLLECTION = "expenses"
EXPENSE_SPLITS_COLLECTION = "expense_splits"
SETTLEMENTS_COLLECTION = "settlements"

# User functions
def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    # Check if email already exists
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    password_hash = bcrypt.hashpw(data.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": password_hash,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "timezone": data.timezone,
        "currency": data.currency or "USD",
        "is_verified": False,
        "failed_login_attempts": 0,
        "locked_until": None,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][user_id] = user
    return user

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user

def get_user_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == email:
            return user
    return None

# Category functions
def create_category(store: dict[str, Any], data: CreateCategoryRequest) -> dict:
    # Validate parent exists if provided
    if data.parent_id and data.parent_id not in store[CATEGORIES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Parent category not found")
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    category = {
        "id": category_id,
        "name": data.name,
        "description": data.description,
        "parent_id": data.parent_id,
        "color": data.color,
        "is_custom": True,
        "user_id": None,  # For simplicity, not tracking user ownership in this implementation
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES_COLLECTION][category_id] = category
    return category

def get_categories(store: dict[str, Any]) -> List[dict]:
    return list(store[CATEGORIES_COLLECTION].values())

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    return store[CATEGORIES_COLLECTION].get(category_id)

def update_category(store: dict[str, Any], category_id: str, data: UpdateCategoryRequest) -> Optional[dict]:
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        category[field] = value
    category["updated_at"] = datetime.utcnow()
    return category

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    # Check if any expenses reference this category
    for expense in store[EXPENSES_COLLECTION].values():
        if expense.get("category_id") == category_id:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Cannot delete category with existing expenses")
    
    if category_id not in store[CATEGORIES_COLLECTION]:
        return False
    del store[CATEGORIES_COLLECTION][category_id]
    return True

# Group functions
def create_group(store: dict[str, Any], data: CreateGroupRequest) -> dict:
    group_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    group = {
        "id": group_id,
        "name": data.name,
        "description": data.description,
        "default_split_type": data.default_split_type,
        "created_by": "default_user",  # For simplicity, using default user
        "created_at": now,
        "updated_at": now,
    }
    store[GROUPS_COLLECTION][group_id] = group
    
    # Create admin membership for creator
    member_id = str(uuid.uuid4())
    member = {
        "id": member_id,
        "group_id": group_id,
        "user_id": "default_user",
        "role": "admin",
        "joined_at": now,
    }
    store[GROUP_MEMBERS_COLLECTION][member_id] = member
    
    # Add member_count
    group["member_count"] = _get_member_count(store, group_id)
    return group

def get_groups(store: dict[str, Any]) -> List[dict]:
    groups = []
    for group in store[GROUPS_COLLECTION].values():
        group_copy = group.copy()
        group_copy["member_count"] = _get_member_count(store, group["id"])
        groups.append(group_copy)
    return groups

def get_group(store: dict[str, Any], group_id: str) -> Optional[dict]:
    group = store[GROUPS_COLLECTION].get(group_id)
    if not group:
        return None
    
    group_copy = group.copy()
    group_copy["member_count"] = _get_member_count(store, group_id)
    return group_copy

def update_group(store: dict[str, Any], group_id: str, data: UpdateGroupRequest) -> Optional[dict]:
    group = store[GROUPS_COLLECTION].get(group_id)
    if not group:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        group[field] = value
    group["updated_at"] = datetime.utcnow()
    group["member_count"] = _get_member_count(store, group_id)
    return group

def add_group_member(store: dict[str, Any], group_id: str, data: AddGroupMemberRequest) -> Optional[dict]:
    # Verify group exists
    group = store[GROUPS_COLLECTION].get(group_id)
    if not group:
        return None
    
    # Find user by email
    user = get_user_by_email(store, data.user_email)
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if user is already a member
    for member in store[GROUP_MEMBERS_COLLECTION].values():
        if member.get("group_id") == group_id and member.get("user_id") == user["id"]:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="User already a member of this group")
    
    member_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    member = {
        "id": member_id,
        "group_id": group_id,
        "user_id": user["id"],
        "role": data.role,
        "joined_at": now,
    }
    store[GROUP_MEMBERS_COLLECTION][member_id] = member
    
    # Return enriched response
    return {
        "id": member_id,
        "user": user,
        "role": data.role,
        "joined_at": now
    }

def _get_member_count(store: dict[str, Any], group_id: str) -> int:
    return len([m for m in store[GROUP_MEMBERS_COLLECTION].values() if m.get("group_id") == group_id])

# Expense functions
def create_expense(store: dict[str, Any], data: CreateExpenseRequest) -> dict:
    # Validate category exists
    category = get_category(store, data.category_id)
    if not category:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Validate group exists if provided
    group = None
    if data.group_id:
        group = get_group(store, data.group_id)
        if not group:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Group not found")
    
    expense_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    expense = {
        "id": expense_id,
        "amount": data.amount,
        "description": data.description,
        "category_id": data.category_id,
        "group_id": data.group_id,
        "user_id": "default_user",  # For simplicity
        "expense_date": data.expense_date,
        "merchant": data.merchant,
        "payment_method": data.payment_method,
        "tags": data.tags,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[EXPENSES_COLLECTION][expense_id] = expense
    return _enrich_expense(store, expense)

def get_expenses(store: dict[str, Any], category_id: str = None, group_id: str = None,
                date_from: date = None, date_to: date = None, min_amount: Decimal = None, 
                max_amount: Decimal = None, search: str = None, sort_by: str = "date",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EXPENSES_COLLECTION].values())
    
    # Apply filters
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    if group_id:
        items = [i for i in items if i.get("group_id") == group_id]
    
    if date_from:
        items = [i for i in items if i.get("expense_date") and date.fromisoformat(str(i["expense_date"])) >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("expense_date") and date.fromisoformat(str(i["expense_date"])) <= date_to]
    
    if min_amount:
        items = [i for i in items if i.get("amount") and Decimal(str(i["amount"])) >= min_amount]
    
    if max_amount:
        items = [i for i in items if i.get("amount") and Decimal(str(i["amount"])) <= max_amount]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("description", "")).lower() or
            search_lower in str(i.get("merchant", "")).lower() or
            any(search_lower in tag.lower() for tag in i.get("tags", []))
        )]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "date":
        items.sort(key=lambda i: i.get("expense_date") or date.min, reverse=reverse)
    elif sort_by == "amount":
        items.sort(key=lambda i: i.get("amount") or 0, reverse=reverse)
    elif sort_by == "description":
        items.sort(key=lambda i: i.get("description") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Enrich with related data
    enriched = [_enrich_expense(store, expense) for expense in paginated]
    
    return {
        "data": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    return _enrich_expense(store, expense)

def update_expense(store: dict[str, Any], expense_id: str, data: UpdateExpenseRequest) -> Optional[dict]:
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    # Validate category if provided
    if data.category_id and data.category_id not in store[CATEGORIES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Category not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        expense[field] = value
    expense["updated_at"] = datetime.utcnow()
    return _enrich_expense(store, expense)

def delete_expense(store: dict[str, Any], expense_id: str) -> bool:
    if expense_id not in store[EXPENSES_COLLECTION]:
        return False
    del store[EXPENSES_COLLECTION][expense_id]
    return True

def _enrich_expense(store: dict[str, Any], expense: dict) -> dict:
    enriched = expense.copy()
    
    # Add category data
    category = get_category(store, expense["category_id"])
    enriched["category"] = category
    
    # Add group data if exists
    if expense.get("group_id"):
        group = get_group(store, expense["group_id"])
        enriched["group"] = group
    else:
        enriched["group"] = None
    
    return enriched

# Settlement functions
def create_settlement(store: dict[str, Any], data: CreateSettlementRequest) -> dict:
    # Validate users and group exist
    payer = get_user(store, data.payer_id)
    payee = get_user(store, data.payee_id)
    group = get_group(store, data.group_id)
    
    if not payer:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Payer not found")
    if not payee:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Payee not found")
    if not group:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Group not found")
    
    settlement_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    settlement = {
        "id": settlement_id,
        "payer_id": data.payer_id,
        "payee_id": data.payee_id,
        "amount": data.amount,
        "status": "pending",
        "group_id": data.group_id,
        "description": data.description,
        "approved_by": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[SETTLEMENTS_COLLECTION][settlement_id] = settlement
    return _enrich_settlement(store, settlement)

def get_settlements(store: dict[str, Any], group_id: str = None, status: str = None) -> List[dict]:
    settlements = list(store[SETTLEMENTS_COLLECTION].values())
    
    if group_id:
        settlements = [s for s in settlements if s.get("group_id") == group_id]
    
    if status:
        settlements = [s for s in settlements if s.get("status") == status]
    
    return [_enrich_settlement(store, settlement) for settlement in settlements]

def approve_settlement(store: dict[str, Any], settlement_id: str) -> Optional[dict]:
    settlement = store[SETTLEMENTS_COLLECTION].get(settlement_id)
    if not settlement:
        return None
    
    settlement["status"] = "approved"
    settlement["approved_at"] = datetime.utcnow()
    settlement["updated_at"] = datetime.utcnow()
    
    return _enrich_settlement(store, settlement)

def _enrich_settlement(store: dict[str, Any], settlement: dict) -> dict:
    enriched = settlement.copy()
    
    # Add user data
    payer = get_user(store, settlement["payer_id"])
    payee = get_user(store, settlement["payee_id"])
    group = get_group(store, settlement["group_id"])
    
    enriched["payer"] = payer
    enriched["payee"] = payee
    enriched["group"] = group
    
    return enriched

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        users_data = [
            {"email": "john@example.com", "password": "password123", "first_name": "John", "last_name": "Doe"},
            {"email": "jane@example.com", "password": "password123", "first_name": "Jane", "last_name": "Smith"},
            {"email": "bob@example.com", "password": "password123", "first_name": "Bob", "last_name": "Wilson"}
        ]
        for user_data in users_data:
            create_user(store, CreateUserRequest(**user_data))
    
    # Seed categories
    if not store[CATEGORIES_COLLECTION]:
        categories_data = [
            {"name": "Food & Dining", "description": "Restaurant meals, groceries", "color": "#FF6B6B", "is_custom": False},
            {"name": "Transportation", "description": "Gas, parking, public transit", "color": "#4ECDC4", "is_custom": False},
            {"name": "Entertainment", "description": "Movies, concerts, hobbies", "color": "#45B7D1", "is_custom": False},
            {"name": "Shopping", "description": "Clothing, electronics, household", "color": "#FFA07A", "is_custom": False},
            {"name": "Bills & Utilities", "description": "Rent, electricity, internet", "color": "#98D8C8", "is_custom": False}
        ]
        for cat_data in categories_data:
            category_id = str(uuid.uuid4())
            now = datetime.utcnow()
            category = {
                "id": category_id,
                "parent_id": None,
                "user_id": None,
                "created_at": now,
                "updated_at": now,
                **cat_data
            }
            store[CATEGORIES_COLLECTION][category_id] = category
    
    # Seed groups
    if not store[GROUPS_COLLECTION]:
        groups_data = [
            {"name": "Weekend Trip", "description": "Shared expenses for our weekend getaway"},
            {"name": "Office Lunch Group", "description": "Regular lunch expenses with coworkers"},
            {"name": "Roommates", "description": "Shared household expenses"}
        ]
        for group_data in groups_data:
            create_group(store, CreateGroupRequest(**group_data))
    
    # Seed expenses
    if not store[EXPENSES_COLLECTION]:
        categories = list(store[CATEGORIES_COLLECTION].values())
        groups = list(store[GROUPS_COLLECTION].values())
        today = date.today()
        
        expenses_data = [
            {
                "amount": Decimal("45.50"), 
                "description": "Dinner at Italian restaurant", 
                "category_id": categories[0]["id"],
                "group_id": groups[0]["id"],
                "expense_date": today - timedelta(days=2),
                "merchant": "Tony's Italian",
                "payment_method": "credit_card",
                "tags": ["dinner", "italian"]
            },
            {
                "amount": Decimal("12.75"), 
                "description": "Coffee and pastries", 
                "category_id": categories[0]["id"],
                "expense_date": today - timedelta(days=1),
                "merchant": "Downtown Café",
                "payment_method": "cash",
                "tags": ["coffee", "breakfast"]
            },
            {
                "amount": Decimal("25.00"), 
                "description": "Gas for weekend trip", 
                "category_id": categories[1]["id"],
                "group_id": groups[0]["id"],
                "expense_date": today - timedelta(days=3),
                "merchant": "Shell Station",
                "payment_method": "debit_card",
                "tags": ["gas", "travel"]
            },
            {
                "amount": Decimal("18.99"), 
                "description": "Movie tickets", 
                "category_id": categories[2]["id"],
                "expense_date": today - timedelta(days=5),
                "merchant": "AMC Theater",
                "payment_method": "credit_card",
                "tags": ["movie", "entertainment"]
            }
        ]
        
        for expense_data in expenses_data:
            create_expense(store, CreateExpenseRequest(**expense_data))