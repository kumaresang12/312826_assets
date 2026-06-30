import uuid
import random
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    AccountCreate, AccountUpdate,
    BeneficiaryCreate, BeneficiaryUpdate,
    TransferCreate
)
from src.database import get_store

_ACCOUNTS = "accounts"
_TRANSACTIONS = "transactions"
_BENEFICIARIES = "beneficiaries"
_TRANSFERS = "transfers"
_IDEMPOTENCY_KEYS = "idempotency_keys"


def _generate_account_number(store: dict[str, Any]) -> str:
    while True:
        number = f"ACC-{random.randint(100000, 999999)}"
        exists = any(a.get("account_number") == number for a in store[_ACCOUNTS].values())
        if not exists:
            return number


def _generate_transfer_number(store: dict[str, Any]) -> str:
    while True:
        number = f"TRF-{random.randint(100000, 999999)}"
        exists = any(t.get("transfer_number") == number for t in store[_TRANSFERS].values())
        if not exists:
            return number


def _generate_reference_number() -> str:
    timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    suffix = random.randint(1000, 9999)
    return f"TXN-{timestamp}-{suffix}"


def _validate_email(email: str) -> bool:
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def _validate_routing_number(routing: str) -> bool:
    return len(routing) == 9 and routing.isdigit()


# Account Functions
def create_account(store: dict[str, Any], data: AccountCreate) -> dict:
    if not _validate_email(data.owner_email):
        return {"error": "Invalid email format"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "account_number": _generate_account_number(store),
        "account_name": data.account_name,
        "account_type": data.account_type,
        "status": "pending",
        "balance": 0.00,
        "currency": data.currency,
        "owner_name": data.owner_name,
        "owner_email": data.owner_email,
        "created_at": now,
        "updated_at": now,
    }
    store[_ACCOUNTS][record_id] = record
    return record


def get_account(store: dict[str, Any], account_id: str) -> Optional[dict]:
    return store[_ACCOUNTS].get(account_id)


