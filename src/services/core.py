import uuid
import bcrypt
import re
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional, Dict, List
from fastapi import HTTPException
from src.schemas import (
    UserRegistrationRequest, LoginRequest, 
    CategoryCreateRequest, CategoryUpdateRequest,
    ExpenseCreateRequest, ExpenseUpdateRequest
)

# Current user simulation (in a real app this would come from JWT/session)
_current_user_id: Optional[str] = None

def _validate_password(password: str) -> bool:
    """Validate password: 8+ chars, 1 uppercase, 1 number, 1 special char"""
    if len(password) < 8:
        return False
    if not re.search(r'[A-Z]', password):
        return False
    if not re.search(r'\d', password):
        return False
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False
    return True

def _hash_password(password: str) -> str:
    """Hash password with bcrypt (10 rounds)"""
    salt = bcrypt.gensalt(rounds=10)
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def _get_current_user_id() -> str:
    """Get current authenticated user ID (mock implementation)"""
    if not _current_user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    return _current_user_id

# User management
def register_user(store: dict[str, Any], data: UserRegistrationRequest) -> dict:
    """Register a new user with email and password validation"""
    # Check if email already exists
    for user in store["users"].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate password strength
    if not _validate_password(data.password):
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters with uppercase, number, and special character"
        )
    
    # Create user record
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "created_at": now,
        "updated_at": now
    }
    store["users"][user_id] = user
    
    # Remove password hash from response
    response_user = user.copy()
    del response_user["password_hash"]
    return response_user

def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    """Authenticate user and create session"""
    global _current_user_id
    
    # Find user by email
    user = None
    for u in store["users"].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not _verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Set current user (mock session)
    _current_user_id = user["id"]
    
    # Return user without password hash
    response_user = user.copy()
    del response_user["password_hash"]
    return response_user

def logout_user(store: dict[str, Any]) -> None:
    """Logout and invalidate session"""
    global _current_user_id
    _current_user_id = None

