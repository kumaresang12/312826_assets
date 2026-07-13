import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    Currency, ExchangeRate, ConversionRequest, ConversionResponse,
    TripCreateRequest, TripUpdateRequest,
    ExpenseCreateRequest, ExpenseUpdateRequest,
    BudgetCreateRequest, BudgetUpdateRequest
)
from src.database import get_store

# Currency functions
def get_currencies(store: dict[str, Any]) -> List[dict]:
    """Get all supported currencies."""
    return list(store["currencies"].values())

def get_exchange_rate(store: dict[str, Any], base: str, target: str) -> Optional[dict]:
    """Get exchange rate between two currencies."""
    # Look for direct rate
    for rate in store["exchange_rates"].values():
        if rate["base"] == base and rate["target"] == target:
            return rate
    
    # Look for inverse rate
    for rate in store["exchange_rates"].values():
        if rate["base"] == target and rate["target"] == base:
            return {
                "base": base,
                "target": target,
                "rate": 1.0 / rate["rate"],
                "updated_at": rate["updated_at"]
            }
    
    return None

def convert_currency(store: dict[str, Any], data: ConversionRequest) -> dict:
    """Convert currency amount."""
    if data.from_currency == data.to_currency:
        return {
            "original_amount": data.amount,
            "converted_amount": data.amount,
            "from_currency": data.from_currency,
            "to_currency": data.to_currency,
            "rate": 1.0,
            "converted_at": datetime.utcnow()
        }
    
    rate_info = get_exchange_rate(store, data.from_currency, data.to_currency)
    if not rate_info:
        # Default rate if not found
        rate = 1.0
    else:
        rate = rate_info["rate"]
    
    converted_amount = data.amount * rate
    
    return {
        "original_amount": data.amount,
        "converted_amount": converted_amount,
        "from_currency": data.from_currency,
        "to_currency": data.to_currency,
        "rate": rate,
        "converted_at": datetime.utcnow()
    }

# Trip functions
def create_trip(store: dict[str, Any], data: TripCreateRequest) -> dict:
    """Create a new trip."""
    # Validate currency exists
    if data.base_currency not in store["currencies"]:
        return None
    
    # Validate date range
    if data.end_date < data.start_date:
        return None
    
    trip_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    # Determine status based on dates
    if data.start_date > today:
        status = "upcoming"
    elif data.end_date < today:
        status = "completed"
    else:
        status = "active"
    
    trip = {
        "id": trip_id,
        **data.model_dump(),
        "status": status,
        "created_at": now,
        "updated_at": now
    }
    
    store["trips"][trip_id] = trip
    return trip

