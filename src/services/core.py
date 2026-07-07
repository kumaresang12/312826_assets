import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import AccountUpdateRequest, TransferCreateRequest, TransferUpdateRequest
from src.database import get_store

# Transaction-related business logic
def create_transaction(store: dict[str, Any], account_id: str, amount: float, 
                      transaction_type: str, category: str, description: str,
                      reference_number: str = None) -> dict:
    """Create a transaction record and update account balance."""
    transaction_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get current account balance
    account = store["accounts"].get(account_id)
    if not account:
        return None
    
    # Calculate new balance
    if transaction_type == "DEBIT":
        new_balance = account["balance"] - amount
    else:  # CREDIT
        new_balance = account["balance"] + amount
    
    # Update account balance
    account["balance"] = new_balance
    account["updated_at"] = now
    
    transaction = {
        "id": transaction_id,
        "account_id": account_id,
        "amount": amount,
        "transaction_type": transaction_type,
        "category": category,
        "status": "COMPLETED",
        "description": description,
        "reference_number": reference_number,
        "balance_after": new_balance,
        "created_at": now,
    }
    store["transactions"][transaction_id] = transaction
    return transaction

def _next_transfer_number(store: dict[str, Any]) -> str:
    count = len(store["transfers"])
    return f"TXN-{count + 1:03d}"

