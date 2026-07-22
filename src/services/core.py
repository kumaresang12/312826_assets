import uuid
import hashlib
import secrets
import base64
from datetime import datetime, timedelta, date
from typing import Any, Optional, Dict, List
from fastapi import UploadFile, HTTPException
from src.schemas import (
    UserRegisterRequest, LoginRequest, TwoFactorVerifyRequest,
    ExpenseCreateRequest, ExpenseUpdateRequest,
    CategoryCreateRequest, CategoryUpdateRequest,
    WorkspaceCreateRequest, WorkspaceMemberCreateRequest
)

# Collection constants
USERS_COLLECTION = "users"
WORKSPACES_COLLECTION = "workspaces"
WORKSPACE_MEMBERS_COLLECTION = "workspace_members"
CATEGORIES_COLLECTION = "categories"
EXPENSES_COLLECTION = "expenses"
RECEIPTS_COLLECTION = "receipts"
SESSIONS_COLLECTION = "sessions"

# User management
def register_user(store: dict[str, Any], data: UserRegisterRequest) -> dict:
    # Check if email already exists
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": password_hash,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": "user",
        "two_factor_secret": None,
        "two_factor_enabled": False,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    
    # Create default workspace for user
    workspace_id = str(uuid.uuid4())
    workspace = {
        "id": workspace_id,
        "name": f"{data.first_name}'s Workspace",
        "description": "Personal workspace",
        "owner_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store[WORKSPACES_COLLECTION][workspace_id] = workspace
    
    # Add user as admin of their workspace
    member_id = str(uuid.uuid4())
    member = {
        "id": member_id,
        "user_id": user_id,
        "workspace_id": workspace_id,
        "role": "admin",
        "created_at": now,
        "updated_at": now
    }
    store[WORKSPACE_MEMBERS_COLLECTION][member_id] = member
    
    return {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "role": user["role"],
        "two_factor_enabled": user["two_factor_enabled"],
        "created_at": user["created_at"],
        "updated_at": user["updated_at"]
    }

def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    if user["password_hash"] != password_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check 2FA if enabled
    if user["two_factor_enabled"] and not data.totp_code:
        raise HTTPException(status_code=401, detail="2FA code required")
    
    if user["two_factor_enabled"] and data.totp_code:
        # For demo purposes, accept any 6-digit code
        if len(data.totp_code) != 6 or not data.totp_code.isdigit():
            raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    # Create session
    session_id = str(uuid.uuid4())
    access_token = secrets.token_urlsafe(32)
    refresh_token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=1)
    
    session = {
        "id": session_id,
        "user_id": user["id"],
        "access_token": access_token,
        "refresh_token": refresh_token,
        "expires_at": expires_at,
        "created_at": datetime.utcnow()
    }
    store[SESSIONS_COLLECTION][session_id] = session
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "first_name": user["first_name"],
            "last_name": user["last_name"],
            "role": user["role"],
            "two_factor_enabled": user["two_factor_enabled"],
            "created_at": user["created_at"],
            "updated_at": user["updated_at"]
        },
        "expires_in": 3600
    }

def setup_2fa(store: dict[str, Any], user_id: str) -> dict:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        raise HTTPException(status_code=400, detail="User not found")
    
    secret = base64.b32encode(secrets.token_bytes(16)).decode()
    qr_code_url = f"otpauth://totp/ExpenseTracker:{user['email']}?secret={secret}&issuer=ExpenseTracker"
    
    backup_codes = [secrets.token_hex(4).upper() for _ in range(8)]
    
    user["two_factor_secret"] = secret
    user["updated_at"] = datetime.utcnow()
    
    return {
        "secret": secret,
        "qr_code_url": qr_code_url,
        "backup_codes": backup_codes
    }

def verify_2fa(store: dict[str, Any], user_id: str, data: TwoFactorVerifyRequest) -> dict:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        raise HTTPException(status_code=400, detail="User not found")
    
    # For demo purposes, accept any 6-digit code
    if len(data.totp_code) == 6 and data.totp_code.isdigit():
        user["two_factor_enabled"] = True
        user["updated_at"] = datetime.utcnow()
        return {"verified": True}
    else:
        raise HTTPException(status_code=400, detail="Invalid TOTP code")