def get_trips(store: dict[str, Any], status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get trips with optional filtering and pagination."""
    items = list(store["trips"].values())
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by start_date descending
    items.sort(key=lambda x: x.get("start_date", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_trip(store: dict[str, Any], trip_id: str) -> Optional[dict]:
    """Get trip by ID."""
    return store["trips"].get(trip_id)

def update_trip(store: dict[str, Any], trip_id: str, data: TripUpdateRequest) -> Optional[dict]:
    """Update trip."""
    trip = store["trips"].get(trip_id)
    if not trip:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate date range if both dates are provided
    start_date = update_data.get("start_date", trip["start_date"])
    end_date = update_data.get("end_date", trip["end_date"])
    
    if isinstance(start_date, str):
        start_date = datetime.strptime(start_date, "%Y-%m-%d").date()
    if isinstance(end_date, str):
        end_date = datetime.strptime(end_date, "%Y-%m-%d").date()
    
    if end_date < start_date:
        return None
    
    # Update fields
    for field, value in update_data.items():
        trip[field] = value
    
    # Auto-update status if not explicitly provided
    if "status" not in update_data:
        today = date.today()
        if start_date > today:
            trip["status"] = "upcoming"
        elif end_date < today:
            trip["status"] = "completed"
        else:
            trip["status"] = "active"
    
    trip["updated_at"] = datetime.utcnow()
    return trip

def delete_trip(store: dict[str, Any], trip_id: str) -> bool:
    """Delete trip and cascade delete expenses and budgets."""
    if trip_id not in store["trips"]:
        return False
    
    # Delete related expenses
    expenses_to_delete = [
        exp_id for exp_id, expense in store["expenses"].items()
        if expense["trip_id"] == trip_id
    ]
    for exp_id in expenses_to_delete:
        del store["expenses"][exp_id]
    
    # Delete related budgets
    budgets_to_delete = [
        budget_id for budget_id, budget in store["budgets"].items()
        if budget["trip_id"] == trip_id
    ]
    for budget_id in budgets_to_delete:
        del store["budgets"][budget_id]
    
    # Delete trip
    del store["trips"][trip_id]
    return True

# Expense functions
def create_expense(store: dict[str, Any], data: ExpenseCreateRequest) -> Optional[dict]:
    """Create a new expense."""
    # Validate trip exists
    if data.trip_id not in store["trips"]:
        return None
    
    # Validate currency exists
    if data.currency not in store["currencies"]:
        return None
    
    expense_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    expense = {
        "id": expense_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store["expenses"][expense_id] = expense
    return expense

def get_expenses(store: dict[str, Any], trip_id: Optional[str] = None, category: Optional[str] = None,
                currency: Optional[str] = None, date_from: Optional[str] = None, date_to: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get expenses with filtering and pagination."""
    items = list(store["expenses"].values())
    
    # Apply filters
    if trip_id:
        items = [item for item in items if item.get("trip_id") == trip_id]
    
    if category:
        items = [item for item in items if item.get("category") == category]
    
    if currency:
        items = [item for item in items if item.get("currency") == currency]
    
    if date_from:
        from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
        items = [item for item in items if datetime.strptime(item.get("date", ""), "%Y-%m-%d").date() >= from_date]
    
    if date_to:
        to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
        items = [item for item in items if datetime.strptime(item.get("date", ""), "%Y-%m-%d").date() <= to_date]
    
    # Sort by date descending
    items.sort(key=lambda x: x.get("date", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    """Get expense by ID."""
    return store["expenses"].get(expense_id)

def update_expense(store: dict[str, Any], expense_id: str, data: ExpenseUpdateRequest) -> Optional[dict]:
    """Update expense."""
    expense = store["expenses"].get(expense_id)
    if not expense:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate currency if provided
    if "currency" in update_data and update_data["currency"] not in store["currencies"]:
        return None
    
    for field, value in update_data.items():
        expense[field] = value
    
    expense["updated_at"] = datetime.utcnow()
    return expense

def delete_expense(store: dict[str, Any], expense_id: str) -> bool:
    """Delete expense."""
    if expense_id not in store["expenses"]:
        return False
    
    del store["expenses"][expense_id]
    return True

# Budget functions
def create_budget(store: dict[str, Any], data: BudgetCreateRequest) -> Optional[dict]:
    """Create a new budget."""
    # Validate trip exists
    if data.trip_id not in store["trips"]:
        return None
    
    # Validate currency exists
    if data.currency not in store["currencies"]:
        return None
    
    # Check for existing budget with same trip_id and category
    for budget in store["budgets"].values():
        if budget["trip_id"] == data.trip_id and budget["category"] == data.category:
            return None  # Budget already exists for this category
    
    budget_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    budget = {
        "id": budget_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store["budgets"][budget_id] = budget
    return _calculate_budget_spent(store, budget)

def get_budgets(store: dict[str, Any], trip_id: Optional[str] = None) -> List[dict]:
    """Get budgets with computed spent amounts."""
    items = list(store["budgets"].values())
    
    if trip_id:
        items = [item for item in items if item.get("trip_id") == trip_id]
    
    # Calculate spent amounts
    result = []
    for budget in items:
        result.append(_calculate_budget_spent(store, budget))
    
    return result

def update_budget(store: dict[str, Any], budget_id: str, data: BudgetUpdateRequest) -> Optional[dict]:
    """Update budget."""
    budget = store["budgets"].get(budget_id)
    if not budget:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate currency if provided
    if "currency" in update_data and update_data["currency"] not in store["currencies"]:
        return None
    
    for field, value in update_data.items():
        budget[field] = value
    
    budget["updated_at"] = datetime.utcnow()
    return _calculate_budget_spent(store, budget)

def delete_budget(store: dict[str, Any], budget_id: str) -> bool:
    """Delete budget."""
    if budget_id not in store["budgets"]:
        return False
    
    del store["budgets"][budget_id]
    return True

def _calculate_budget_spent(store: dict[str, Any], budget: dict) -> dict:
    """Calculate spent amount for a budget."""
    spent_amount = 0.0
    
    for expense in store["expenses"].values():
        if (expense["trip_id"] == budget["trip_id"] and 
            expense["category"] == budget["category"]):
            spent_amount += expense["amount"]
    
    return {
        **budget,
        "spent_amount": spent_amount
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed currencies
    if not store["currencies"]:
        currencies = [
            {"code": "USD", "name": "US Dollar", "symbol": "$"},
            {"code": "EUR", "name": "Euro", "symbol": "€"},
            {"code": "GBP", "name": "British Pound", "symbol": "£"},
            {"code": "JPY", "name": "Japanese Yen", "symbol": "¥"},
            {"code": "CAD", "name": "Canadian Dollar", "symbol": "C$"},
        ]
        for currency in currencies:
            store["currencies"][currency["code"]] = currency
    
    # Seed exchange rates
    if not store["exchange_rates"]:
        rates = [
            {"base": "USD", "target": "EUR", "rate": 0.85, "updated_at": datetime.utcnow()},
            {"base": "USD", "target": "GBP", "rate": 0.73, "updated_at": datetime.utcnow()},
            {"base": "USD", "target": "JPY", "rate": 110.0, "updated_at": datetime.utcnow()},
            {"base": "USD", "target": "CAD", "rate": 1.25, "updated_at": datetime.utcnow()},
            {"base": "EUR", "target": "GBP", "rate": 0.86, "updated_at": datetime.utcnow()},
        ]
        for i, rate in enumerate(rates):
            rate_id = str(uuid.uuid4())
            store["exchange_rates"][rate_id] = {"id": rate_id, **rate, "created_at": datetime.utcnow()}
    
    # Seed trips
    if not store["trips"]:
        today = date.today()
        trips_data = [
            {
                "name": "European Adventure",
                "destination": "Paris, France",
                "start_date": today + timedelta(days=30),
                "end_date": today + timedelta(days=45),
                "base_currency": "EUR",
                "description": "Two weeks exploring Paris and surrounding areas"
            },
            {
                "name": "Japan Business Trip",
                "destination": "Tokyo, Japan",
                "start_date": today - timedelta(days=10),
                "end_date": today + timedelta(days=5),
                "base_currency": "JPY",
                "description": "Business meetings and cultural exploration"
            },
            {
                "name": "London Weekend",
                "destination": "London, UK",
                "start_date": today - timedelta(days=30),
                "end_date": today - timedelta(days=27),
                "base_currency": "GBP",
                "description": "Quick weekend getaway"
            }
        ]
        
        for trip_data in trips_data:
            trip_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            # Determine status
            if trip_data["start_date"] > today:
                status = "upcoming"
            elif trip_data["end_date"] < today:
                status = "completed"
            else:
                status = "active"
            
            trip = {
                "id": trip_id,
                **trip_data,
                "status": status,
                "created_at": now,
                "updated_at": now
            }
            store["trips"][trip_id] = trip
    
    # Seed expenses
    if not store["expenses"]:
        trip_ids = list(store["trips"].keys())
        if trip_ids:
            expenses_data = [
                {
                    "trip_id": trip_ids[0],
                    "amount": 120.50,
                    "currency": "EUR",
                    "category": "accommodation",
                    "description": "Hotel booking for Paris",
                    "date": today + timedelta(days=32),
                    "notes": "Downtown hotel with great reviews"
                },
                {
                    "trip_id": trip_ids[1],
                    "amount": 45.75,
                    "currency": "JPY",
                    "category": "food",
                    "description": "Sushi dinner",
                    "date": today - timedelta(days=5),
                    "notes": "Amazing authentic sushi restaurant"
                },
                {
                    "trip_id": trip_ids[2],
                    "amount": 25.00,
                    "currency": "GBP",
                    "category": "transport",
                    "description": "Underground day pass",
                    "date": today - timedelta(days=29),
                    "notes": "Tube travel around London"
                }
            ]
            
            for expense_data in expenses_data:
                expense_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                expense = {
                    "id": expense_id,
                    **expense_data,
                    "created_at": now,
                    "updated_at": now
                }
                store["expenses"][expense_id] = expense
    
    # Seed budgets
    if not store["budgets"]:
        trip_ids = list(store["trips"].keys())
        if trip_ids:
            budgets_data = [
                {
                    "trip_id": trip_ids[0],
                    "category": "accommodation",
                    "amount": 1000.00,
                    "currency": "EUR"
                },
                {
                    "trip_id": trip_ids[0],
                    "category": "food",
                    "amount": 500.00,
                    "currency": "EUR"
                },
                {
                    "trip_id": trip_ids[1],
                    "category": "food",
                    "amount": 300.00,
                    "currency": "JPY"
                }
            ]
            
            for budget_data in budgets_data:
                budget_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                budget = {
                    "id": budget_id,
                    **budget_data,
                    "created_at": now,
                    "updated_at": now
                }
                store["budgets"][budget_id] = budget