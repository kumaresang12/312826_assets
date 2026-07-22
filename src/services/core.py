import uuid
import hashlib
import secrets
import jwt
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from src.schemas import *
from src.database import get_store
import calendar

# JWT Configuration
JWT_SECRET = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 15
REFRESH_TOKEN_EXPIRE_DAYS = 7

def _hash_password(password: str) -> str:
    """Hash a password using SHA-256 with salt."""
    salt = secrets.token_hex(16)
    password_hash = hashlib.sha256((password + salt).encode()).hexdigest()
    return f"{salt}:{password_hash}"

def _verify_password(password: str, password_hash: str) -> bool:
    """Verify a password against its hash."""
    try:
        salt, hash_value = password_hash.split(":", 1)
        return hashlib.sha256((password + salt).encode()).hexdigest() == hash_value
    except ValueError:
        return False

def _generate_tokens(user_id: str) -> tuple[str, str]:
    """Generate access and refresh tokens."""
    now = datetime.utcnow()
    
    # Access token
    access_payload = {
        "user_id": user_id,
        "exp": now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
        "iat": now,
        "type": "access"
    }
    access_token = jwt.encode(access_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    # Refresh token
    refresh_payload = {
        "user_id": user_id,
        "exp": now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        "iat": now,
        "type": "refresh"
    }
    refresh_token = jwt.encode(refresh_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return access_token, refresh_token

def _get_period_dates(period: str, date_from: Optional[date] = None, date_to: Optional[date] = None) -> tuple[date, date]:
    """Calculate period start and end dates."""
    today = date.today()
    
    if date_from and date_to:
        return date_from, date_to
    
    if period == "week":
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
    elif period == "month":
        start = date(today.year, today.month, 1)
        _, last_day = calendar.monthrange(today.year, today.month)
        end = date(today.year, today.month, last_day)
    elif period == "quarter":
        quarter = (today.month - 1) // 3 + 1
        start_month = (quarter - 1) * 3 + 1
        start = date(today.year, start_month, 1)
        end_month = start_month + 2
        _, last_day = calendar.monthrange(today.year, end_month)
        end = date(today.year, end_month, last_day)
    else:  # year
        start = date(today.year, 1, 1)
        end = date(today.year, 12, 31)
    
    return start, end

# User functions
def register_user(store: dict[str, Any], data: UserRegister) -> dict:
    """Register a new user."""
    # Check if email already exists
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower():
            raise ValueError("Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user_record = {
        "id": user_id,
        "email": data.email.lower(),
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][user_id] = user_record
    
    # Generate tokens
    access_token, refresh_token = _generate_tokens(user_id)
    
    # Store refresh token
    refresh_record = {
        "id": str(uuid.uuid4()),
        "token": refresh_token,
        "user_id": user_id,
        "expires_at": datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        "created_at": datetime.utcnow(),
    }
    store["refresh_tokens"][refresh_record["id"]] = refresh_record
    
    # Prepare user response
    user_response = {k: v for k, v in user_record.items() if k != "password_hash"}
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user_response
    }

def login_user(store: dict[str, Any], data: UserLogin) -> dict:
    """Login user with email and password."""
    user_record = None
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower():
            user_record = user
            break
    
    if not user_record or not _verify_password(data.password, user_record["password_hash"]):
        raise ValueError("Invalid email or password")
    
    # Generate tokens
    access_token, refresh_token = _generate_tokens(user_record["id"])
    
    # Store refresh token
    refresh_record = {
        "id": str(uuid.uuid4()),
        "token": refresh_token,
        "user_id": user_record["id"],
        "expires_at": datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        "created_at": datetime.utcnow(),
    }
    store["refresh_tokens"][refresh_record["id"]] = refresh_record
    
    # Prepare user response
    user_response = {k: v for k, v in user_record.items() if k != "password_hash"}
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user_response
    }