def get_current_user(store: dict[str, Any]) -> dict:
    """Get current user profile"""
    user_id = _get_current_user_id()
    user = store["users"].get(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    response_user = user.copy()
    del response_user["password_hash"]
    return response_user

# Category management
def get_categories(store: dict[str, Any]) -> dict:
    """Get all available categories (default + user custom)"""
    try:
        user_id = _get_current_user_id()
    except HTTPException:
        user_id = None
    
    categories = []
    for category in store["categories"].values():
        # Include default categories and user's custom categories
        if category["is_default"] or category["user_id"] == user_id:
            categories.append(category)
    
    return {"data": categories}

def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    """Create a custom category"""
    user_id = _get_current_user_id()
    
    # Check user exists
    if user_id not in store["users"]:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check category limit (50 max per user)
    user_categories = [c for c in store["categories"].values() if c["user_id"] == user_id]
    if len(user_categories) >= 50:
        raise HTTPException(status_code=400, detail="Maximum 50 categories per user")
    
    # Check name uniqueness for this user
    for category in store["categories"].values():
        if (category["user_id"] == user_id or category["is_default"]) and category["name"] == data.name:
            raise HTTPException(status_code=400, detail="Category name already exists")
    
    # Create category
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    category = {
        "id": category_id,
        "name": data.name,
        "color": data.color,
        "icon": data.icon,
        "is_default": False,
        "user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["categories"][category_id] = category
    return category

def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> dict:
    """Update custom category (only non-default categories)"""
    user_id = _get_current_user_id()
    
    category = store["categories"].get(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Only allow updates to custom categories owned by user
    if category["is_default"] or category["user_id"] != user_id:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check name uniqueness if name is being updated
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        for c in store["categories"].values():
            if c["id"] != category_id and (c["user_id"] == user_id or c["is_default"]) and c["name"] == update_data["name"]:
                raise HTTPException(status_code=400, detail="Category name already exists")
    
    # Update category
    for field, value in update_data.items():
        category[field] = value
    category["updated_at"] = datetime.utcnow()
    
    return category

def delete_category(store: dict[str, Any], category_id: str) -> None:
    """Delete custom category (check no expenses reference it)"""
    user_id = _get_current_user_id()
    
    category = store["categories"].get(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Only allow deletion of custom categories owned by user
    if category["is_default"] or category["user_id"] != user_id:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check if any expenses reference this category
    for expense in store["expenses"].values():
        if expense["category_id"] == category_id and not expense.get("deleted_at"):
            raise HTTPException(status_code=400, detail="Cannot delete category with existing expenses")
    
    del store["categories"][category_id]

# Expense management
def create_expense(store: dict[str, Any], data: ExpenseCreateRequest) -> dict:
    """Create a new expense"""
    user_id = _get_current_user_id()
    
    # Verify category exists and is accessible to user
    category = store["categories"].get(data.category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    if not (category["is_default"] or category["user_id"] == user_id):
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Create expense
    expense_id = str(uuid.uuid4())
    now = datetime.utcnow()
    expense = {
        "id": expense_id,
        "user_id": user_id,
        "category_id": data.category_id,
        "amount": float(data.amount),  # Convert Decimal to float for JSON serialization
        "date": data.date.isoformat(),
        "description": data.description,
        "deleted_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["expenses"][expense_id] = expense
    
    # Add category info for response
    response_expense = expense.copy()
    response_expense["category_name"] = category["name"]
    response_expense["category_color"] = category["color"]
    response_expense["amount"] = Decimal(str(response_expense["amount"]))
    response_expense["date"] = date.fromisoformat(response_expense["date"])
    
    return response_expense

def get_expenses(store: dict[str, Any], category_id: Optional[str] = None,
                date_from: Optional[str] = None, date_to: Optional[str] = None,
                search: Optional[str] = None, sort_by: str = "date", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """List user expenses with filtering and pagination"""
    user_id = _get_current_user_id()
    
    # Get user's expenses (not deleted)
    expenses = []
    for expense in store["expenses"].values():
        if expense["user_id"] == user_id and not expense.get("deleted_at"):
            # Add category info
            category = store["categories"].get(expense["category_id"])
            if category:
                expense_with_category = expense.copy()
                expense_with_category["category_name"] = category["name"]
                expense_with_category["category_color"] = category["color"]
                expense_with_category["amount"] = Decimal(str(expense_with_category["amount"]))
                expense_with_category["date"] = date.fromisoformat(expense_with_category["date"])
                expenses.append(expense_with_category)
    
    # Apply filters
    if category_id:
        expenses = [e for e in expenses if e["category_id"] == category_id]
    
    if date_from:
        filter_date = date.fromisoformat(date_from)
        expenses = [e for e in expenses if e["date"] >= filter_date]
    
    if date_to:
        filter_date = date.fromisoformat(date_to)
        expenses = [e for e in expenses if e["date"] <= filter_date]
    
    if search:
        search_lower = search.lower()
        expenses = [e for e in expenses if search_lower in e["description"].lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "date":
        expenses.sort(key=lambda e: e["date"], reverse=reverse)
    elif sort_by == "amount":
        expenses.sort(key=lambda e: e["amount"], reverse=reverse)
    elif sort_by == "created_at":
        expenses.sort(key=lambda e: e["created_at"], reverse=reverse)
    
    # Paginate
    total = len(expenses)
    start = (page - 1) * page_size
    paginated = expenses[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_expense(store: dict[str, Any], expense_id: str) -> dict:
    """Get expense by ID (user must own it)"""
    user_id = _get_current_user_id()
    
    expense = store["expenses"].get(expense_id)
    if not expense or expense["user_id"] != user_id or expense.get("deleted_at"):
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Add category info
    category = store["categories"].get(expense["category_id"])
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    response_expense = expense.copy()
    response_expense["category_name"] = category["name"]
    response_expense["category_color"] = category["color"]
    response_expense["amount"] = Decimal(str(response_expense["amount"]))
    response_expense["date"] = date.fromisoformat(response_expense["date"])
    
    return response_expense

def update_expense(store: dict[str, Any], expense_id: str, data: ExpenseUpdateRequest) -> dict:
    """Update expense (partial update)"""
    user_id = _get_current_user_id()
    
    expense = store["expenses"].get(expense_id)
    if not expense or expense["user_id"] != user_id or expense.get("deleted_at"):
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Get update data
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new category if being updated
    if "category_id" in update_data:
        category = store["categories"].get(update_data["category_id"])
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
        if not (category["is_default"] or category["user_id"] == user_id):
            raise HTTPException(status_code=404, detail="Category not found")
    
    # Update expense
    for field, value in update_data.items():
        if field == "amount":
            expense[field] = float(value)
        elif field == "date":
            expense[field] = value.isoformat()
        else:
            expense[field] = value
    
    expense["updated_at"] = datetime.utcnow()
    
    # Add category info for response
    category = store["categories"].get(expense["category_id"])
    response_expense = expense.copy()
    response_expense["category_name"] = category["name"]
    response_expense["category_color"] = category["color"]
    response_expense["amount"] = Decimal(str(response_expense["amount"]))
    response_expense["date"] = date.fromisoformat(response_expense["date"])
    
    return response_expense

def delete_expense(store: dict[str, Any], expense_id: str) -> None:
    """Soft delete expense"""
    user_id = _get_current_user_id()
    
    expense = store["expenses"].get(expense_id)
    if not expense or expense["user_id"] != user_id or expense.get("deleted_at"):
        raise HTTPException(status_code=404, detail="Expense not found")
    
    expense["deleted_at"] = datetime.utcnow()

def get_dashboard_summary(store: dict[str, Any], date_from: Optional[str] = None,
                         date_to: Optional[str] = None) -> dict:
    """Get spending summary and trends"""
    user_id = _get_current_user_id()
    
    # Get user's expenses (not deleted)
    expenses = []
    for expense in store["expenses"].values():
        if expense["user_id"] == user_id and not expense.get("deleted_at"):
            expense_date = date.fromisoformat(expense["date"])
            
            # Apply date filters
            if date_from and expense_date < date.fromisoformat(date_from):
                continue
            if date_to and expense_date > date.fromisoformat(date_to):
                continue
            
            # Add category info
            category = store["categories"].get(expense["category_id"])
            if category:
                expense_with_category = expense.copy()
                expense_with_category["category_name"] = category["name"]
                expense_with_category["category_color"] = category["color"]
                expense_with_category["amount"] = Decimal(str(expense_with_category["amount"]))
                expense_with_category["date"] = expense_date
                expenses.append(expense_with_category)
    
    # Calculate totals
    total_spent = sum(e["amount"] for e in expenses)
    expense_count = len(expenses)
    
    # Top categories by amount
    category_totals = {}
    for expense in expenses:
        cat_name = expense["category_name"]
        cat_color = expense["category_color"]
        key = (cat_name, cat_color)
        
        if key not in category_totals:
            category_totals[key] = {"total_amount": Decimal("0"), "expense_count": 0}
        
        category_totals[key]["total_amount"] += expense["amount"]
        category_totals[key]["expense_count"] += 1
    
    # Sort and get top 5
    top_categories = []
    for (cat_name, cat_color), totals in sorted(
        category_totals.items(), 
        key=lambda x: x[1]["total_amount"], 
        reverse=True
    )[:5]:
        top_categories.append({
            "category_name": cat_name,
            "category_color": cat_color,
            "total_amount": totals["total_amount"],
            "expense_count": totals["expense_count"]
        })
    
    # Recent 5 expenses
    recent_expenses = sorted(expenses, key=lambda e: e["created_at"], reverse=True)[:5]
    
    return {
        "total_spent": total_spent,
        "expense_count": expense_count,
        "top_categories": top_categories,
        "recent_expenses": recent_expenses
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed default categories
    if not store["categories"]:
        default_categories = [
            {"name": "Food", "color": "#FF6B6B", "icon": "🍽️"},
            {"name": "Transportation", "color": "#4ECDC4", "icon": "🚗"},
            {"name": "Utilities", "color": "#45B7D1", "icon": "⚡"},
            {"name": "Entertainment", "color": "#96CEB4", "icon": "🎬"},
            {"name": "Healthcare", "color": "#FFEAA7", "icon": "🏥"},
            {"name": "Shopping", "color": "#DDA0DD", "icon": "🛍️"},
            {"name": "Other", "color": "#95A5A6", "icon": "📝"}
        ]
        
        for cat_data in default_categories:
            category_id = str(uuid.uuid4())
            now = datetime.utcnow()
            category = {
                "id": category_id,
                "name": cat_data["name"],
                "color": cat_data["color"],
                "icon": cat_data["icon"],
                "is_default": True,
                "user_id": None,
                "created_at": now,
                "updated_at": now
            }
            store["categories"][category_id] = category
    
    # Seed a demo user if no users exist
    if not store["users"]:
        user_id = str(uuid.uuid4())
        now = datetime.utcnow()
        user = {
            "id": user_id,
            "email": "demo@example.com",
            "password_hash": _hash_password("Demo123!"),
            "created_at": now,
            "updated_at": now
        }
        store["users"][user_id] = user
        
        # Set as current user for demo purposes
        global _current_user_id
        _current_user_id = user_id
        
        # Create some sample expenses for the demo user
        food_category = None
        transport_category = None
        for cat in store["categories"].values():
            if cat["name"] == "Food":
                food_category = cat
            elif cat["name"] == "Transportation":
                transport_category = cat
        
        if food_category and transport_category:
            sample_expenses = [
                {
                    "category_id": food_category["id"],
                    "amount": 25.50,
                    "date": (date.today() - timedelta(days=1)).isoformat(),
                    "description": "Lunch at downtown cafe"
                },
                {
                    "category_id": transport_category["id"], 
                    "amount": 15.75,
                    "date": (date.today() - timedelta(days=2)).isoformat(),
                    "description": "Bus fare to work"
                },
                {
                    "category_id": food_category["id"],
                    "amount": 67.80,
                    "date": (date.today() - timedelta(days=3)).isoformat(),
                    "description": "Grocery shopping"
                }
            ]
            
            for exp_data in sample_expenses:
                expense_id = str(uuid.uuid4())
                expense = {
                    "id": expense_id,
                    "user_id": user_id,
                    "category_id": exp_data["category_id"],
                    "amount": exp_data["amount"],
                    "date": exp_data["date"],
                    "description": exp_data["description"],
                    "deleted_at": None,
                    "created_at": now,
                    "updated_at": now
                }
                store["expenses"][expense_id] = expense