# Expense management
def create_expense(store: dict[str, Any], data: ExpenseCreateRequest) -> dict:
    expense_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get first user for demo
    users = list(store[USERS_COLLECTION].values())
    if not users:
        raise HTTPException(status_code=422, detail="No users available")
    user_id = users[0]["id"]
    
    # Get workspace - use provided or first available
    workspace_id = data.workspace_id
    if not workspace_id:
        workspaces = list(store[WORKSPACES_COLLECTION].values())
        if not workspaces:
            raise HTTPException(status_code=422, detail="No workspaces available")
        workspace_id = workspaces[0]["id"]
    
    # Verify workspace exists
    if workspace_id not in store[WORKSPACES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Workspace not found")
    
    expense = {
        "id": expense_id,
        "amount": data.amount,
        "category": data.category,
        "description": data.description,
        "date": data.date,
        "merchant": data.merchant,
        "user_id": user_id,
        "workspace_id": workspace_id,
        "receipt_id": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[EXPENSES_COLLECTION][expense_id] = expense
    return expense

def get_expenses(store: dict[str, Any], category: Optional[str] = None,
                 date_from: Optional[date] = None, date_to: Optional[date] = None,
                 min_amount: Optional[float] = None, max_amount: Optional[float] = None,
                 sort_by: str = "date", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EXPENSES_COLLECTION].values())
    
    # Apply filters
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    if min_amount is not None:
        items = [i for i in items if i.get("amount", 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if i.get("amount", 0) <= max_amount]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "date":
        items.sort(key=lambda i: i.get("date") or date.min, reverse=reverse)
    elif sort_by == "amount":
        items.sort(key=lambda i: i.get("amount", 0), reverse=reverse)
    elif sort_by == "category":
        items.sort(key=lambda i: i.get("category", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    return store[EXPENSES_COLLECTION].get(expense_id)

def update_expense(store: dict[str, Any], expense_id: str, data: ExpenseUpdateRequest) -> Optional[dict]:
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    # Update only provided fields
    for field, value in data.model_dump(exclude_unset=True).items():
        expense[field] = value
    
    expense["updated_at"] = datetime.utcnow()
    return expense

def delete_expense(store: dict[str, Any], expense_id: str) -> bool:
    if expense_id not in store[EXPENSES_COLLECTION]:
        return False
    del store[EXPENSES_COLLECTION][expense_id]
    return True

# Receipt management
async def upload_receipt(store: dict[str, Any], file: UploadFile, expense_id: Optional[str] = None) -> dict:
    # Validate file
    if file.size and file.size > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=422, detail="File too large")
    
    allowed_types = ["image/jpeg", "image/png", "application/pdf"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=422, detail="Invalid file type")
    
    receipt_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get first user for demo
    users = list(store[USERS_COLLECTION].values())
    if not users:
        raise HTTPException(status_code=422, detail="No users available")
    user_id = users[0]["id"]
    
    # For demo purposes, simulate S3 storage
    s3_key = f"receipts/{user_id}/{receipt_id}_{file.filename}"
    s3_url = f"https://example-bucket.s3.amazonaws.com/{s3_key}"
    
    receipt = {
        "id": receipt_id,
        "filename": file.filename,
        "file_size": file.size or 0,
        "content_type": file.content_type,
        "s3_key": s3_key,
        "s3_url": s3_url,
        "ocr_status": "pending",
        "ocr_data": None,
        "expense_id": expense_id,
        "user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    
    store[RECEIPTS_COLLECTION][receipt_id] = receipt
    
    # Link to expense if provided
    if expense_id and expense_id in store[EXPENSES_COLLECTION]:
        store[EXPENSES_COLLECTION][expense_id]["receipt_id"] = receipt_id
        store[EXPENSES_COLLECTION][expense_id]["updated_at"] = now
    
    return receipt

def get_receipt(store: dict[str, Any], receipt_id: str) -> Optional[dict]:
    return store[RECEIPTS_COLLECTION].get(receipt_id)

def delete_receipt(store: dict[str, Any], receipt_id: str) -> bool:
    if receipt_id not in store[RECEIPTS_COLLECTION]:
        return False
    
    # Unlink from expense if linked
    receipt = store[RECEIPTS_COLLECTION][receipt_id]
    if receipt.get("expense_id"):
        expense = store[EXPENSES_COLLECTION].get(receipt["expense_id"])
        if expense:
            expense["receipt_id"] = None
            expense["updated_at"] = datetime.utcnow()
    
    del store[RECEIPTS_COLLECTION][receipt_id]
    return True

def process_receipt_ocr(store: dict[str, Any], receipt_id: str) -> Optional[dict]:
    receipt = store[RECEIPTS_COLLECTION].get(receipt_id)
    if not receipt:
        return None
    
    # Simulate OCR processing
    receipt["ocr_status"] = "processing"
    receipt["updated_at"] = datetime.utcnow()
    
    # For demo, immediately complete with mock data
    receipt["ocr_status"] = "completed"
    receipt["ocr_data"] = {
        "merchant": "Demo Store",
        "amount": 45.67,
        "date": "2024-01-15",
        "items": [
            {"name": "Coffee", "price": 5.99},
            {"name": "Sandwich", "price": 12.99},
            {"name": "Tax", "price": 1.89}
        ]
    }
    
    return {
        "status": receipt["ocr_status"],
        "extracted_data": receipt["ocr_data"]
    }

# Category management
def get_categories(store: dict[str, Any]) -> dict:
    items = list(store[CATEGORIES_COLLECTION].values())
    return {"items": items}

def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    # Check for duplicate name
    for category in store[CATEGORIES_COLLECTION].values():
        if category["name"].lower() == data.name.lower():
            raise HTTPException(status_code=422, detail="Category name already exists")
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    category = {
        "id": category_id,
        "name": data.name,
        "description": data.description,
        "color": data.color,
        "icon": data.icon,
        "created_at": now,
        "updated_at": now
    }
    
    store[CATEGORIES_COLLECTION][category_id] = category
    return category

def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    # Check for duplicate name if updating name
    if data.name and data.name != category["name"]:
        for other_category in store[CATEGORIES_COLLECTION].values():
            if other_category["id"] != category_id and other_category["name"].lower() == data.name.lower():
                raise HTTPException(status_code=422, detail="Category name already exists")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        category[field] = value
    
    category["updated_at"] = datetime.utcnow()
    return category

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[CATEGORIES_COLLECTION]:
        return False
    
    category = store[CATEGORIES_COLLECTION][category_id]
    
    # Check if category is used by any expenses
    for expense in store[EXPENSES_COLLECTION].values():
        if expense.get("category") == category["name"]:
            raise HTTPException(status_code=422, detail="Cannot delete category that is in use")
    
    del store[CATEGORIES_COLLECTION][category_id]
    return True

# Workspace management
def get_workspaces(store: dict[str, Any]) -> dict:
    items = list(store[WORKSPACES_COLLECTION].values())
    return {"items": items}

def create_workspace(store: dict[str, Any], data: WorkspaceCreateRequest) -> dict:
    workspace_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get first user as owner for demo
    users = list(store[USERS_COLLECTION].values())
    if not users:
        raise HTTPException(status_code=422, detail="No users available")
    owner_id = users[0]["id"]
    
    workspace = {
        "id": workspace_id,
        "name": data.name,
        "description": data.description,
        "owner_id": owner_id,
        "created_at": now,
        "updated_at": now
    }
    
    store[WORKSPACES_COLLECTION][workspace_id] = workspace
    
    # Add owner as admin member
    member_id = str(uuid.uuid4())
    member = {
        "id": member_id,
        "user_id": owner_id,
        "workspace_id": workspace_id,
        "role": "admin",
        "created_at": now,
        "updated_at": now
    }
    store[WORKSPACE_MEMBERS_COLLECTION][member_id] = member
    
    return workspace

def get_workspace_members(store: dict[str, Any], workspace_id: str) -> Optional[dict]:
    if workspace_id not in store[WORKSPACES_COLLECTION]:
        return None
    
    # Get all members for this workspace
    members = []
    for member in store[WORKSPACE_MEMBERS_COLLECTION].values():
        if member["workspace_id"] == workspace_id:
            # Include user data
            user = store[USERS_COLLECTION].get(member["user_id"])
            if user:
                member_with_user = member.copy()
                member_with_user["user"] = {
                    "id": user["id"],
                    "email": user["email"],
                    "first_name": user["first_name"],
                    "last_name": user["last_name"],
                    "role": user["role"],
                    "two_factor_enabled": user["two_factor_enabled"],
                    "created_at": user["created_at"],
                    "updated_at": user["updated_at"]
                }
                members.append(member_with_user)
    
    return {"items": members}

def add_workspace_member(store: dict[str, Any], workspace_id: str, data: WorkspaceMemberCreateRequest) -> Optional[dict]:
    if workspace_id not in store[WORKSPACES_COLLECTION]:
        return None
    
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=422, detail="User not found")
    
    # Check if already a member
    for member in store[WORKSPACE_MEMBERS_COLLECTION].values():
        if member["workspace_id"] == workspace_id and member["user_id"] == user["id"]:
            raise HTTPException(status_code=422, detail="User is already a member")
    
    member_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    member = {
        "id": member_id,
        "user_id": user["id"],
        "workspace_id": workspace_id,
        "role": data.role,
        "created_at": now,
        "updated_at": now
    }
    
    store[WORKSPACE_MEMBERS_COLLECTION][member_id] = member
    
    # Include user data in response
    member["user"] = {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "role": user["role"],
        "two_factor_enabled": user["two_factor_enabled"],
        "created_at": user["created_at"],
        "updated_at": user["updated_at"]
    }
    
    return member

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed categories first
    if not store[CATEGORIES_COLLECTION]:
        categories_data = [
            {"name": "Food & Dining", "description": "Restaurants, groceries, takeout", "color": "#FF6B6B", "icon": "utensils"},
            {"name": "Transportation", "description": "Gas, public transit, ride sharing", "color": "#4ECDC4", "icon": "car"},
            {"name": "Shopping", "description": "Clothing, electronics, household items", "color": "#45B7D1", "icon": "shopping-bag"},
            {"name": "Entertainment", "description": "Movies, games, subscriptions", "color": "#96CEB4", "icon": "play"},
            {"name": "Business", "description": "Office supplies, meetings, travel", "color": "#FFEAA7", "icon": "briefcase"}
        ]
        
        for cat_data in categories_data:
            category_id = str(uuid.uuid4())
            now = datetime.utcnow()
            category = {
                "id": category_id,
                "created_at": now,
                "updated_at": now,
                **cat_data
            }
            store[CATEGORIES_COLLECTION][category_id] = category
    
    # Seed users
    if not store[USERS_COLLECTION]:
        users_data = [
            {"email": "john.doe@example.com", "password": "password123", "first_name": "John", "last_name": "Doe", "role": "admin"},
            {"email": "jane.smith@example.com", "password": "password123", "first_name": "Jane", "last_name": "Smith", "role": "user"},
            {"email": "mike.wilson@example.com", "password": "password123", "first_name": "Mike", "last_name": "Wilson", "role": "manager"}
        ]
        
        for user_data in users_data:
            user_id = str(uuid.uuid4())
            now = datetime.utcnow()
            password_hash = hashlib.sha256(user_data["password"].encode()).hexdigest()
            
            user = {
                "id": user_id,
                "email": user_data["email"],
                "password_hash": password_hash,
                "first_name": user_data["first_name"],
                "last_name": user_data["last_name"],
                "role": user_data["role"],
                "two_factor_secret": None,
                "two_factor_enabled": False,
                "created_at": now,
                "updated_at": now
            }
            store[USERS_COLLECTION][user_id] = user
    
    # Seed workspaces
    if not store[WORKSPACES_COLLECTION]:
        users = list(store[USERS_COLLECTION].values())
        workspaces_data = [
            {"name": "Personal Expenses", "description": "Personal spending tracking"},
            {"name": "Business Travel", "description": "Company business expenses"},
            {"name": "Family Budget", "description": "Shared family expenses"}
        ]
        
        for i, ws_data in enumerate(workspaces_data):
            workspace_id = str(uuid.uuid4())
            now = datetime.utcnow()
            owner_id = users[i % len(users)]["id"]
            
            workspace = {
                "id": workspace_id,
                "owner_id": owner_id,
                "created_at": now,
                "updated_at": now,
                **ws_data
            }
            store[WORKSPACES_COLLECTION][workspace_id] = workspace
            
            # Add owner as admin member
            member_id = str(uuid.uuid4())
            member = {
                "id": member_id,
                "user_id": owner_id,
                "workspace_id": workspace_id,
                "role": "admin",
                "created_at": now,
                "updated_at": now
            }
            store[WORKSPACE_MEMBERS_COLLECTION][member_id] = member
    
    # Seed expenses
    if not store[EXPENSES_COLLECTION]:
        users = list(store[USERS_COLLECTION].values())
        workspaces = list(store[WORKSPACES_COLLECTION].values())
        today = date.today()
        
        expenses_data = [
            {"amount": 45.67, "category": "Food & Dining", "description": "Lunch at downtown cafe", "merchant": "Cafe Central", "date": today - timedelta(days=1)},
            {"amount": 89.99, "category": "Transportation", "description": "Monthly transit pass", "merchant": "Metro Transit", "date": today - timedelta(days=3)},
            {"amount": 156.78, "category": "Shopping", "description": "Office supplies and equipment", "merchant": "Office Depot", "date": today - timedelta(days=5)},
            {"amount": 29.99, "category": "Entertainment", "description": "Movie tickets", "merchant": "Cinema Plus", "date": today - timedelta(days=7)},
            {"amount": 234.50, "category": "Business", "description": "Client meeting dinner", "merchant": "The Steakhouse", "date": today - timedelta(days=10)}
        ]
        
        for i, exp_data in enumerate(expenses_data):
            expense_id = str(uuid.uuid4())
            now = datetime.utcnow()
            user_id = users[i % len(users)]["id"]
            workspace_id = workspaces[i % len(workspaces)]["id"]
            
            expense = {
                "id": expense_id,
                "user_id": user_id,
                "workspace_id": workspace_id,
                "receipt_id": None,
                "created_at": now,
                "updated_at": now,
                **exp_data
            }
            store[EXPENSES_COLLECTION][expense_id] = expense