"""In-memory storage and CRUD operations for Daily Expense Tracker."""
import hashlib
import secrets
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Optional

from src.schemas import RecurrenceType, UserStatus

# --- In-Memory Store ---
_store: dict = {
    "users": {},
    "categories": {},
    "expenses": {},
    "recurring_expenses": {},
    "password_resets": {},
    "sessions": {},  # token -> user_id
}

# Default categories
DEFAULT_CATEGORIES = [
    {"name": "Food & Dining", "color": "#EF4444"},
    {"name": "Transportation", "color": "#3B82F6"},
    {"name": "Shopping", "color": "#8B5CF6"},
    {"name": "Entertainment", "color": "#EC4899"},
    {"name": "Bills & Utilities", "color": "#F59E0B"},
    {"name": "Healthcare", "color": "#10B981"},
    {"name": "Personal Care", "color": "#06B6D4"},
    {"name": "Other", "color": "#6B7280"},
]


def _hash_password(password: str) -> str:
    """Simple password hashing (in production use bcrypt)."""
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed


def _generate_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(32)


def _seed() -> None:
    """Seed default categories if not already present."""
    if _store["categories"]:
        return
    
    for cat in DEFAULT_CATEGORIES:
        cat_id = str(uuid.uuid4())
        _store["categories"][cat_id] = {
            "id": cat_id,
            "name": cat["name"],
            "color": cat["color"],
            "is_default": True,
            "user_id": None,
            "created_at": datetime.utcnow(),
        }
    
    # Create a demo user for testing
    demo_user_id = str(uuid.uuid4())
    _store["users"][demo_user_id] = {
        "id": demo_user_id,
        "email": "demo@example.com",
        "password_hash": _hash_password("DemoPass1"),
        "status": UserStatus.ACTIVE,
        "email_verified_at": datetime.utcnow(),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    
    # Add some sample expenses for the demo user
    categories = list(_store["categories"].values())
    sample_expenses = [
        {"amount": Decimal("45.50"), "category_idx": 0, "note": "Dinner at restaurant", "days_ago": 0},
        {"amount": Decimal("15.00"), "category_idx": 1, "note": "Uber to work", "days_ago": 1},
        {"amount": Decimal("89.99"), "category_idx": 2, "note": "New headphones", "days_ago": 2},
        {"amount": Decimal("12.99"), "category_idx": 3, "note": "Movie ticket", "days_ago": 3},
        {"amount": Decimal("120.00"), "category_idx": 4, "note": "Electricity bill", "days_ago": 5},
        {"amount": Decimal("25.00"), "category_idx": 0, "note": "Groceries", "days_ago": 1},
        {"amount": Decimal("8.50"), "category_idx": 0, "note": "Coffee and pastry", "days_ago": 0},
        {"amount": Decimal("35.00"), "category_idx": 5, "note": "Pharmacy", "days_ago": 7},
    ]
    
    for exp in sample_expenses:
        exp_id = str(uuid.uuid4())
        exp_date = date.today() - timedelta(days=exp["days_ago"])
        _store["expenses"][exp_id] = {
            "id": exp_id,
            "user_id": demo_user_id,
            "category_id": categories[exp["category_idx"]]["id"],
            "amount": exp["amount"],
            "date": exp_date,
            "note": exp["note"],
            "created_at": datetime.utcnow() - timedelta(days=exp["days_ago"]),
            "updated_at": None,
            "deleted_at": None,
        }
    
    # Add a recurring expense
    rec_id = str(uuid.uuid4())
    _store["recurring_expenses"][rec_id] = {
        "id": rec_id,
        "user_id": demo_user_id,
        "category_id": categories[3]["id"],  # Entertainment
        "name": "Netflix Subscription",
        "amount": Decimal("15.99"),
        "recurrence_type": RecurrenceType.MONTHLY,
        "day_of_week": None,
        "day_of_month": 15,
        "start_date": date.today() - timedelta(days=30),
        "end_date": None,
        "next_occurrence_date": date.today() + timedelta(days=5),
        "note": "Streaming subscription",
        "is_active": True,
        "created_at": datetime.utcnow(),
        "updated_at": None,
    }


# Run seed on module load
_seed()


# --- User CRUD ---
def create_user(email: str, password: str) -> dict:
    """Create a new user."""
    # Check email uniqueness
    for user in _store["users"].values():
        if user["email"].lower() == email.lower():
            raise ValueError("An account with this email already exists")
    
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": email.lower(),
        "password_hash": _hash_password(password),
        "status": UserStatus.PENDING_VERIFICATION,
        "email_verified_at": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    _store["users"][user_id] = user
    return user


def get_user_by_email(email: str) -> Optional[dict]:
    """Get user by email."""
    for user in _store["users"].values():
        if user["email"].lower() == email.lower():
            return user
    return None


def get_user_by_id(user_id: str) -> Optional[dict]:
    """Get user by ID."""
    return _store["users"].get(user_id)


def verify_user_email(user_id: str) -> bool:
    """Mark user email as verified."""
    user = _store["users"].get(user_id)
    if user:
        user["status"] = UserStatus.ACTIVE
        user["email_verified_at"] = datetime.utcnow()
        user["updated_at"] = datetime.utcnow()
        return True
    return False


def authenticate_user(email: str, password: str) -> Optional[dict]:
    """Authenticate user and return user if valid."""
    user = get_user_by_email(email)
    if user and _verify_password(password, user["password_hash"]):
        return user
    return None


def create_session(user_id: str) -> tuple[str, datetime]:
    """Create a new session for user, return token and expiry."""
    token = _generate_token()
    expires_at = datetime.utcnow() + timedelta(days=7)
    _store["sessions"][token] = {
        "user_id": user_id,
        "expires_at": expires_at,
    }
    return token, expires_at


def validate_session(token: str) -> Optional[str]:
    """Validate session token, return user_id if valid."""
    session = _store["sessions"].get(token)
    if session and session["expires_at"] > datetime.utcnow():
        return session["user_id"]
    return None


def delete_session(token: str) -> bool:
    """Delete a session (logout)."""
    if token in _store["sessions"]:
        del _store["sessions"][token]
        return True
    return False


def update_user_password(user_id: str, new_password: str) -> bool:
    """Update user password."""
    user = _store["users"].get(user_id)
    if user:
        user["password_hash"] = _hash_password(new_password)
        user["updated_at"] = datetime.utcnow()
        # Invalidate all sessions for this user
        tokens_to_remove = [
            token for token, session in _store["sessions"].items()
            if session["user_id"] == user_id
        ]
        for token in tokens_to_remove:
            del _store["sessions"][token]
        return True
    return False


# --- Category CRUD ---
def get_categories(user_id: Optional[str] = None) -> list[dict]:
    """Get all categories (default + user's custom if applicable)."""
    categories = []
    for cat in _store["categories"].values():
        if cat["is_default"] or cat["user_id"] == user_id:
            # Count expenses this month for user
            expense_count = 0
            if user_id:
                current_month = date.today().replace(day=1)
                for exp in _store["expenses"].values():
                    if (exp["user_id"] == user_id and 
                        exp["category_id"] == cat["id"] and 
                        exp["deleted_at"] is None and
                        exp["date"] >= current_month):
                        expense_count += 1
            
            categories.append({
                **cat,
                "expense_count_this_month": expense_count,
            })
    return categories


def get_category_by_id(category_id: str) -> Optional[dict]:
    """Get a category by ID."""
    return _store["categories"].get(category_id)


# --- Expense CRUD ---
def create_expense(
    user_id: str,
    amount: Decimal,
    category_id: str,
    expense_date: date,
    note: Optional[str] = None,
) -> dict:
    """Create a new expense."""
    category = get_category_by_id(category_id)
    if not category:
        raise ValueError("Category not found")
    
    expense_id = str(uuid.uuid4())
    expense = {
        "id": expense_id,
        "user_id": user_id,
        "category_id": category_id,
        "amount": amount,
        "date": expense_date,
        "note": note,
        "created_at": datetime.utcnow(),
        "updated_at": None,
        "deleted_at": None,
    }
    _store["expenses"][expense_id] = expense
    return {**expense, "category_name": category["name"]}


def get_expenses(
    user_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    category_id: Optional[str] = None,
    sort_by: str = "date",
    sort_order: str = "desc",
    page: int = 1,
    limit: int = 20,
) -> tuple[list[dict], int]:
    """Get expenses for a user with filtering and pagination."""
    expenses = []
    
    for exp in _store["expenses"].values():
        if exp["user_id"] != user_id or exp["deleted_at"] is not None:
            continue
        
        if date_from and exp["date"] < date_from:
            continue
        if date_to and exp["date"] > date_to:
            continue
        if category_id and exp["category_id"] != category_id:
            continue
        
        category = get_category_by_id(exp["category_id"])
        expenses.append({
            **exp,
            "category_name": category["name"] if category else "Unknown",
        })
    
    # Sort
    reverse = sort_order == "desc"
    if sort_by == "date":
        expenses.sort(key=lambda x: (x["date"], x["created_at"]), reverse=reverse)
    elif sort_by == "amount":
        expenses.sort(key=lambda x: x["amount"], reverse=reverse)
    
    # Pagination
    total = len(expenses)
    start = (page - 1) * limit
    end = start + limit
    
    return expenses[start:end], total


def get_expense_by_id(expense_id: str, user_id: str) -> Optional[dict]:
    """Get a single expense by ID."""
    expense = _store["expenses"].get(expense_id)
    if expense and expense["user_id"] == user_id and expense["deleted_at"] is None:
        category = get_category_by_id(expense["category_id"])
        return {
            **expense,
            "category_name": category["name"] if category else "Unknown",
        }
    return None


def update_expense(
    expense_id: str,
    user_id: str,
    amount: Optional[Decimal] = None,
    category_id: Optional[str] = None,
    expense_date: Optional[date] = None,
    note: Optional[str] = None,
) -> Optional[dict]:
    """Update an expense."""
    expense = _store["expenses"].get(expense_id)
    if not expense or expense["user_id"] != user_id or expense["deleted_at"] is not None:
        return None
    
    if amount is not None:
        expense["amount"] = amount
    if category_id is not None:
        category = get_category_by_id(category_id)
        if not category:
            raise ValueError("Category not found")
        expense["category_id"] = category_id
    if expense_date is not None:
        expense["date"] = expense_date
    if note is not None:
        expense["note"] = note
    
    expense["updated_at"] = datetime.utcnow()
    
    category = get_category_by_id(expense["category_id"])
    return {
        **expense,
        "category_name": category["name"] if category else "Unknown",
    }


def delete_expense(expense_id: str, user_id: str) -> bool:
    """Soft delete an expense."""
    expense = _store["expenses"].get(expense_id)
    if expense and expense["user_id"] == user_id and expense["deleted_at"] is None:
        expense["deleted_at"] = datetime.utcnow()
        return True
    return False


# --- Recurring Expense CRUD ---
def calculate_next_occurrence(
    recurrence_type: RecurrenceType,
    day_of_week: Optional[int],
    day_of_month: Optional[int],
    start_date: date,
    current_date: Optional[date] = None,
) -> date:
    """Calculate the next occurrence date for a recurring expense."""
    if current_date is None:
        current_date = date.today()
    
    if recurrence_type == RecurrenceType.DAILY:
        if start_date > current_date:
            return start_date
        return current_date
    
    elif recurrence_type == RecurrenceType.WEEKLY:
        if day_of_week is None:
            day_of_week = start_date.weekday()
        
        # Find next occurrence of day_of_week
        days_ahead = day_of_week - current_date.weekday()
        if days_ahead < 0:
            days_ahead += 7
        next_date = current_date + timedelta(days=days_ahead)
        
        if next_date < start_date:
            return calculate_next_occurrence(
                recurrence_type, day_of_week, day_of_month, 
                start_date, start_date
            )
        return next_date
    
    elif recurrence_type == RecurrenceType.MONTHLY:
        if day_of_month is None:
            day_of_month = start_date.day
        
        # Try this month
        try:
            next_date = current_date.replace(day=day_of_month)
            if next_date >= current_date and next_date >= start_date:
                return next_date
        except ValueError:
            pass
        
        # Try next month
        if current_date.month == 12:
            next_month = current_date.replace(year=current_date.year + 1, month=1, day=1)
        else:
            next_month = current_date.replace(month=current_date.month + 1, day=1)
        
        try:
            return next_month.replace(day=day_of_month)
        except ValueError:
            # Day doesn't exist in that month, use last day
            if next_month.month == 12:
                last_day = date(next_month.year + 1, 1, 1) - timedelta(days=1)
            else:
                last_day = date(next_month.year, next_month.month + 1, 1) - timedelta(days=1)
            return last_day
    
    return current_date


def get_upcoming_occurrences(
    recurrence_type: RecurrenceType,
    day_of_week: Optional[int],
    day_of_month: Optional[int],
    start_date: date,
    count: int = 3,
) -> list[date]:
    """Get the next N occurrences for preview."""
    occurrences = []
    current = start_date - timedelta(days=1)
    
    for _ in range(count):
        next_occ = calculate_next_occurrence(
            recurrence_type, day_of_week, day_of_month, start_date, current
        )
        if next_occ <= current:
            # Move to next period
            if recurrence_type == RecurrenceType.DAILY:
                current = next_occ + timedelta(days=1)
            elif recurrence_type == RecurrenceType.WEEKLY:
                current = next_occ + timedelta(days=1)
            elif recurrence_type == RecurrenceType.MONTHLY:
                current = next_occ + timedelta(days=1)
            next_occ = calculate_next_occurrence(
                recurrence_type, day_of_week, day_of_month, start_date, current
            )
        
        occurrences.append(next_occ)
        current = next_occ + timedelta(days=1)
    
    return occurrences


def create_recurring_expense(
    user_id: str,
    name: str,
    amount: Decimal,
    category_id: str,
    recurrence_type: RecurrenceType,
    start_date: date,
    day_of_week: Optional[int] = None,
    day_of_month: Optional[int] = None,
    end_date: Optional[date] = None,
    note: Optional[str] = None,
) -> dict:
    """Create a new recurring expense."""
    category = get_category_by_id(category_id)
    if not category:
        raise ValueError("Category not found")
    
    # Validate recurrence parameters
    if recurrence_type == RecurrenceType.WEEKLY and day_of_week is None:
        day_of_week = start_date.weekday()
    if recurrence_type == RecurrenceType.MONTHLY and day_of_month is None:
        day_of_month = min(start_date.day, 28)
    
    next_occurrence = calculate_next_occurrence(
        recurrence_type, day_of_week, day_of_month, start_date
    )
    
    rec_id = str(uuid.uuid4())
    recurring = {
        "id": rec_id,
        "user_id": user_id,
        "category_id": category_id,
        "name": name,
        "amount": amount,
        "recurrence_type": recurrence_type,
        "day_of_week": day_of_week,
        "day_of_month": day_of_month,
        "start_date": start_date,
        "end_date": end_date,
        "next_occurrence_date": next_occurrence,
        "note": note,
        "is_active": True,
        "created_at": datetime.utcnow(),
        "updated_at": None,
    }
    _store["recurring_expenses"][rec_id] = recurring
    
    upcoming = get_upcoming_occurrences(
        recurrence_type, day_of_week, day_of_month, start_date
    )
    
    return {
        **recurring,
        "category_name": category["name"],
        "upcoming_occurrences": upcoming,
    }


def get_recurring_expenses(user_id: str) -> list[dict]:
    """Get all recurring expenses for a user."""
    result = []
    for rec in _store["recurring_expenses"].values():
        if rec["user_id"] == user_id:
            category = get_category_by_id(rec["category_id"])
            result.append({
                **rec,
                "category_name": category["name"] if category else "Unknown",
                "upcoming_occurrences": [],
            })
    return result


def get_recurring_expense_by_id(rec_id: str, user_id: str) -> Optional[dict]:
    """Get a single recurring expense by ID."""
    rec = _store["recurring_expenses"].get(rec_id)
    if rec and rec["user_id"] == user_id:
        category = get_category_by_id(rec["category_id"])
        upcoming = get_upcoming_occurrences(
            rec["recurrence_type"],
            rec["day_of_week"],
            rec["day_of_month"],
            rec["start_date"],
        )
        return {
            **rec,
            "category_name": category["name"] if category else "Unknown",
            "upcoming_occurrences": upcoming,
        }
    return None


def update_recurring_expense(
    rec_id: str,
    user_id: str,
    **updates,
) -> Optional[dict]:
    """Update a recurring expense."""
    rec = _store["recurring_expenses"].get(rec_id)
    if not rec or rec["user_id"] != user_id:
        return None
    
    for key, value in updates.items():
        if value is not None and key in rec:
            if key == "category_id":
                category = get_category_by_id(value)
                if not category:
                    raise ValueError("Category not found")
            rec[key] = value
    
    # Recalculate next occurrence if recurrence params changed
    rec["next_occurrence_date"] = calculate_next_occurrence(
        rec["recurrence_type"],
        rec["day_of_week"],
        rec["day_of_month"],
        rec["start_date"],
    )
    
    rec["updated_at"] = datetime.utcnow()
    
    category = get_category_by_id(rec["category_id"])
    return {
        **rec,
        "category_name": category["name"] if category else "Unknown",
        "upcoming_occurrences": get_upcoming_occurrences(
            rec["recurrence_type"],
            rec["day_of_week"],
            rec["day_of_month"],
            rec["start_date"],
        ),
    }


def delete_recurring_expense(rec_id: str, user_id: str) -> bool:
    """Delete a recurring expense."""
    rec = _store["recurring_expenses"].get(rec_id)
    if rec and rec["user_id"] == user_id:
        del _store["recurring_expenses"][rec_id]
        return True
    return False


def advance_recurring_to_next(rec_id: str) -> Optional[date]:
    """Advance a recurring expense to its next occurrence."""
    rec = _store["recurring_expenses"].get(rec_id)
    if not rec:
        return None
    
    current = rec["next_occurrence_date"] + timedelta(days=1)
    
    if rec["end_date"] and current > rec["end_date"]:
        rec["is_active"] = False
        return rec["next_occurrence_date"]
    
    rec["next_occurrence_date"] = calculate_next_occurrence(
        rec["recurrence_type"],
        rec["day_of_week"],
        rec["day_of_month"],
        rec["start_date"],
        current,
    )
    rec["updated_at"] = datetime.utcnow()
    
    return rec["next_occurrence_date"]


def mark_recurring_as_paid(rec_id: str, user_id: str, occurrence_date: date) -> tuple[dict, dict]:
    """Mark a recurring expense as paid, creating an actual expense."""
    rec = get_recurring_expense_by_id(rec_id, user_id)
    if not rec:
        raise ValueError("Recurring expense not found")
    
    # Create the actual expense
    expense = create_expense(
        user_id=user_id,
        amount=rec["amount"],
        category_id=rec["category_id"],
        expense_date=occurrence_date,
        note=rec["note"],
    )
    
    # Advance to next occurrence
    advance_recurring_to_next(rec_id)
    
    # Get updated recurring expense
    updated_rec = get_recurring_expense_by_id(rec_id, user_id)
    
    return expense, updated_rec


# --- Reminders ---
def get_reminders(user_id: str, days_ahead: int = 7) -> list[dict]:
    """Get upcoming reminders for a user."""
    today = date.today()
    cutoff = today + timedelta(days=days_ahead)
    reminders = []
    
    for rec in _store["recurring_expenses"].values():
        if rec["user_id"] != user_id or not rec["is_active"]:
            continue
        
        next_date = rec["next_occurrence_date"]
        if next_date <= cutoff:
            category = get_category_by_id(rec["category_id"])
            days_until = (next_date - today).days
            reminders.append({
                "recurring_expense_id": rec["id"],
                "name": rec["name"],
                "amount": rec["amount"],
                "category_name": category["name"] if category else "Unknown",
                "due_date": next_date,
                "is_overdue": next_date < today,
                "days_until_due": days_until,
            })
    
    # Sort by due date
    reminders.sort(key=lambda x: x["due_date"])
    return reminders


# --- Analytics ---
def get_analytics_summary(user_id: str, period: str = "month") -> dict:
    """Get spending analytics summary."""
    today = date.today()
    
    if period == "week":
        start_of_period = today - timedelta(days=today.weekday())
        prev_start = start_of_period - timedelta(days=7)
        prev_end = start_of_period - timedelta(days=1)
    else:  # month
        start_of_period = today.replace(day=1)
        if today.month == 1:
            prev_start = date(today.year - 1, 12, 1)
        else:
            prev_start = date(today.year, today.month - 1, 1)
        prev_end = start_of_period - timedelta(days=1)
    
    # Current period expenses
    current_expenses = []
    prev_expenses = []
    category_totals: dict[str, Decimal] = {}
    
    for exp in _store["expenses"].values():
        if exp["user_id"] != user_id or exp["deleted_at"] is not None:
            continue
        
        if exp["date"] >= start_of_period:
            current_expenses.append(exp)
            cat_id = exp["category_id"]
            category_totals[cat_id] = category_totals.get(cat_id, Decimal("0")) + exp["amount"]
        elif prev_start <= exp["date"] <= prev_end:
            prev_expenses.append(exp)
    
    total_spent = sum(exp["amount"] for exp in current_expenses)
    prev_total = sum(exp["amount"] for exp in prev_expenses)
    
    days_in_period = (today - start_of_period).days + 1
    daily_average = total_spent / days_in_period if days_in_period > 0 else Decimal("0")
    
    # Category breakdown
    breakdown = []
    for cat_id, total in category_totals.items():
        category = get_category_by_id(cat_id)
        percentage = float(total / total_spent * 100) if total_spent > 0 else 0
        breakdown.append({
            "category_id": cat_id,
            "category_name": category["name"] if category else "Unknown",
            "total": total,
            "percentage": round(percentage, 1),
        })
    breakdown.sort(key=lambda x: x["total"], reverse=True)
    
    # Comparison
    if prev_total > 0:
        change_percentage = float((total_spent - prev_total) / prev_total * 100)
    else:
        change_percentage = 100.0 if total_spent > 0 else 0.0
    
    return {
        "total_spent": total_spent,
        "expense_count": len(current_expenses),
        "daily_average": round(daily_average, 2),
        "category_breakdown": breakdown,
        "comparison": {
            "previous_period_total": prev_total,
            "change_percentage": round(change_percentage, 1),
        },
    }


def get_analytics_trends(user_id: str, days: int = 30) -> dict:
    """Get spending trend data."""
    today = date.today()
    start_date = today - timedelta(days=days - 1)
    
    # Initialize daily totals
    daily_totals: dict[date, Decimal] = {}
    for i in range(days):
        d = start_date + timedelta(days=i)
        daily_totals[d] = Decimal("0")
    
    # Aggregate expenses
    for exp in _store["expenses"].values():
        if exp["user_id"] != user_id or exp["deleted_at"] is not None:
            continue
        if start_date <= exp["date"] <= today:
            daily_totals[exp["date"]] = daily_totals.get(exp["date"], Decimal("0")) + exp["amount"]
    
    # Convert to list
    daily_list = [
        {"date": d, "total": daily_totals[d]}
        for d in sorted(daily_totals.keys())
    ]
    
    # Calculate week-over-week change
    this_week_start = today - timedelta(days=6)
    last_week_start = this_week_start - timedelta(days=7)
    last_week_end = this_week_start - timedelta(days=1)
    
    this_week_total = sum(
        daily_totals.get(this_week_start + timedelta(days=i), Decimal("0"))
        for i in range(7)
    )
    last_week_total = sum(
        daily_totals.get(last_week_start + timedelta(days=i), Decimal("0"))
        for i in range(7)
    )
    
    if last_week_total > 0:
        weekly_change = float((this_week_total - last_week_total) / last_week_total * 100)
    else:
        weekly_change = 100.0 if this_week_total > 0 else 0.0
    
    # Calculate month-over-month (simplified: last 30 days vs 30 days before)
    mid_point = days // 2
    recent_total = sum(d["total"] for d in daily_list[mid_point:])
    earlier_total = sum(d["total"] for d in daily_list[:mid_point])
    
    if earlier_total > 0:
        monthly_change = float((recent_total - earlier_total) / earlier_total * 100)
    else:
        monthly_change = 100.0 if recent_total > 0 else 0.0
    
    return {
        "daily_totals": daily_list,
        "weekly_change_percentage": round(weekly_change, 1),
        "monthly_change_percentage": round(monthly_change, 1),
    }