# Account CRUD operations
def get_accounts(store: dict[str, Any], account_type: str = None, status: str = None, 
                page: int = 1, page_size: int = 10) -> dict:
    items = list(store["accounts"].values())
    
    if account_type:
        items = [i for i in items if i.get("account_type") == account_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "accounts": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_account(store: dict[str, Any], account_id: str) -> Optional[dict]:
    return store["accounts"].get(account_id)

def update_account(store: dict[str, Any], account_id: str, data: AccountUpdateRequest) -> Optional[dict]:
    record = store["accounts"].get(account_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Transaction CRUD operations
def get_transactions(store: dict[str, Any], account_id: str = None, transaction_type: str = None,
                    category: str = None, status: str = None, date_from: str = None, 
                    date_to: str = None, amount_min: float = None, amount_max: float = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["transactions"].values())
    
    if account_id:
        items = [i for i in items if i.get("account_id") == account_id]
    
    if transaction_type:
        items = [i for i in items if i.get("transaction_type") == transaction_type]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        from_date = datetime.fromisoformat(date_from.replace('Z', '+00:00'))
        items = [i for i in items if i.get("created_at") >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to.replace('Z', '+00:00'))
        items = [i for i in items if i.get("created_at") <= to_date]
    
    if amount_min is not None:
        items = [i for i in items if i.get("amount", 0) >= amount_min]
    
    if amount_max is not None:
        items = [i for i in items if i.get("amount", 0) <= amount_max]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "transactions": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_transaction(store: dict[str, Any], transaction_id: str) -> Optional[dict]:
    return store["transactions"].get(transaction_id)

# Transfer CRUD operations
def get_transfers(store: dict[str, Any], from_account_id: str = None, to_account_id: str = None,
                 status: str = None, page: int = 1, page_size: int = 10) -> dict:
    items = list(store["transfers"].values())
    
    if from_account_id:
        items = [i for i in items if i.get("from_account_id") == from_account_id]
    
    if to_account_id:
        items = [i for i in items if i.get("to_account_id") == to_account_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "transfers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_transfer(store: dict[str, Any], transfer_id: str) -> Optional[dict]:
    return store["transfers"].get(transfer_id)

def create_transfer(store: dict[str, Any], data: TransferCreateRequest) -> dict:
    transfer_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    transfer = {
        "id": transfer_id,
        "transfer_number": _next_transfer_number(store),
        "from_account_id": data.from_account_id,
        "to_account_id": data.to_account_id,
        "amount": data.amount,
        "currency": data.currency,
        "status": "PENDING",
        "description": data.description,
        "fee_amount": None,
        "processed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["transfers"][transfer_id] = transfer
    
    # Create corresponding transactions
    create_transaction(
        store, data.from_account_id, data.amount, "DEBIT", "TRANSFER",
        f"Transfer to account {data.to_account_id}", transfer["transfer_number"]
    )
    create_transaction(
        store, data.to_account_id, data.amount, "CREDIT", "TRANSFER", 
        f"Transfer from account {data.from_account_id}", transfer["transfer_number"]
    )
    
    # Mark transfer as completed
    transfer["status"] = "COMPLETED"
    transfer["processed_at"] = now
    transfer["updated_at"] = now
    
    return transfer

def update_transfer(store: dict[str, Any], transfer_id: str, data: TransferUpdateRequest) -> Optional[dict]:
    record = store["transfers"].get(transfer_id)
    if not record:
        return None
    
    # Only allow cancellation of pending transfers
    if data.status == "CANCELLED" and record["status"] != "PENDING":
        return record  # Cannot cancel non-pending transfers
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    if data.status == "CANCELLED":
        record["processed_at"] = datetime.utcnow()
    
    return record

# Notification CRUD operations
def get_notifications(store: dict[str, Any], is_read: bool = None, priority: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort by created_at desc with unread first
    items.sort(key=lambda i: (i.get("is_read", True), -(i.get("created_at") or datetime.min).timestamp()))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "notifications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    
    record["is_read"] = True
    record["read_at"] = datetime.utcnow()
    return record

def create_notification(store: dict[str, Any], title: str, message: str, priority: str = "MEDIUM") -> dict:
    notification_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    notification = {
        "id": notification_id,
        "title": title,
        "message": message,
        "priority": priority,
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }
    store["notifications"][notification_id] = notification
    return notification

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed accounts
    if not store["accounts"]:
        now = datetime.utcnow()
        
        accounts_data = [
            {
                "id": str(uuid.uuid4()),
                "account_number": "ACC-001-SAVINGS",
                "account_type": "SAVINGS",
                "balance": 15000.50,
                "currency": "USD",
                "status": "ACTIVE",
                "nickname": "Emergency Fund",
                "created_at": now - timedelta(days=365),
                "updated_at": now - timedelta(days=30),
            },
            {
                "id": str(uuid.uuid4()),
                "account_number": "ACC-002-CHECKING", 
                "account_type": "CHECKING",
                "balance": 3250.75,
                "currency": "USD",
                "status": "ACTIVE",
                "nickname": "Daily Expenses",
                "created_at": now - timedelta(days=300),
                "updated_at": now - timedelta(days=7),
            },
            {
                "id": str(uuid.uuid4()),
                "account_number": "ACC-003-CREDIT",
                "account_type": "CREDIT", 
                "balance": -850.25,
                "currency": "USD",
                "status": "ACTIVE",
                "nickname": "Travel Card",
                "created_at": now - timedelta(days=180),
                "updated_at": now - timedelta(days=2),
            },
            {
                "id": str(uuid.uuid4()),
                "account_number": "ACC-004-SAVINGS",
                "account_type": "SAVINGS",
                "balance": 8750.00,
                "currency": "USD", 
                "status": "INACTIVE",
                "nickname": "Investment Funds",
                "created_at": now - timedelta(days=90),
                "updated_at": now - timedelta(days=45),
            }
        ]
        
        for account in accounts_data:
            store["accounts"][account["id"]] = account
    
    # Seed transactions
    if not store["transactions"]:
        account_ids = list(store["accounts"].keys())
        now = datetime.utcnow()
        
        transactions_data = [
            {
                "id": str(uuid.uuid4()),
                "account_id": account_ids[0],
                "amount": 1200.00,
                "transaction_type": "CREDIT",
                "category": "DEPOSIT",
                "status": "COMPLETED",
                "description": "Monthly salary deposit",
                "reference_number": "SAL-2024-001",
                "balance_after": 15000.50,
                "created_at": now - timedelta(days=5),
            },
            {
                "id": str(uuid.uuid4()),
                "account_id": account_ids[1],
                "amount": 250.00,
                "transaction_type": "DEBIT", 
                "category": "WITHDRAWAL",
                "status": "COMPLETED",
                "description": "ATM withdrawal",
                "reference_number": "ATM-2024-089",
                "balance_after": 3250.75,
                "created_at": now - timedelta(days=3),
            },
            {
                "id": str(uuid.uuid4()),
                "account_id": account_ids[2],
                "amount": 85.50,
                "transaction_type": "DEBIT",
                "category": "PAYMENT", 
                "status": "COMPLETED",
                "description": "Restaurant payment",
                "reference_number": "PMT-2024-456",
                "balance_after": -850.25,
                "created_at": now - timedelta(days=1),
            }
        ]
        
        for transaction in transactions_data:
            store["transactions"][transaction["id"]] = transaction
    
    # Seed transfers
    if not store["transfers"]:
        account_ids = list(store["accounts"].keys())
        now = datetime.utcnow()
        
        transfers_data = [
            {
                "id": str(uuid.uuid4()),
                "transfer_number": "TXN-001",
                "from_account_id": account_ids[0],
                "to_account_id": account_ids[1],
                "amount": 500.00,
                "currency": "USD",
                "status": "COMPLETED",
                "description": "Monthly budget transfer",
                "fee_amount": 2.50,
                "processed_at": now - timedelta(days=4),
                "created_at": now - timedelta(days=4),
                "updated_at": now - timedelta(days=4),
            },
            {
                "id": str(uuid.uuid4()),
                "transfer_number": "TXN-002",
                "from_account_id": account_ids[1], 
                "to_account_id": account_ids[0],
                "amount": 100.00,
                "currency": "USD",
                "status": "PENDING",
                "description": "Savings transfer",
                "fee_amount": None,
                "processed_at": None,
                "created_at": now - timedelta(hours=2),
                "updated_at": now - timedelta(hours=2),
            }
        ]
        
        for transfer in transfers_data:
            store["transfers"][transfer["id"]] = transfer
    
    # Seed notifications
    if not store["notifications"]:
        now = datetime.utcnow()
        
        notifications_data = [
            {
                "id": str(uuid.uuid4()),
                "title": "Transfer Completed",
                "message": "Your transfer of $500.00 has been successfully completed",
                "priority": "MEDIUM",
                "is_read": False,
                "read_at": None,
                "created_at": now - timedelta(hours=6),
            },
            {
                "id": str(uuid.uuid4()),
                "title": "Low Balance Alert",
                "message": "Your checking account balance is below $500",
                "priority": "HIGH", 
                "is_read": True,
                "read_at": now - timedelta(hours=12),
                "created_at": now - timedelta(days=1),
            },
            {
                "id": str(uuid.uuid4()),
                "title": "Account Statement Ready",
                "message": "Your monthly account statement is now available",
                "priority": "LOW",
                "is_read": False,
                "read_at": None,
                "created_at": now - timedelta(days=2),
            },
            {
                "id": str(uuid.uuid4()),
                "title": "Security Update",
                "message": "We've updated our security protocols for enhanced protection",
                "priority": "MEDIUM",
                "is_read": True,
                "read_at": now - timedelta(days=1),
                "created_at": now - timedelta(days=3),
            }
        ]
        
        for notification in notifications_data:
            store["notifications"][notification["id"]] = notification