def list_accounts(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    account_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_ACCOUNTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("account_name", "")).lower() or
                 search_lower in str(i.get("account_number", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if account_type:
        items = [i for i in items if i.get("account_type") == account_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_account(store: dict[str, Any], account_id: str, data: AccountUpdate) -> Optional[dict]:
    record = store[_ACCOUNTS].get(account_id)
    if not record:
        return None
    
    if record.get("status") == "closed" and data.status and data.status != "closed":
        return {"error": "Closed accounts cannot be reactivated"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_account(store: dict[str, Any], account_id: str) -> Optional[Any]:
    record = store[_ACCOUNTS].get(account_id)
    if not record:
        return None
    
    if record.get("balance", 0) > 0:
        return {"error": "Cannot close account with positive balance"}
    
    record["status"] = "closed"
    record["updated_at"] = datetime.utcnow()
    return True


# Transaction Functions
def create_transaction(
    store: dict[str, Any],
    account_id: str,
    transaction_type: str,
    amount: float,
    description: str = None
) -> dict:
    account = store[_ACCOUNTS].get(account_id)
    if not account:
        return {"error": "Account not found"}
    
    if transaction_type == "credit":
        new_balance = account["balance"] + amount
    else:
        new_balance = account["balance"] - amount
    
    account["balance"] = new_balance
    account["updated_at"] = datetime.utcnow()
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "account_id": account_id,
        "transaction_type": transaction_type,
        "amount": amount,
        "currency": account["currency"],
        "description": description,
        "reference_number": _generate_reference_number(),
        "balance_after": new_balance,
        "created_at": now,
    }
    store[_TRANSACTIONS][record_id] = record
    return record


def list_account_transactions(
    store: dict[str, Any],
    account_id: str,
    start_date: date = None,
    end_date: date = None,
    page: int = 1,
    page_size: int = 20
) -> Optional[dict]:
    account = store[_ACCOUNTS].get(account_id)
    if not account:
        return None
    
    items = [t for t in store[_TRANSACTIONS].values() if t.get("account_id") == account_id]
    
    if start_date:
        items = [i for i in items if i.get("created_at").date() >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("created_at").date() <= end_date]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


# Beneficiary Functions
def create_beneficiary(store: dict[str, Any], data: BeneficiaryCreate) -> dict:
    if not _validate_routing_number(data.routing_number):
        return {"error": "Invalid routing number format (must be 9 digits)"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "beneficiary_name": data.beneficiary_name,
        "bank_name": data.bank_name,
        "account_number": data.account_number,
        "routing_number": data.routing_number,
        "status": "pending",
        "nickname": data.nickname,
        "created_at": now,
        "updated_at": now,
    }
    store[_BENEFICIARIES][record_id] = record
    return record


def get_beneficiary(store: dict[str, Any], beneficiary_id: str) -> Optional[dict]:
    return store[_BENEFICIARIES].get(beneficiary_id)


def list_beneficiaries(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_BENEFICIARIES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("beneficiary_name", "")).lower() or
                 search_lower in str(i.get("account_number", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def update_beneficiary(store: dict[str, Any], beneficiary_id: str, data: BeneficiaryUpdate) -> Optional[dict]:
    record = store[_BENEFICIARIES].get(beneficiary_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_beneficiary(store: dict[str, Any], beneficiary_id: str) -> Optional[Any]:
    record = store[_BENEFICIARIES].get(beneficiary_id)
    if not record:
        return None
    
    pending_transfers = [t for t in store[_TRANSFERS].values() 
                        if t.get("beneficiary_id") == beneficiary_id and t.get("status") == "pending"]
    if pending_transfers:
        return {"error": "Cannot delete beneficiary with pending transfers"}
    
    del store[_BENEFICIARIES][beneficiary_id]
    return True


# Transfer Functions
def create_transfer(store: dict[str, Any], data: TransferCreate) -> dict:
    existing_key = store[_IDEMPOTENCY_KEYS].get(data.idempotency_key)
    if existing_key:
        return store[_TRANSFERS].get(existing_key)
    
    source_account = store[_ACCOUNTS].get(data.source_account_id)
    if not source_account:
        return {"error": "Source account not found", "status_code": 404}
    
    beneficiary = store[_BENEFICIARIES].get(data.beneficiary_id)
    if not beneficiary:
        return {"error": "Beneficiary not found", "status_code": 404}
    
    if source_account.get("status") != "active":
        return {"error": "Source account must be active to initiate transfer", "status_code": 400}
    
    if source_account.get("balance", 0) < data.amount:
        return {"error": "Insufficient balance", "status_code": 400}
    
    if data.scheduled_date and data.scheduled_date < date.today():
        return {"error": "Scheduled date cannot be in the past", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "transfer_number": _generate_transfer_number(store),
        "source_account_id": data.source_account_id,
        "beneficiary_id": data.beneficiary_id,
        "amount": data.amount,
        "currency": data.currency,
        "status": "pending",
        "scheduled_date": data.scheduled_date,
        "memo": data.memo,
        "idempotency_key": data.idempotency_key,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TRANSFERS][record_id] = record
    store[_IDEMPOTENCY_KEYS][data.idempotency_key] = record_id
    
    return record


def get_transfer(store: dict[str, Any], transfer_id: str) -> Optional[dict]:
    return store[_TRANSFERS].get(transfer_id)


def list_transfers(
    store: dict[str, Any],
    source_account_id: str = None,
    status: str = None,
    start_date: date = None,
    end_date: date = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TRANSFERS].values())
    
    if source_account_id:
        items = [i for i in items if i.get("source_account_id") == source_account_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if start_date:
        items = [i for i in items if i.get("created_at").date() >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("created_at").date() <= end_date]
    
    reverse = (order == "desc")
    if sort_by == "scheduled_date":
        items.sort(key=lambda i: i.get(sort_by) or date.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def cancel_transfer(store: dict[str, Any], transfer_id: str) -> Optional[Any]:
    record = store[_TRANSFERS].get(transfer_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return {"error": "Only pending transfers can be cancelled"}
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return record


# Portfolio Functions
def get_portfolio_summary(store: dict[str, Any]) -> dict:
    active_accounts = [a for a in store[_ACCOUNTS].values() if a.get("status") == "active"]
    
    total_balance = sum(a.get("balance", 0) for a in active_accounts)
    total_accounts = len(active_accounts)
    
    accounts_by_type = {}
    for account in active_accounts:
        acc_type = account.get("account_type")
        if acc_type not in accounts_by_type:
            accounts_by_type[acc_type] = {"account_type": acc_type, "count": 0, "total_balance": 0}
        accounts_by_type[acc_type]["count"] += 1
        accounts_by_type[acc_type]["total_balance"] += account.get("balance", 0)
    
    all_transfers = list(store[_TRANSFERS].values())
    all_transfers.sort(key=lambda t: t.get("created_at") or datetime.min, reverse=True)
    recent_transfers = all_transfers[:5]
    
    pending_transfers = [t for t in all_transfers if t.get("status") == "pending"]
    pending_count = len(pending_transfers)
    pending_amount = sum(t.get("amount", 0) for t in pending_transfers)
    
    return {
        "total_balance": total_balance,
        "total_accounts": total_accounts,
        "accounts_by_type": list(accounts_by_type.values()),
        "recent_transfers": recent_transfers,
        "pending_transfers_count": pending_count,
        "pending_transfers_amount": pending_amount
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_ACCOUNTS]:
        return
    
    # Create sample accounts
    account1_id = str(uuid.uuid4())
    account2_id = str(uuid.uuid4())
    account3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[_ACCOUNTS][account1_id] = {
        "id": account1_id,
        "account_number": "ACC-100001",
        "account_name": "Primary Checking",
        "account_type": "checking",
        "status": "active",
        "balance": 5250.75,
        "currency": "USD",
        "owner_name": "John Smith",
        "owner_email": "john.smith@email.com",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_ACCOUNTS][account2_id] = {
        "id": account2_id,
        "account_number": "ACC-100002",
        "account_name": "Emergency Savings",
        "account_type": "savings",
        "status": "active",
        "balance": 15000.00,
        "currency": "USD",
        "owner_name": "John Smith",
        "owner_email": "john.smith@email.com",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    
    store[_ACCOUNTS][account3_id] = {
        "id": account3_id,
        "account_number": "ACC-100003",
        "account_name": "Investment Portfolio",
        "account_type": "investment",
        "status": "active",
        "balance": 45780.50,
        "currency": "USD",
        "owner_name": "Jane Doe",
        "owner_email": "jane.doe@email.com",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create sample beneficiaries
    ben1_id = str(uuid.uuid4())
    ben2_id = str(uuid.uuid4())
    ben3_id = str(uuid.uuid4())
    
    store[_BENEFICIARIES][ben1_id] = {
        "id": ben1_id,
        "beneficiary_name": "ABC Utilities Corp",
        "bank_name": "First National Bank",
        "account_number": "1234567890",
        "routing_number": "021000021",
        "status": "active",
        "nickname": "Electric Bill",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=45),
    }
    
    store[_BENEFICIARIES][ben2_id] = {
        "id": ben2_id,
        "beneficiary_name": "Sarah Johnson",
        "bank_name": "Community Credit Union",
        "account_number": "9876543210",
        "routing_number": "322271627",
        "status": "active",
        "nickname": "Sister",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    store[_BENEFICIARIES][ben3_id] = {
        "id": ben3_id,
        "beneficiary_name": "XYZ Insurance LLC",
        "bank_name": "Capital Bank",
        "account_number": "5555666677",
        "routing_number": "121000358",
        "status": "pending",
        "nickname": "Car Insurance",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create sample transfers
    transfer1_id = str(uuid.uuid4())
    transfer2_id = str(uuid.uuid4())
    
    store[_TRANSFERS][transfer1_id] = {
        "id": transfer1_id,
        "transfer_number": "TRF-200001",
        "source_account_id": account1_id,
        "beneficiary_id": ben1_id,
        "amount": 150.00,
        "currency": "USD",
        "status": "completed",
        "scheduled_date": None,
        "memo": "Monthly electric bill",
        "idempotency_key": "key-001",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    store[_IDEMPOTENCY_KEYS]["key-001"] = transfer1_id
    
    store[_TRANSFERS][transfer2_id] = {
        "id": transfer2_id,
        "transfer_number": "TRF-200002",
        "source_account_id": account1_id,
        "beneficiary_id": ben2_id,
        "amount": 500.00,
        "currency": "USD",
        "status": "pending",
        "scheduled_date": date.today() + timedelta(days=3),
        "memo": "Birthday gift",
        "idempotency_key": "key-002",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store[_IDEMPOTENCY_KEYS]["key-002"] = transfer2_id
    
    # Create sample transactions
    txn1_id = str(uuid.uuid4())
    txn2_id = str(uuid.uuid4())
    txn3_id = str(uuid.uuid4())
    
    store[_TRANSACTIONS][txn1_id] = {
        "id": txn1_id,
        "account_id": account1_id,
        "transaction_type": "credit",
        "amount": 3500.00,
        "currency": "USD",
        "description": "Direct deposit - Salary",
        "reference_number": "TXN-20240101120000-1001",
        "balance_after": 5250.75,
        "created_at": now - timedelta(days=7),
    }
    
    store[_TRANSACTIONS][txn2_id] = {
        "id": txn2_id,
        "account_id": account1_id,
        "transaction_type": "debit",
        "amount": 150.00,
        "currency": "USD",
        "description": "Transfer to ABC Utilities",
        "reference_number": "TXN-20240101130000-1002",
        "balance_after": 5100.75,
        "created_at": now - timedelta(days=6),
    }
    
    store[_TRANSACTIONS][txn3_id] = {
        "id": txn3_id,
        "account_id": account2_id,
        "transaction_type": "credit",
        "amount": 1000.00,
        "currency": "USD",
        "description": "Monthly savings transfer",
        "reference_number": "TXN-20240101140000-1003",
        "balance_after": 15000.00,
        "created_at": now - timedelta(days=5),
    }