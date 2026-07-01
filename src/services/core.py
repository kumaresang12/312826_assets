import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    PreferencesUpdateRequest
)

_USERS = "users"
_ACCOUNTS = "accounts"
_TRANSACTIONS = "transactions"
_PREFERENCES = "preferences"


def _next_account_number(store: dict[str, Any]) -> str:
    count = len(store[_ACCOUNTS])
    return f"ACC-{count + 1:09d}"


def _next_reference_number(store: dict[str, Any]) -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    count = len(store[_TRANSACTIONS])
    return f"TXN-{today}-{count + 1:05d}"


# User functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    # Check email uniqueness
    for user in store[_USERS].values():
        if user["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USERS].get(user_id)


def get_users(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_USERS].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store[_USERS].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> dict:
    if user_id not in store[_USERS]:
        return {"success": False, "reason": "not_found"}
    
    # Check if user has active accounts with non-zero balance
    for account in store[_ACCOUNTS].values():
        if account.get("user_id") == user_id:
            if account.get("status") == "active" and account.get("balance", 0) > 0:
                return {"success": False, "reason": "User has active accounts with non-zero balance"}
    
    # Soft delete by setting status to inactive
    store[_USERS][user_id]["status"] = "inactive"
    store[_USERS][user_id]["updated_at"] = datetime.utcnow()
    
    # Remove related preferences
    prefs_to_delete = [pid for pid, pref in store[_PREFERENCES].items() 
                       if pref.get("user_id") == user_id]
    for pid in prefs_to_delete:
        del store[_PREFERENCES][pid]
    
    return {"success": True}


# Account functions
def get_account(store: dict[str, Any], account_id: str) -> Optional[dict]:
    return store[_ACCOUNTS].get(account_id)


def get_accounts(
    store: dict[str, Any],
    user_id: str = None,
    account_type: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_ACCOUNTS].values())
    
    # Filter by user_id
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    # Filter by account_type
    if account_type:
        items = [i for i in items if i.get("account_type") == account_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def create_account(store: dict[str, Any], user_id: str, account_type: str, 
                   balance: float = 0, currency: str = "INR") -> Optional[dict]:
    # Verify user exists
    if user_id not in store[_USERS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "account_number": _next_account_number(store),
        "account_type": account_type,
        "balance": balance,
        "currency": currency,
        "status": "active",
        "user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store[_ACCOUNTS][record_id] = record
    return record


# Transaction functions
def get_transaction(store: dict[str, Any], transaction_id: str) -> Optional[dict]:
    return store[_TRANSACTIONS].get(transaction_id)


def get_transactions(
    store: dict[str, Any],
    account_id: str = None,
    transaction_type: str = None,
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    min_amount: float = None,
    max_amount: float = None,
    sort_by: str = "transaction_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TRANSACTIONS].values())
    
    # Filter by account_id
    if account_id:
        items = [i for i in items if i.get("account_id") == account_id]
    
    # Filter by transaction_type
    if transaction_type:
        items = [i for i in items if i.get("transaction_type") == transaction_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        date_from_dt = datetime.fromisoformat(date_from)
        items = [i for i in items if i.get("transaction_date") and i["transaction_date"] >= date_from_dt]
    
    if date_to:
        date_to_dt = datetime.fromisoformat(date_to + "T23:59:59")
        items = [i for i in items if i.get("transaction_date") and i["transaction_date"] <= date_to_dt]
    
    # Filter by amount range
    if min_amount is not None:
        items = [i for i in items if i.get("amount", 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if i.get("amount", 0) <= max_amount]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def create_transaction(
    store: dict[str, Any],
    account_id: str,
    transaction_type: str,
    amount: float,
    description: str,
    currency: str = "INR",
    status: str = "completed",
    counterparty_name: str = None,
    counterparty_account: str = None,
    transaction_date: datetime = None
) -> Optional[dict]:
    # Verify account exists
    if account_id not in store[_ACCOUNTS]:
        return None
    
    # Amount must be positive
    if amount <= 0:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "reference_number": _next_reference_number(store),
        "account_id": account_id,
        "transaction_type": transaction_type,
        "amount": amount,
        "currency": currency,
        "description": description,
        "status": status,
        "transaction_date": transaction_date or now,
        "counterparty_name": counterparty_name,
        "counterparty_account": counterparty_account,
        "created_at": now,
    }
    store[_TRANSACTIONS][record_id] = record
    return record


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    users = list(store[_USERS].values())
    accounts = list(store[_ACCOUNTS].values())
    transactions = list(store[_TRANSACTIONS].values())
    
    total_users = len(users)
    active_users = len([u for u in users if u.get("status") == "active"])
    total_accounts = len(accounts)
    total_balance = sum(a.get("balance", 0) for a in accounts)
    
    # Recent transactions (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_transactions_count = len([
        t for t in transactions 
        if t.get("transaction_date") and t["transaction_date"] >= seven_days_ago
    ])
    
    # Pending transactions
    pending_transactions_count = len([
        t for t in transactions if t.get("status") == "pending"
    ])
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "total_accounts": total_accounts,
        "total_balance": total_balance,
        "recent_transactions_count": recent_transactions_count,
        "pending_transactions_count": pending_transactions_count
    }


# Preferences functions
_DEFAULT_PREFS_ID = "default-preferences-id"


def get_preferences(store: dict[str, Any]) -> dict:
    # Return existing or create default
    if _DEFAULT_PREFS_ID in store[_PREFERENCES]:
        return store[_PREFERENCES][_DEFAULT_PREFS_ID]
    
    now = datetime.utcnow()
    default_prefs = {
        "id": _DEFAULT_PREFS_ID,
        "theme": "light",
        "language": "en",
        "notification_email": True,
        "notification_sms": False,
        "default_currency": "INR",
        "date_format": "DD/MM/YYYY",
        "updated_at": now
    }
    store[_PREFERENCES][_DEFAULT_PREFS_ID] = default_prefs
    return default_prefs


def update_preferences(store: dict[str, Any], data: PreferencesUpdateRequest) -> dict:
    prefs = get_preferences(store)
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            prefs[field] = value
    prefs["updated_at"] = datetime.utcnow()
    return prefs


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_USERS]:
        return  # Already seeded
    
    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_USERS][user1_id] = {
        "id": user1_id,
        "name": "Rajesh Kumar",
        "email": "rajesh.kumar@hdfc.com",
        "phone": "+91-9876543210",
        "role": "admin",
        "status": "active",
        "department": "IT Operations",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5)
    }
    
    store[_USERS][user2_id] = {
        "id": user2_id,
        "name": "Priya Sharma",
        "email": "priya.sharma@hdfc.com",
        "phone": "+91-9876543211",
        "role": "manager",
        "status": "active",
        "department": "Retail Banking",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2)
    }
    
    store[_USERS][user3_id] = {
        "id": user3_id,
        "name": "Amit Patel",
        "email": "amit.patel@hdfc.com",
        "phone": "+91-9876543212",
        "role": "user",
        "status": "active",
        "department": "Customer Service",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1)
    }
    
    store[_USERS][user4_id] = {
        "id": user4_id,
        "name": "Sunita Verma",
        "email": "sunita.verma@hdfc.com",
        "phone": "+91-9876543213",
        "role": "user",
        "status": "inactive",
        "department": "Operations",
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=30)
    }
    
    # Create accounts
    acc1_id = str(uuid.uuid4())
    acc2_id = str(uuid.uuid4())
    acc3_id = str(uuid.uuid4())
    acc4_id = str(uuid.uuid4())
    acc5_id = str(uuid.uuid4())
    
    store[_ACCOUNTS][acc1_id] = {
        "id": acc1_id,
        "account_number": "ACC-000000001",
        "account_type": "savings",
        "balance": 125000.50,
        "currency": "INR",
        "status": "active",
        "user_id": user1_id,
        "created_at": now - timedelta(days=85),
        "updated_at": now - timedelta(days=1)
    }
    
    store[_ACCOUNTS][acc2_id] = {
        "id": acc2_id,
        "account_number": "ACC-000000002",
        "account_type": "current",
        "balance": 450000.00,
        "currency": "INR",
        "status": "active",
        "user_id": user1_id,
        "created_at": now - timedelta(days=80),
        "updated_at": now - timedelta(days=2)
    }
    
    store[_ACCOUNTS][acc3_id] = {
        "id": acc3_id,
        "account_number": "ACC-000000003",
        "account_type": "savings",
        "balance": 75000.25,
        "currency": "INR",
        "status": "active",
        "user_id": user2_id,
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=3)
    }
    
    store[_ACCOUNTS][acc4_id] = {
        "id": acc4_id,
        "account_number": "ACC-000000004",
        "account_type": "fixed_deposit",
        "balance": 500000.00,
        "currency": "INR",
        "status": "active",
        "user_id": user2_id,
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=50)
    }
    
    store[_ACCOUNTS][acc5_id] = {
        "id": acc5_id,
        "account_number": "ACC-000000005",
        "account_type": "savings",
        "balance": 0.00,
        "currency": "INR",
        "status": "dormant",
        "user_id": user4_id,
        "created_at": now - timedelta(days=100),
        "updated_at": now - timedelta(days=60)
    }
    
    # Create transactions
    txn1_id = str(uuid.uuid4())
    txn2_id = str(uuid.uuid4())
    txn3_id = str(uuid.uuid4())
    txn4_id = str(uuid.uuid4())
    txn5_id = str(uuid.uuid4())
    
    store[_TRANSACTIONS][txn1_id] = {
        "id": txn1_id,
        "reference_number": "TXN-20240115-00001",
        "account_id": acc1_id,
        "transaction_type": "credit",
        "amount": 50000.00,
        "currency": "INR",
        "description": "Salary Credit - January 2024",
        "status": "completed",
        "transaction_date": now - timedelta(days=3),
        "counterparty_name": "HDFC Payroll",
        "counterparty_account": None,
        "created_at": now - timedelta(days=3)
    }
    
    store[_TRANSACTIONS][txn2_id] = {
        "id": txn2_id,
        "reference_number": "TXN-20240115-00002",
        "account_id": acc1_id,
        "transaction_type": "debit",
        "amount": 15000.00,
        "currency": "INR",
        "description": "Rent Payment",
        "status": "completed",
        "transaction_date": now - timedelta(days=2),
        "counterparty_name": "ABC Housing Society",
        "counterparty_account": "ACC-999888777",
        "created_at": now - timedelta(days=2)
    }
    
    store[_TRANSACTIONS][txn3_id] = {
        "id": txn3_id,
        "reference_number": "TXN-20240115-00003",
        "account_id": acc2_id,
        "transaction_type": "transfer",
        "amount": 25000.00,
        "currency": "INR",
        "description": "Fund Transfer to Savings",
        "status": "completed",
        "transaction_date": now - timedelta(days=1),
        "counterparty_name": "Self",
        "counterparty_account": "ACC-000000001",
        "created_at": now - timedelta(days=1)
    }
    
    store[_TRANSACTIONS][txn4_id] = {
        "id": txn4_id,
        "reference_number": "TXN-20240115-00004",
        "account_id": acc3_id,
        "transaction_type": "credit",
        "amount": 35000.00,
        "currency": "INR",
        "description": "Salary Credit - January 2024",
        "status": "completed",
        "transaction_date": now - timedelta(days=3),
        "counterparty_name": "HDFC Payroll",
        "counterparty_account": None,
        "created_at": now - timedelta(days=3)
    }
    
    store[_TRANSACTIONS][txn5_id] = {
        "id": txn5_id,
        "reference_number": "TXN-20240115-00005",
        "account_id": acc1_id,
        "transaction_type": "debit",
        "amount": 5000.00,
        "currency": "INR",
        "description": "Electricity Bill Payment",
        "status": "pending",
        "transaction_date": now,
        "counterparty_name": "Tata Power",
        "counterparty_account": "TATA-BILL-001",
        "created_at": now
    }
    
    # Create default preferences
    store[_PREFERENCES][_DEFAULT_PREFS_ID] = {
        "id": _DEFAULT_PREFS_ID,
        "theme": "light",
        "language": "en",
        "notification_email": True,
        "notification_sms": False,
        "default_currency": "INR",
        "date_format": "DD/MM/YYYY",
        "updated_at": now
    }