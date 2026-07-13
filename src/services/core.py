import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from calendar import monthrange
from src.database import get_store
from src.schemas import (
    TransactionRequest, TransactionUpdate,
    CategoryRequest, CategoryUpdate
)
from fastapi import HTTPException

_TRANSACTION_COLLECTION = "transactions"
_CATEGORY_COLLECTION = "categories"

# Category functions
def create_category(store: dict[str, Any], data: CategoryRequest) -> dict:
    # Check for unique name per type
    existing_categories = list(store[_CATEGORY_COLLECTION].values())
    for cat in existing_categories:
        if cat["name"].lower() == data.name.lower() and cat["type"] == data.type:
            raise HTTPException(status_code=422, detail=f"Category '{data.name}' already exists for type '{data.type}'")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_CATEGORY_COLLECTION][record_id] = record
    return record

def get_categories(store: dict[str, Any], type: Optional[str] = None) -> List[dict]:
    categories = list(store[_CATEGORY_COLLECTION].values())
    
    if type:
        categories = [c for c in categories if c["type"] == type]
    
    # Sort by name
    categories.sort(key=lambda x: x["name"].lower())
    return categories

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    return store[_CATEGORY_COLLECTION].get(category_id)

def update_category(store: dict[str, Any], category_id: str, data: CategoryRequest) -> Optional[dict]:
    record = store[_CATEGORY_COLLECTION].get(category_id)
    if not record:
        return None
    
    # Check for unique name per type (excluding current record)
    existing_categories = list(store[_CATEGORY_COLLECTION].values())
    for cat in existing_categories:
        if (cat["id"] != category_id and 
            cat["name"].lower() == data.name.lower() and 
            cat["type"] == data.type):
            raise HTTPException(status_code=422, detail=f"Category '{data.name}' already exists for type '{data.type}'")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[_CATEGORY_COLLECTION]:
        return False
    
    # Check for dependent transactions
    transactions = list(store[_TRANSACTION_COLLECTION].values())
    dependent_transactions = [t for t in transactions if t["category_id"] == category_id]
    if dependent_transactions:
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot delete category: {len(dependent_transactions)} transactions depend on it"
        )
    
    del store[_CATEGORY_COLLECTION][category_id]
    return True