def refresh_access_token(store: dict[str, Any], refresh_token: str) -> dict:
    """Refresh access token using refresh token."""
    # Find refresh token in store
    refresh_record = None
    for token_record in store["refresh_tokens"].values():
        if token_record["token"] == refresh_token:
            refresh_record = token_record
            break
    
    if not refresh_record:
        raise ValueError("Invalid refresh token")
    
    # Check if token is expired
    if refresh_record["expires_at"] < datetime.utcnow():
        raise ValueError("Refresh token expired")
    
    # Get user
    user_record = store["users"].get(refresh_record["user_id"])
    if not user_record:
        raise ValueError("User not found")
    
    # Generate new access token (keep same refresh token)
    access_token, _ = _generate_tokens(user_record["id"])
    
    # Prepare user response
    user_response = {k: v for k, v in user_record.items() if k != "password_hash"}
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user_response
    }

def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user profile."""
    user_record = store["users"].get(user_id)
    if not user_record:
        return None
    
    return {k: v for k, v in user_record.items() if k != "password_hash"}

def update_user_profile(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    """Update user profile."""
    user_record = store["users"].get(user_id)
    if not user_record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user_record[field] = value
    user_record["updated_at"] = datetime.utcnow()
    
    return {k: v for k, v in user_record.items() if k != "password_hash"}

# Category functions
def get_categories(store: dict[str, Any], user_id: str) -> List[dict]:
    """Get all categories (default + user custom)."""
    categories = []
    for category in store["categories"].values():
        if category["is_default"] or category.get("user_id") == user_id:
            categories.append(category)
    
    return sorted(categories, key=lambda x: (not x["is_default"], x["name"]))

def create_category(store: dict[str, Any], user_id: str, data: CategoryCreate) -> dict:
    """Create a custom category."""
    # Check for duplicate name for this user
    for category in store["categories"].values():
        if (category.get("user_id") == user_id and 
            category["name"].lower() == data.name.lower()):
            raise ValueError("Category name already exists")
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    category_record = {
        "id": category_id,
        "name": data.name,
        "color": data.color or "#6B7280",
        "is_default": False,
        "user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["categories"][category_id] = category_record
    return category_record

def update_category(store: dict[str, Any], user_id: str, category_id: str, data: CategoryUpdate) -> Optional[dict]:
    """Update a category."""
    category_record = store["categories"].get(category_id)
    if not category_record:
        return None
    
    # Cannot update default categories
    if category_record["is_default"]:
        raise ValueError("Cannot update default categories")
    
    # Cannot update categories from other users
    if category_record.get("user_id") != user_id:
        return None
    
    # Check for duplicate name
    if data.name:
        for cat in store["categories"].values():
            if (cat["id"] != category_id and
                cat.get("user_id") == user_id and 
                cat["name"].lower() == data.name.lower()):
                raise ValueError("Category name already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        category_record[field] = value
    category_record["updated_at"] = datetime.utcnow()
    
    return category_record

def delete_category(store: dict[str, Any], user_id: str, category_id: str) -> bool:
    """Delete a category."""
    category_record = store["categories"].get(category_id)
    if not category_record:
        return False
    
    # Cannot delete default categories
    if category_record["is_default"]:
        raise ValueError("Cannot delete default categories")
    
    # Cannot delete categories from other users
    if category_record.get("user_id") != user_id:
        return False
    
    # Check if category is used in expenses
    for expense in store["expenses"].values():
        if (expense["category_id"] == category_id and 
            expense["user_id"] == user_id and
            not expense.get("deleted_at")):
            raise ValueError("Cannot delete category with existing expenses")
    
    del store["categories"][category_id]
    return True

# Tag functions
def get_tags(store: dict[str, Any], user_id: str, search: Optional[str] = None) -> List[dict]:
    """Get tags with optional search."""
    tags = []
    for tag in store["tags"].values():
        if tag["user_id"] == user_id:
            if not search or search.lower() in tag["name"].lower():
                tags.append(tag)
    
    return sorted(tags, key=lambda x: (-x["usage_count"], x["name"]))

def _get_or_create_tag(store: dict[str, Any], user_id: str, tag_name: str) -> dict:
    """Get existing tag or create new one."""
    # Look for existing tag
    for tag in store["tags"].values():
        if tag["user_id"] == user_id and tag["name"].lower() == tag_name.lower():
            return tag
    
    # Create new tag
    tag_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    tag_record = {
        "id": tag_id,
        "name": tag_name,
        "user_id": user_id,
        "usage_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tags"][tag_id] = tag_record
    return tag_record

def _update_tag_usage(store: dict[str, Any], tag_id: str, delta: int):
    """Update tag usage count."""
    tag = store["tags"].get(tag_id)
    if tag:
        tag["usage_count"] = max(0, tag["usage_count"] + delta)
        tag["updated_at"] = datetime.utcnow()

# Expense functions
def create_expense(store: dict[str, Any], user_id: str, data: ExpenseCreate) -> dict:
    """Create a new expense."""
    # Verify category exists
    category = store["categories"].get(data.category_id)
    if not category:
        raise ValueError("Category not found")
    
    # Verify category is accessible to user
    if not category["is_default"] and category.get("user_id") != user_id:
        raise ValueError("Category not found")
    
    expense_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    expense_record = {
        "id": expense_id,
        "amount": data.amount,
        "description": data.description,
        "date": data.date,
        "category_id": data.category_id,
        "receipt_url": data.receipt_url,
        "user_id": user_id,
        "deleted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["expenses"][expense_id] = expense_record
    
    # Handle tags
    tag_ids = []
    if data.tags:
        for tag_name in data.tags:
            tag = _get_or_create_tag(store, user_id, tag_name)
            tag_ids.append(tag["id"])
            _update_tag_usage(store, tag["id"], 1)
            
            # Create expense-tag relationship
            expense_tag_id = str(uuid.uuid4())
            store["expense_tags"][expense_tag_id] = {
                "expense_id": expense_id,
                "tag_id": tag["id"]
            }
    
    return _format_expense_response(store, expense_record)

def get_expenses(store: dict[str, Any], user_id: str, search: Optional[str] = None,
                category_id: Optional[str] = None, tag: Optional[str] = None,
                date_from: Optional[date] = None, date_to: Optional[date] = None,
                amount_min: Optional[float] = None, amount_max: Optional[float] = None,
                sort_by: str = "date", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get expenses with filtering and pagination."""
    items = []
    
    # Get all user expenses that are not deleted
    for expense in store["expenses"].values():
        if expense["user_id"] == user_id and not expense.get("deleted_at"):
            items.append(expense)
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [e for e in items if search_lower in e["description"].lower()]
    
    if category_id:
        items = [e for e in items if e["category_id"] == category_id]
    
    if tag:
        # Find expenses with this tag
        expense_ids_with_tag = set()
        for expense_tag in store["expense_tags"].values():
            tag_record = store["tags"].get(expense_tag["tag_id"])
            if tag_record and tag_record["name"].lower() == tag.lower():
                expense_ids_with_tag.add(expense_tag["expense_id"])
        
        items = [e for e in items if e["id"] in expense_ids_with_tag]
    
    if date_from:
        items = [e for e in items if e["date"] >= date_from]
    
    if date_to:
        items = [e for e in items if e["date"] <= date_to]
    
    if amount_min is not None:
        items = [e for e in items if float(e["amount"]) >= amount_min]
    
    if amount_max is not None:
        items = [e for e in items if float(e["amount"]) <= amount_max]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "amount":
        items.sort(key=lambda e: float(e["amount"]), reverse=reverse)
    elif sort_by == "description":
        items.sort(key=lambda e: e["description"].lower(), reverse=reverse)
    else:  # date
        items.sort(key=lambda e: e["date"], reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Format responses
    formatted_expenses = [_format_expense_response(store, expense) for expense in paginated]
    
    return {
        "items": formatted_expenses,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_expense(store: dict[str, Any], user_id: str, expense_id: str) -> Optional[dict]:
    """Get single expense."""
    expense = store["expenses"].get(expense_id)
    if not expense or expense["user_id"] != user_id or expense.get("deleted_at"):
        return None
    
    return _format_expense_response(store, expense)

def update_expense(store: dict[str, Any], user_id: str, expense_id: str, data: ExpenseUpdate) -> Optional[dict]:
    """Update an expense."""
    expense = store["expenses"].get(expense_id)
    if not expense or expense["user_id"] != user_id or expense.get("deleted_at"):
        return None
    
    # Verify category if provided
    if data.category_id:
        category = store["categories"].get(data.category_id)
        if not category:
            raise ValueError("Category not found")
        if not category["is_default"] and category.get("user_id") != user_id:
            raise ValueError("Category not found")
    
    # Handle tag updates
    old_tag_ids = set()
    if data.tags is not None:  # Only if tags are being updated
        # Get current tags
        for expense_tag in list(store["expense_tags"].values()):
            if expense_tag["expense_id"] == expense_id:
                old_tag_ids.add(expense_tag["tag_id"])
                # Remove old expense-tag relationships
                for et_id, et in list(store["expense_tags"].items()):
                    if et["expense_id"] == expense_id:
                        del store["expense_tags"][et_id]
        
        # Decrease usage count for old tags
        for tag_id in old_tag_ids:
            _update_tag_usage(store, tag_id, -1)
        
        # Add new tags
        for tag_name in data.tags:
            tag = _get_or_create_tag(store, user_id, tag_name)
            _update_tag_usage(store, tag["id"], 1)
            
            # Create expense-tag relationship
            expense_tag_id = str(uuid.uuid4())
            store["expense_tags"][expense_tag_id] = {
                "expense_id": expense_id,
                "tag_id": tag["id"]
            }
    
    # Update expense fields
    for field, value in data.model_dump(exclude_unset=True, exclude={"tags"}).items():
        expense[field] = value
    expense["updated_at"] = datetime.utcnow()
    
    return _format_expense_response(store, expense)

def delete_expense(store: dict[str, Any], user_id: str, expense_id: str) -> bool:
    """Soft delete an expense."""
    expense = store["expenses"].get(expense_id)
    if not expense or expense["user_id"] != user_id or expense.get("deleted_at"):
        return False
    
    # Soft delete
    expense["deleted_at"] = datetime.utcnow()
    
    # Decrease tag usage counts
    for expense_tag in store["expense_tags"].values():
        if expense_tag["expense_id"] == expense_id:
            _update_tag_usage(store, expense_tag["tag_id"], -1)
    
    return True

def _format_expense_response(store: dict[str, Any], expense: dict) -> dict:
    """Format expense for response with category and tags."""
    # Get category
    category = store["categories"][expense["category_id"]]
    
    # Get tags
    tags = []
    for expense_tag in store["expense_tags"].values():
        if expense_tag["expense_id"] == expense["id"]:
            tag = store["tags"][expense_tag["tag_id"]]
            tags.append(tag)
    
    tags.sort(key=lambda t: t["name"])
    
    return {
        **expense,
        "category": category,
        "tags": tags
    }

# Budget functions
def get_budgets(store: dict[str, Any], user_id: str) -> List[dict]:
    """Get all user budgets with calculations."""
    budgets = []
    for budget in store["budgets"].values():
        if budget["user_id"] == user_id:
            formatted_budget = _format_budget_response(store, user_id, budget)
            budgets.append(formatted_budget)
    
    return sorted(budgets, key=lambda b: b["created_at"], reverse=True)

def create_budget(store: dict[str, Any], user_id: str, data: BudgetCreate) -> dict:
    """Create a new budget."""
    # Verify all categories exist and are accessible
    for category_id in data.category_ids:
        category = store["categories"].get(category_id)
        if not category:
            raise ValueError(f"Category {category_id} not found")
        if not category["is_default"] and category.get("user_id") != user_id:
            raise ValueError(f"Category {category_id} not found")
    
    budget_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    budget_record = {
        "id": budget_id,
        "name": data.name,
        "amount": data.amount,
        "period": data.period,
        "alert_threshold": data.alert_threshold,
        "user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["budgets"][budget_id] = budget_record
    
    # Create budget-category relationships
    for category_id in data.category_ids:
        bc_id = str(uuid.uuid4())
        store["budget_categories"][bc_id] = {
            "budget_id": budget_id,
            "category_id": category_id
        }
    
    return _format_budget_response(store, user_id, budget_record)

def get_budget(store: dict[str, Any], user_id: str, budget_id: str) -> Optional[dict]:
    """Get single budget."""
    budget = store["budgets"].get(budget_id)
    if not budget or budget["user_id"] != user_id:
        return None
    
    return _format_budget_response(store, user_id, budget)

def update_budget(store: dict[str, Any], user_id: str, budget_id: str, data: BudgetUpdate) -> Optional[dict]:
    """Update a budget."""
    budget = store["budgets"].get(budget_id)
    if not budget or budget["user_id"] != user_id:
        return None
    
    # Verify categories if provided
    if data.category_ids:
        for category_id in data.category_ids:
            category = store["categories"].get(category_id)
            if not category:
                raise ValueError(f"Category {category_id} not found")
            if not category["is_default"] and category.get("user_id") != user_id:
                raise ValueError(f"Category {category_id} not found")
        
        # Update budget-category relationships
        # Remove old relationships
        for bc_id, bc in list(store["budget_categories"].items()):
            if bc["budget_id"] == budget_id:
                del store["budget_categories"][bc_id]
        
        # Add new relationships
        for category_id in data.category_ids:
            bc_id = str(uuid.uuid4())
            store["budget_categories"][bc_id] = {
                "budget_id": budget_id,
                "category_id": category_id
            }
    
    # Update budget fields
    for field, value in data.model_dump(exclude_unset=True, exclude={"category_ids"}).items():
        budget[field] = value
    budget["updated_at"] = datetime.utcnow()
    
    return _format_budget_response(store, user_id, budget)

def delete_budget(store: dict[str, Any], user_id: str, budget_id: str) -> bool:
    """Delete a budget."""
    budget = store["budgets"].get(budget_id)
    if not budget or budget["user_id"] != user_id:
        return False
    
    # Delete budget-category relationships
    for bc_id, bc in list(store["budget_categories"].items()):
        if bc["budget_id"] == budget_id:
            del store["budget_categories"][bc_id]
    
    del store["budgets"][budget_id]
    return True

def _format_budget_response(store: dict[str, Any], user_id: str, budget: dict) -> dict:
    """Format budget response with categories and calculations."""
    # Get categories
    categories = []
    category_ids = []
    for bc in store["budget_categories"].values():
        if bc["budget_id"] == budget["id"]:
            category = store["categories"][bc["category_id"]]
            categories.append(category)
            category_ids.append(category["id"])
    
    categories.sort(key=lambda c: c["name"])
    
    # Calculate spending for current period
    start_date, end_date = _get_period_dates(budget["period"])
    
    spent_amount = Decimal("0")
    for expense in store["expenses"].values():
        if (expense["user_id"] == user_id and 
            not expense.get("deleted_at") and
            expense["category_id"] in category_ids and
            start_date <= expense["date"] <= end_date):
            spent_amount += expense["amount"]
    
    remaining_amount = budget["amount"] - spent_amount
    is_exceeded = spent_amount > budget["amount"]
    
    return {
        **budget,
        "categories": categories,
        "spent_amount": spent_amount,
        "remaining_amount": remaining_amount,
        "is_exceeded": is_exceeded
    }

# Report functions
def get_expense_summary(store: dict[str, Any], user_id: str, period: str,
                       date_from: Optional[date] = None, date_to: Optional[date] = None) -> dict:
    """Get expense summary report."""
    start_date, end_date = _get_period_dates(period, date_from, date_to)
    
    total_expenses = Decimal("0")
    expense_count = 0
    
    for expense in store["expenses"].values():
        if (expense["user_id"] == user_id and 
            not expense.get("deleted_at") and
            start_date <= expense["date"] <= end_date):
            total_expenses += expense["amount"]
            expense_count += 1
    
    average_expense = total_expenses / expense_count if expense_count > 0 else Decimal("0")
    
    return {
        "total_expenses": total_expenses,
        "expense_count": expense_count,
        "average_expense": average_expense,
        "period_start": start_date,
        "period_end": end_date
    }

def get_category_breakdown(store: dict[str, Any], user_id: str, period: str,
                          date_from: Optional[date] = None, date_to: Optional[date] = None) -> dict:
    """Get category breakdown report."""
    start_date, end_date = _get_period_dates(period, date_from, date_to)
    
    # Calculate totals by category
    category_totals = {}
    total_amount = Decimal("0")
    
    for expense in store["expenses"].values():
        if (expense["user_id"] == user_id and 
            not expense.get("deleted_at") and
            start_date <= expense["date"] <= end_date):
            
            category_id = expense["category_id"]
            if category_id not in category_totals:
                category_totals[category_id] = {
                    "total_amount": Decimal("0"),
                    "expense_count": 0
                }
            
            category_totals[category_id]["total_amount"] += expense["amount"]
            category_totals[category_id]["expense_count"] += 1
            total_amount += expense["amount"]
    
    # Format breakdown
    breakdown = []
    for category_id, totals in category_totals.items():
        category = store["categories"][category_id]
        percentage = float(totals["total_amount"] / total_amount * 100) if total_amount > 0 else 0
        
        breakdown.append({
            "category": category,
            "total_amount": totals["total_amount"],
            "expense_count": totals["expense_count"],
            "percentage": round(percentage, 2)
        })
    
    # Sort by total amount descending
    breakdown.sort(key=lambda x: x["total_amount"], reverse=True)
    
    return {
        "breakdown": breakdown,
        "period_start": start_date,
        "period_end": end_date
    }

def export_expenses_csv(store: dict[str, Any], user_id: str,
                       date_from: Optional[date] = None, date_to: Optional[date] = None,
                       category_id: Optional[str] = None) -> str:
    """Export expenses to CSV format."""
    expenses = []
    
    for expense in store["expenses"].values():
        if expense["user_id"] == user_id and not expense.get("deleted_at"):
            # Apply filters
            if date_from and expense["date"] < date_from:
                continue
            if date_to and expense["date"] > date_to:
                continue
            if category_id and expense["category_id"] != category_id:
                continue
            
            # Get category name
            category = store["categories"][expense["category_id"]]
            
            # Get tags
            tags = []
            for expense_tag in store["expense_tags"].values():
                if expense_tag["expense_id"] == expense["id"]:
                    tag = store["tags"][expense_tag["tag_id"]]
                    tags.append(tag["name"])
            
            expenses.append({
                "Date": expense["date"].isoformat(),
                "Amount": str(expense["amount"]),
                "Description": expense["description"],
                "Category": category["name"],
                "Tags": "; ".join(tags),
                "Receipt URL": expense.get("receipt_url") or ""
            })
    
    # Sort by date descending
    expenses.sort(key=lambda x: x["Date"], reverse=True)
    
    # Generate CSV
    if not expenses:
        return "Date,Amount,Description,Category,Tags,Receipt URL\n"
    
    import io
    import csv
    
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=expenses[0].keys())
    writer.writeheader()
    writer.writerows(expenses)
    
    return output.getvalue()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create sample user
    user_id = "user1"
    now = datetime.utcnow()
    
    store["users"][user_id] = {
        "id": user_id,
        "email": "demo@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Demo",
        "last_name": "User",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create default categories
    default_categories = [
        {"name": "Food & Dining", "color": "#EF4444"},
        {"name": "Transportation", "color": "#3B82F6"},
        {"name": "Shopping", "color": "#10B981"},
        {"name": "Entertainment", "color": "#8B5CF6"},
        {"name": "Bills & Utilities", "color": "#F59E0B"},
        {"name": "Healthcare", "color": "#EC4899"},
        {"name": "Travel", "color": "#06B6D4"},
        {"name": "Education", "color": "#84CC16"},
        {"name": "Other", "color": "#6B7280"},
    ]
    
    category_ids = {}
    for cat_data in default_categories:
        cat_id = str(uuid.uuid4())
        category_ids[cat_data["name"]] = cat_id
        store["categories"][cat_id] = {
            "id": cat_id,
            "name": cat_data["name"],
            "color": cat_data["color"],
            "is_default": True,
            "user_id": None,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create sample tags
    tag_names = ["grocery", "gas", "coffee", "lunch", "subscription", "gift"]
    tag_ids = {}
    for tag_name in tag_names:
        tag_id = str(uuid.uuid4())
        tag_ids[tag_name] = tag_id
        store["tags"][tag_id] = {
            "id": tag_id,
            "name": tag_name,
            "user_id": user_id,
            "usage_count": 0,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create sample expenses
    sample_expenses = [
        {
            "amount": Decimal("45.67"),
            "description": "Grocery shopping at Whole Foods",
            "date": date.today() - timedelta(days=1),
            "category": "Food & Dining",
            "tags": ["grocery"]
        },
        {
            "amount": Decimal("12.50"),
            "description": "Coffee and pastry",
            "date": date.today() - timedelta(days=2),
            "category": "Food & Dining",
            "tags": ["coffee"]
        },
        {
            "amount": Decimal("35.00"),
            "description": "Gas station fill-up",
            "date": date.today() - timedelta(days=3),
            "category": "Transportation",
            "tags": ["gas"]
        },
        {
            "amount": Decimal("89.99"),
            "description": "Monthly streaming subscriptions",
            "date": date.today() - timedelta(days=5),
            "category": "Entertainment",
            "tags": ["subscription"]
        },
        {
            "amount": Decimal("125.00"),
            "description": "Electric bill payment",
            "date": date.today() - timedelta(days=7),
            "category": "Bills & Utilities",
            "tags": []
        },
    ]
    
    for expense_data in sample_expenses:
        expense_id = str(uuid.uuid4())
        
        store["expenses"][expense_id] = {
            "id": expense_id,
            "amount": expense_data["amount"],
            "description": expense_data["description"],
            "date": expense_data["date"],
            "category_id": category_ids[expense_data["category"]],
            "receipt_url": None,
            "user_id": user_id,
            "deleted_at": None,
            "created_at": now,
            "updated_at": now,
        }
        
        # Add tags
        for tag_name in expense_data["tags"]:
            if tag_name in tag_ids:
                # Create expense-tag relationship
                et_id = str(uuid.uuid4())
                store["expense_tags"][et_id] = {
                    "expense_id": expense_id,
                    "tag_id": tag_ids[tag_name]
                }
                
                # Update tag usage count
                store["tags"][tag_ids[tag_name]]["usage_count"] += 1
    
    # Create sample budget
    budget_id = str(uuid.uuid4())
    store["budgets"][budget_id] = {
        "id": budget_id,
        "name": "Monthly Food Budget",
        "amount": Decimal("400.00"),
        "period": "monthly",
        "alert_threshold": Decimal("0.8"),
        "user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add categories to budget
    bc_id = str(uuid.uuid4())
    store["budget_categories"][bc_id] = {
        "budget_id": budget_id,
        "category_id": category_ids["Food & Dining"]
    }