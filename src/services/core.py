import uuid
import random
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional

from src.schemas import (
    CreateAccountRequest, UpdateAccountRequest,
    CreatePaymentRequest, UpdateProfileRequest, UpdateAdminUserRequest
)

# Collection names
ACCOUNTS_COLLECTION = "accounts"
TRANSACTIONS_COLLECTION = "transactions"
PAYMENTS_COLLECTION = "payments"
USERS_COLLECTION = "users"

def _next_account_number(store: dict[str, Any]) -> str:
    """Generate next account number in format ACC-XXXXXXXX"""
    count = len(store[ACCOUNTS_COLLECTION])
    return f"ACC-{count + 1:08d}"

def _next_transaction_reference(store: dict[str, Any]) -> str:
    """Generate next transaction reference in format TXN-XXXXXXXX"""
    count = len(store[TRANSACTIONS_COLLECTION])
    return f"TXN-{count + 1:08d}"

def _next_payment_reference(store: dict[str, Any]) -> str:
    """Generate next payment reference in format PAY-XXXXXXXX"""
    count = len(store[PAYMENTS_COLLECTION])
    return f"PAY-{count + 1:08d}"

# Account functions
def create_account(store: dict[str, Any], user_id: str, data: CreateAccountRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    account_number = _next_account_number(store)
    
    # Set initial balance based on account type
    initial_balance = Decimal("0.00")
    if data.account_type == "savings":
        initial_balance = Decimal("100.00")
    elif data.account_type == "checking":
        initial_balance = Decimal("50.00")
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "account_number": account_number,
        "account_type": data.account_type,
        "balance": float(initial_balance),
        "available_balance": float(initial_balance),
        "currency": "USD",
        "status": "active",
        "nickname": data.nickname,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    store[ACCOUNTS_COLLECTION][record_id] = record
    
    # Create initial credit transaction for opening balance
    if initial_balance > 0:
        create_transaction_internal(store, record_id, {
            "transaction_type": "credit",
            "amount": float(initial_balance),
            "description": "Account opening balance",
            "status": "completed"
        })
    
    return record

def get_accounts(store: dict[str, Any], user_id: str, account_type: Optional[str], 
                status: Optional[str], page: int, page_size: int) -> dict:
    items = [acc for acc in store[ACCOUNTS_COLLECTION].values() if acc.get("user_id") == user_id]
    
    # Filter by account_type
    if account_type:
        items = [item for item in items if item.get("account_type") == account_type]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "accounts": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_account(store: dict[str, Any], account_id: str, user_id: str) -> Optional[dict]:
    account = store[ACCOUNTS_COLLECTION].get(account_id)
    if account and account.get("user_id") == user_id:
        return account
    return None

def update_account(store: dict[str, Any], account_id: str, user_id: str, 
                  data: UpdateAccountRequest) -> Optional[dict]:
    account = store[ACCOUNTS_COLLECTION].get(account_id)
    if not account or account.get("user_id") != user_id:
        return None
    
    # Update allowed fields only
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            account[field] = value
    
    account["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return account

# Transaction functions
def create_transaction_internal(store: dict[str, Any], account_id: str, data: dict) -> dict:
    """Internal function to create transactions"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "account_id": account_id,
        "transaction_type": data["transaction_type"],
        "amount": data["amount"],
        "status": data["status"],
        "description": data["description"],
        "reference_number": _next_transaction_reference(store),
        "created_at": now.isoformat() + "Z",
    }
    store[TRANSACTIONS_COLLECTION][record_id] = record
    
    # Update account balance if transaction is completed
    if data["status"] == "completed":
        account = store[ACCOUNTS_COLLECTION].get(account_id)
        if account:
            current_balance = Decimal(str(account["balance"]))
            amount = Decimal(str(data["amount"]))
            
            if data["transaction_type"] == "credit":
                new_balance = current_balance + amount
            else:  # debit or transfer
                new_balance = current_balance - amount
            
            account["balance"] = float(new_balance)
            account["available_balance"] = float(new_balance)
            account["updated_at"] = now.isoformat() + "Z"
    
    return record

def get_transactions(store: dict[str, Any], user_id: str, account_id: Optional[str],
                    transaction_type: Optional[str], status: Optional[str],
                    start_date: Optional[date], end_date: Optional[date],
                    page: int, page_size: int) -> dict:
    # Get user's account IDs
    user_account_ids = {
        acc_id for acc_id, acc in store[ACCOUNTS_COLLECTION].items()
        if acc.get("user_id") == user_id
    }
    
    # Filter transactions by user's accounts
    items = [
        txn for txn in store[TRANSACTIONS_COLLECTION].values()
        if txn.get("account_id") in user_account_ids
    ]
    
    # Filter by account_id
    if account_id:
        items = [item for item in items if item.get("account_id") == account_id]
    
    # Filter by transaction_type
    if transaction_type:
        items = [item for item in items if item.get("transaction_type") == transaction_type]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Filter by date range
    if start_date:
        items = [
            item for item in items 
            if datetime.fromisoformat(item.get("created_at", "").replace("Z", "")).date() >= start_date
        ]
    
    if end_date:
        items = [
            item for item in items
            if datetime.fromisoformat(item.get("created_at", "").replace("Z", "")).date() <= end_date
        ]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "transactions": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_transaction(store: dict[str, Any], transaction_id: str, user_id: str) -> Optional[dict]:
    transaction = store[TRANSACTIONS_COLLECTION].get(transaction_id)
    if not transaction:
        return None
    
    # Check if transaction belongs to user's account
    account_id = transaction.get("account_id")
    account = store[ACCOUNTS_COLLECTION].get(account_id)
    if account and account.get("user_id") == user_id:
        return transaction
    return None

# Payment functions
def create_payment(store: dict[str, Any], user_id: str, data: CreatePaymentRequest) -> dict:
    # Verify from_account belongs to user
    from_account = store[ACCOUNTS_COLLECTION].get(data.from_account_id)
    if not from_account or from_account.get("user_id") != user_id:
        raise ValueError("Account not found")
    
    # Check sufficient balance
    if Decimal(str(from_account["balance"])) < data.amount:
        raise ValueError("Insufficient balance")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "from_account_id": data.from_account_id,
        "to_account": data.to_account,
        "amount": float(data.amount),
        "currency": "USD",
        "status": "pending",
        "description": data.description,
        "reference_number": _next_payment_reference(store),
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    store[PAYMENTS_COLLECTION][record_id] = record
    return record

def get_payment(store: dict[str, Any], payment_id: str, user_id: str) -> Optional[dict]:
    payment = store[PAYMENTS_COLLECTION].get(payment_id)
    if not payment:
        return None
    
    # Check if payment's from_account belongs to user
    from_account_id = payment.get("from_account_id")
    from_account = store[ACCOUNTS_COLLECTION].get(from_account_id)
    if from_account and from_account.get("user_id") == user_id:
        return payment
    return None

def confirm_payment(store: dict[str, Any], payment_id: str, user_id: str, otp: str) -> Optional[dict]:
    payment = get_payment(store, payment_id, user_id)
    if not payment or payment.get("status") != "pending":
        return None
    
    # Validate OTP (simple validation - in real app would check against sent OTP)
    if len(otp) != 6 or not otp.isdigit():
        raise ValueError("Invalid OTP")
    
    # Update payment status
    payment["status"] = "confirmed"
    payment["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    # Create debit transaction
    create_transaction_internal(store, payment["from_account_id"], {
        "transaction_type": "debit",
        "amount": payment["amount"],
        "description": f"Payment to {payment['to_account']}",
        "status": "completed"
    })
    
    return payment

# User profile functions
def get_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def update_profile(store: dict[str, Any], user_id: str, data: UpdateProfileRequest) -> Optional[dict]:
    profile = store[USERS_COLLECTION].get(user_id)
    if not profile:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            if field == "date_of_birth" and isinstance(value, date):
                profile[field] = value.isoformat()
            else:
                profile[field] = value
    
    profile["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return profile

def change_password(store: dict[str, Any], user_id: str, current_password: str, new_password: str) -> bool:
    profile = store[USERS_COLLECTION].get(user_id)
    if not profile:
        return False
    
    # Simple password validation (in real app would hash and verify)
    stored_password = profile.get("password", "password123")  # Mock current password
    if current_password != stored_password:
        return False
    
    # Update password (in real app would hash)
    profile["password"] = new_password
    profile["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return True

# Admin functions
def get_admin_users(store: dict[str, Any], status: Optional[str], role: Optional[str],
                   search: Optional[str], page: int, page_size: int) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Filter by role
    if role:
        items = [item for item in items if item.get("role") == role]
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            item for item in items
            if search_lower in item.get("first_name", "").lower() or
               search_lower in item.get("last_name", "").lower() or
               search_lower in item.get("email", "").lower()
        ]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "users": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_admin_user(store: dict[str, Any], user_id: str, data: UpdateAdminUserRequest) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            user[field] = value
    
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return user

# Dashboard functions
def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    # Get user's accounts
    user_accounts = [
        acc for acc in store[ACCOUNTS_COLLECTION].values()
        if acc.get("user_id") == user_id
    ]
    
    # Calculate total balance
    total_balance = sum(Decimal(str(acc.get("balance", 0))) for acc in user_accounts)
    
    # Get user's account IDs
    user_account_ids = {acc["id"] for acc in user_accounts}
    
    # Get recent transactions (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_transactions = [
        txn for txn in store[TRANSACTIONS_COLLECTION].values()
        if txn.get("account_id") in user_account_ids and
           datetime.fromisoformat(txn.get("created_at", "").replace("Z", "")) >= thirty_days_ago
    ]
    
    # Get pending payments
    pending_payments = [
        pay for pay in store[PAYMENTS_COLLECTION].values()
        if pay.get("from_account_id") in user_account_ids and pay.get("status") == "pending"
    ]
    
    # Get top 5 recent transactions
    recent_transactions.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    top_recent = recent_transactions[:5]
    
    return {
        "total_accounts": len(user_accounts),
        "total_balance": float(total_balance),
        "recent_transactions_count": len(recent_transactions),
        "pending_payments_count": len(pending_payments),
        "recent_transactions": top_recent
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create default user
    default_user_id = "default-user"
    now = datetime.utcnow()
    
    user_profile = {
        "id": default_user_id,
        "email": "john.doe@hdfc.com",
        "first_name": "John",
        "last_name": "Doe",
        "phone": "+91-9876543210",
        "address": "123 Marine Drive, Mumbai, Maharashtra 400001",
        "date_of_birth": "1985-06-15",
        "role": "customer",
        "status": "active",
        "password": "password123",  # Mock password
        "last_login": (now - timedelta(days=1)).isoformat() + "Z",
        "created_at": (now - timedelta(days=365)).isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    store[USERS_COLLECTION][default_user_id] = user_profile
    
    # Create admin user
    admin_user_id = str(uuid.uuid4())
    admin_profile = {
        "id": admin_user_id,
        "email": "admin@hdfc.com",
        "first_name": "Admin",
        "last_name": "User",
        "phone": "+91-9876543211",
        "role": "admin",
        "status": "active",
        "password": "admin123",
        "last_login": now.isoformat() + "Z",
        "created_at": (now - timedelta(days=100)).isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    store[USERS_COLLECTION][admin_user_id] = admin_profile
    
    # Create sample accounts for default user
    from src.schemas import CreateAccountRequest
    
    # Savings account
    savings_req = CreateAccountRequest(account_type="savings", nickname="My Savings")
    savings_account = create_account(store, default_user_id, savings_req)
    
    # Checking account  
    checking_req = CreateAccountRequest(account_type="checking", nickname="Primary Checking")
    checking_account = create_account(store, default_user_id, checking_req)
    
    # Credit account
    credit_req = CreateAccountRequest(account_type="credit", nickname="HDFC Credit Card")
    credit_account = create_account(store, default_user_id, credit_req)
    
    # Add some additional transactions
    transactions_data = [
        {
            "account_id": savings_account["id"],
            "transaction_type": "credit", 
            "amount": 5000.0,
            "description": "Salary deposit",
            "status": "completed"
        },
        {
            "account_id": checking_account["id"],
            "transaction_type": "debit",
            "amount": 150.0,
            "description": "ATM withdrawal", 
            "status": "completed"
        },
        {
            "account_id": savings_account["id"],
            "transaction_type": "debit",
            "amount": 200.0,
            "description": "Online shopping",
            "status": "completed"
        }
    ]
    
    for txn_data in transactions_data:
        create_transaction_internal(store, txn_data["account_id"], txn_data)
    
    # Create a sample pending payment
    from src.schemas import CreatePaymentRequest
    payment_req = CreatePaymentRequest(
        from_account_id=savings_account["id"],
        to_account="ACC-12345678",
        amount=Decimal("500.0"),
        description="Utility bill payment"
    )
    create_payment(store, default_user_id, payment_req)