# Transaction functions
def create_transaction(store: dict[str, Any], data: TransactionRequest) -> dict:
    # Verify category exists
    category = store[_CATEGORY_COLLECTION].get(data.category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Convert date to string for storage
    if isinstance(record["date"], date):
        record["date"] = record["date"].isoformat()
    
    # Convert Decimal to float for JSON serialization
    if isinstance(record["amount"], Decimal):
        record["amount"] = float(record["amount"])
    
    store[_TRANSACTION_COLLECTION][record_id] = record
    
    # Add category name for response
    record_copy = record.copy()
    record_copy["category_name"] = category["name"]
    return record_copy

def get_transaction(store: dict[str, Any], transaction_id: str) -> Optional[dict]:
    transaction = store[_TRANSACTION_COLLECTION].get(transaction_id)
    if not transaction:
        return None
    
    # Add category name
    category = store[_CATEGORY_COLLECTION].get(transaction["category_id"])
    transaction_copy = transaction.copy()
    transaction_copy["category_name"] = category["name"] if category else "Unknown"
    return transaction_copy

def get_transactions(store: dict[str, Any], month: Optional[str] = None, type: Optional[str] = None,
                    category: Optional[str] = None, page: int = 1, page_size: int = 50) -> dict:
    transactions = list(store[_TRANSACTION_COLLECTION].values())
    categories = {c["id"]: c for c in store[_CATEGORY_COLLECTION].values()}
    
    # Add category names to transactions
    for transaction in transactions:
        cat = categories.get(transaction["category_id"])
        transaction["category_name"] = cat["name"] if cat else "Unknown"
    
    # Filter by month (YYYY-MM format)
    if month:
        try:
            year, month_num = map(int, month.split("-"))
            transactions = [
                t for t in transactions 
                if isinstance(t["date"], str) and t["date"].startswith(f"{year:04d}-{month_num:02d}")
            ]
        except ValueError:
            pass  # Invalid month format, ignore filter
    
    # Filter by type
    if type:
        transactions = [t for t in transactions if t["type"] == type]
    
    # Filter by category (search in category name)
    if category:
        category_lower = category.lower()
        transactions = [
            t for t in transactions 
            if category_lower in t.get("category_name", "").lower()
        ]
    
    # Sort by date DESC (newest first)
    transactions.sort(key=lambda t: t.get("date", ""), reverse=True)
    
    # Paginate
    total_count = len(transactions)
    start = (page - 1) * page_size
    paginated = transactions[start:start + page_size]
    total_pages = (total_count + page_size - 1) // page_size
    
    return {
        "transactions": paginated,
        "total_count": total_count,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def get_monthly_summary(store: dict[str, Any], month: Optional[str] = None) -> dict:
    if not month:
        # Default to current month
        today = date.today()
        month = f"{today.year:04d}-{today.month:02d}"
    
    try:
        year, month_num = map(int, month.split("-"))
    except ValueError:
        # Invalid format, use current month
        today = date.today()
        year, month_num = today.year, today.month
        month = f"{year:04d}-{month_num:02d}"
    
    transactions = list(store[_TRANSACTION_COLLECTION].values())
    
    # Filter transactions for the specified month
    monthly_transactions = []
    for t in transactions:
        if isinstance(t["date"], str) and t["date"].startswith(f"{year:04d}-{month_num:02d}"):
            monthly_transactions.append(t)
    
    total_income = Decimal("0")
    total_expenses = Decimal("0")
    income_count = 0
    expense_count = 0
    
    for t in monthly_transactions:
        amount = Decimal(str(t["amount"]))
        if t["type"] == "income":
            total_income += amount
            income_count += 1
        else:
            total_expenses += amount
            expense_count += 1
    
    net_income = total_income - total_expenses
    
    return {
        "month": month,
        "total_income": total_income,
        "total_expenses": total_expenses,
        "net_income": net_income,
        "income_count": income_count,
        "expense_count": expense_count
    }

def get_chart_data(store: dict[str, Any], months: int = 12) -> List[dict]:
    today = date.today()
    chart_data = []
    
    for i in range(months):
        # Calculate month offset using timedelta
        target_date = today.replace(day=1) - timedelta(days=i * 30)
        # Adjust to first day of the month
        target_date = target_date.replace(day=1)
        
        # Get the correct year and month
        if target_date.month == today.month and target_date.year == today.year:
            # Current month, use today's date calculations
            year, month_num = today.year, today.month
        else:
            # Use a more precise calculation for other months
            month_offset = i
            year = today.year
            month_num = today.month - month_offset
            
            while month_num <= 0:
                month_num += 12
                year -= 1
        
        month_str = f"{year:04d}-{month_num:02d}"
        
        transactions = list(store[_TRANSACTION_COLLECTION].values())
        monthly_transactions = [
            t for t in transactions 
            if isinstance(t["date"], str) and t["date"].startswith(month_str)
        ]
        
        income = Decimal("0")
        expenses = Decimal("0")
        
        for t in monthly_transactions:
            amount = Decimal(str(t["amount"]))
            if t["type"] == "income":
                income += amount
            else:
                expenses += amount
        
        chart_data.append({
            "month": month_str,
            "income": income,
            "expenses": expenses
        })
    
    # Reverse to show oldest to newest
    chart_data.reverse()
    return chart_data

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed categories first
    if not store[_CATEGORY_COLLECTION]:
        # Income categories
        income_categories = [
            {"name": "Salary", "type": "income", "color": "#22c55e"},
            {"name": "Freelance", "type": "income", "color": "#3b82f6"},
            {"name": "Investments", "type": "income", "color": "#8b5cf6"},
            {"name": "Other Income", "type": "income", "color": "#06b6d4"}
        ]
        
        # Expense categories  
        expense_categories = [
            {"name": "Food & Dining", "type": "expense", "color": "#ef4444"},
            {"name": "Transportation", "type": "expense", "color": "#f59e0b"},
            {"name": "Shopping", "type": "expense", "color": "#ec4899"},
            {"name": "Entertainment", "type": "expense", "color": "#6366f1"},
            {"name": "Bills & Utilities", "type": "expense", "color": "#64748b"},
            {"name": "Healthcare", "type": "expense", "color": "#10b981"},
            {"name": "Travel", "type": "expense", "color": "#f97316"}
        ]
        
        for cat_data in income_categories + expense_categories:
            category_id = str(uuid.uuid4())
            now = datetime.utcnow()
            category = {
                "id": category_id,
                **cat_data,
                "created_at": now,
                "updated_at": now
            }
            store[_CATEGORY_COLLECTION][category_id] = category
    
    # Seed transactions
    if not store[_TRANSACTION_COLLECTION]:
        categories = list(store[_CATEGORY_COLLECTION].values())
        income_cats = [c for c in categories if c["type"] == "income"]
        expense_cats = [c for c in categories if c["type"] == "expense"]
        
        today = date.today()
        
        # Sample transactions for the last 3 months
        sample_transactions = [
            # Current month
            {"date": today, "amount": 5000.00, "description": "Monthly Salary", "category": income_cats[0], "type": "income"},
            {"date": today - timedelta(days=2), "amount": 85.50, "description": "Grocery Shopping", "category": expense_cats[0], "type": "expense"},
            {"date": today - timedelta(days=5), "amount": 45.00, "description": "Gas Station", "category": expense_cats[1], "type": "expense"},
            {"date": today - timedelta(days=7), "amount": 120.00, "description": "Restaurant Dinner", "category": expense_cats[0], "type": "expense"},
            {"date": today - timedelta(days=10), "amount": 800.00, "description": "Freelance Project", "category": income_cats[1], "type": "income"},
            
            # Last month
            {"date": today - timedelta(days=35), "amount": 5000.00, "description": "Monthly Salary", "category": income_cats[0], "type": "income"},
            {"date": today - timedelta(days=40), "amount": 250.00, "description": "Electric Bill", "category": expense_cats[4], "type": "expense"},
            {"date": today - timedelta(days=42), "amount": 180.00, "description": "Clothing Purchase", "category": expense_cats[2], "type": "expense"},
            {"date": today - timedelta(days=50), "amount": 95.00, "description": "Movie & Dinner", "category": expense_cats[3], "type": "expense"},
            
            # Two months ago
            {"date": today - timedelta(days=65), "amount": 5000.00, "description": "Monthly Salary", "category": income_cats[0], "type": "income"},
            {"date": today - timedelta(days=70), "amount": 1200.00, "description": "Flight Tickets", "category": expense_cats[6], "type": "expense"},
            {"date": today - timedelta(days=75), "amount": 300.00, "description": "Hotel Booking", "category": expense_cats[6], "type": "expense"}
        ]
        
        for trans_data in sample_transactions:
            transaction_id = str(uuid.uuid4())
            now = datetime.utcnow()
            transaction = {
                "id": transaction_id,
                "date": trans_data["date"].isoformat(),
                "amount": trans_data["amount"],
                "description": trans_data["description"],
                "category_id": trans_data["category"]["id"],
                "type": trans_data["type"],
                "created_at": now,
                "updated_at": now
            }
            store[_TRANSACTION_COLLECTION][transaction_id] = transaction