import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional
import io
import csv

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    CategoryCreateRequest, CategoryUpdateRequest,
    ExpenseCreateRequest, ExpenseUpdateRequest
)

_USERS = "users"
_CATEGORIES = "categories"
_EXPENSES = "expenses"
_SESSIONS = "sessions"


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def _next_expense_number(store: dict[str, Any]) -> str:
    count = len(store[_EXPENSES])
    return f"EXP-{count + 1:06d}"


def login(store: dict[str, Any], email: str, password: str) -> dict:
    user = None
    for u in store[_USERS].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    
    if not user:
        return {"error": "invalid"}
    
    now = datetime.utcnow()
    if user.get("locked_until") and user["locked_until"] > now:
        return {"error": "locked"}
    
    if user["password_hash"] != _hash_password(password):
        user["failed_login_attempts"] = user.get("failed_login_attempts", 0) + 1
        if user["failed_login_attempts"] >= 5:
            user["locked_until"] = now + timedelta(minutes=15)
        return {"error": "invalid"}
    
    user["failed_login_attempts"] = 0
    user["locked_until"] = None
    
    token = _generate_token()
    session = {
        "token": token,
        "user_id": user["id"],
        "expires_at": now + timedelta(minutes=30),
        "created_at": now
    }
    store[_SESSIONS][token] = session
    
    return {
        "access_token": token,
        "token_type": "Bearer",
        "expires_in": 1800,
        "user": format_user_response(store, user)
    }


def logout(store: dict[str, Any], token: str) -> None:
    if token in store[_SESSIONS]:
        del store[_SESSIONS][token]


def get_user_from_token(store: dict[str, Any], token: str) -> Optional[dict]:
    session = store[_SESSIONS].get(token)
    if not session:
        return None
    
    now = datetime.utcnow()
    if session["expires_at"] < now:
        del store[_SESSIONS][token]
        return None
    
    session["expires_at"] = now + timedelta(minutes=30)
    
    return store[_USERS].get(session["user_id"])


def format_user_response(store: dict[str, Any], user: dict) -> dict:
    manager_name = None
    if user.get("manager_id"):
        manager = store[_USERS].get(user["manager_id"])
        if manager:
            manager_name = f"{manager['first_name']} {manager['last_name']}"
    
    return {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "full_name": f"{user['first_name']} {user['last_name']}",
        "role": user["role"],
        "manager_id": user.get("manager_id"),
        "manager_name": manager_name,
        "is_active": user["is_active"],
        "created_at": user["created_at"],
        "updated_at": user["updated_at"]
    }


def create_user(store: dict[str, Any], data: UserCreateRequest) -> dict:
    for u in store[_USERS].values():
        if u["email"].lower() == data.email.lower():
            return {"error": "email_exists"}
    
    if data.manager_id and data.manager_id not in store[_USERS]:
        return {"error": "manager_not_found"}
    
    now = datetime.utcnow()
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "manager_id": data.manager_id,
        "is_active": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now
    }
    store[_USERS][user_id] = user
    return format_user_response(store, user)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USERS].get(user_id)


def get_users(store: dict[str, Any], role: str = None, is_active: bool = None, 
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_USERS].values())
    
    if role:
        items = [u for u in items if u["role"] == role]
    
    if is_active is not None:
        items = [u for u in items if u["is_active"] == is_active]
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if 
                 search_lower in u["first_name"].lower() or 
                 search_lower in u["last_name"].lower() or 
                 search_lower in u["email"].lower()]
    
    items.sort(key=lambda u: u["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [format_user_response(store, u) for u in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store[_USERS].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store[_USERS]:
            return {"error": "manager_not_found"}
    
    for field, value in update_data.items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return format_user_response(store, user)


def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    for c in store[_CATEGORIES].values():
        if c["name"].lower() == data.name.lower():
            return {"error": "name_exists"}
    
    now = datetime.utcnow()
    category_id = str(uuid.uuid4())
    category = {
        "id": category_id,
        "name": data.name,
        "description": data.description,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now
    }
    store[_CATEGORIES][category_id] = category
    return format_category_response(store, category)


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[_CATEGORIES].get(category_id)
    if not category:
        return None
    return format_category_response(store, category)


def format_category_response(store: dict[str, Any], category: dict) -> dict:
    expense_count = sum(1 for e in store[_EXPENSES].values() if e["category_id"] == category["id"])
    return {
        "id": category["id"],
        "name": category["name"],
        "description": category.get("description"),
        "is_active": category["is_active"],
        "expense_count": expense_count,
        "created_at": category["created_at"],
        "updated_at": category["updated_at"]
    }


def get_categories(store: dict[str, Any], is_active: bool = None, search: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CATEGORIES].values())
    
    if is_active is not None:
        items = [c for c in items if c["is_active"] == is_active]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c["name"].lower()]
    
    items.sort(key=lambda c: c["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [format_category_response(store, c) for c in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    category = store[_CATEGORIES].get(category_id)
    if not category:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        for c in store[_CATEGORIES].values():
            if c["id"] != category_id and c["name"].lower() == update_data["name"].lower():
                return {"error": "name_exists"}
    
    for field, value in update_data.items():
        category[field] = value
    
    category["updated_at"] = datetime.utcnow()
    return format_category_response(store, category)


def get_category_analytics(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[_CATEGORIES].get(category_id)
    if not category:
        return None
    
    expenses = [e for e in store[_EXPENSES].values() if e["category_id"] == category_id]
    
    total_amount = sum(e["amount"] for e in expenses)
    approved_count = sum(1 for e in expenses if e["status"] == "Approved")
    rejected_count = sum(1 for e in expenses if e["status"] == "Rejected")
    pending_count = sum(1 for e in expenses if e["status"] == "Pending Approval")
    
    return {
        "category_id": category_id,
        "category_name": category["name"],
        "total_expenses": len(expenses),
        "total_amount": total_amount,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "pending_count": pending_count,
        "average_amount": total_amount / len(expenses) if expenses else 0.0
    }


def create_expense(store: dict[str, Any], data: ExpenseCreateRequest, submitter_id: str) -> dict:
    category = store[_CATEGORIES].get(data.category_id)
    if not category:
        return {"error": "category_not_found"}
    if not category["is_active"]:
        return {"error": "category_inactive"}
    
    if data.expense_date > date.today():
        return {"error": "future_date"}
    
    now = datetime.utcnow()
    expense_id = str(uuid.uuid4())
    
    status = "Draft" if data.is_draft else "Pending Approval"
    submitted_at = None if data.is_draft else now
    
    expense = {
        "id": expense_id,
        "expense_number": _next_expense_number(store),
        "expense_date": data.expense_date,
        "category_id": data.category_id,
        "amount": data.amount,
        "description": data.description,
        "business_purpose": data.business_purpose,
        "receipt_url": data.receipt_url,
        "receipt_filename": data.receipt_filename,
        "status": status,
        "submitter_id": submitter_id,
        "reviewer_id": None,
        "reviewer_comment": None,
        "rejection_reason": None,
        "submitted_at": submitted_at,
        "reviewed_at": None,
        "paid_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[_EXPENSES][expense_id] = expense
    return format_expense_response(store, expense)


def get_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[_EXPENSES].get(expense_id)
    if not expense:
        return None
    return format_expense_response(store, expense)


def format_expense_response(store: dict[str, Any], expense: dict) -> dict:
    category = store[_CATEGORIES].get(expense["category_id"])
    category_name = category["name"] if category else "Unknown"
    
    submitter = store[_USERS].get(expense["submitter_id"])
    submitter_name = f"{submitter['first_name']} {submitter['last_name']}" if submitter else "Unknown"
    
    reviewer_name = None
    if expense.get("reviewer_id"):
        reviewer = store[_USERS].get(expense["reviewer_id"])
        if reviewer:
            reviewer_name = f"{reviewer['first_name']} {reviewer['last_name']}"
    
    return {
        "id": expense["id"],
        "expense_number": expense["expense_number"],
        "expense_date": expense["expense_date"],
        "category_id": expense["category_id"],
        "category_name": category_name,
        "amount": expense["amount"],
        "description": expense["description"],
        "business_purpose": expense["business_purpose"],
        "receipt_url": expense.get("receipt_url"),
        "receipt_filename": expense.get("receipt_filename"),
        "status": expense["status"],
        "submitter_id": expense["submitter_id"],
        "submitter_name": submitter_name,
        "reviewer_id": expense.get("reviewer_id"),
        "reviewer_name": reviewer_name,
        "reviewer_comment": expense.get("reviewer_comment"),
        "rejection_reason": expense.get("rejection_reason"),
        "submitted_at": expense.get("submitted_at"),
        "reviewed_at": expense.get("reviewed_at"),
        "paid_at": expense.get("paid_at"),
        "created_at": expense["created_at"],
        "updated_at": expense["updated_at"]
    }


def get_expenses(store: dict[str, Any], status: str = None, category_id: str = None,
                 date_from: str = None, date_to: str = None, submitter_id: str = None,
                 search: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EXPENSES].values())
    
    if status:
        items = [e for e in items if e["status"] == status]
    
    if category_id:
        items = [e for e in items if e["category_id"] == category_id]
    
    if submitter_id:
        items = [e for e in items if e["submitter_id"] == submitter_id]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [e for e in items if e["expense_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [e for e in items if e["expense_date"] <= to_date]
        except ValueError:
            pass
    
    if search:
        search_lower = search.lower()
        items = [e for e in items if 
                 search_lower in e["description"].lower() or 
                 search_lower in e["business_purpose"].lower() or
                 search_lower in e["expense_number"].lower()]
    
    reverse = (order == "desc")
    
    def sort_key(e):
        val = e.get(sort_by)
        if val is None:
            return "" if isinstance(e.get("created_at"), datetime) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [format_expense_response(store, e) for e in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_expense(store: dict[str, Any], expense_id: str, data: ExpenseUpdateRequest) -> Optional[dict]:
    expense = store[_EXPENSES].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "Draft":
        return {"error": "not_draft"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "category_id" in update_data:
        category = store[_CATEGORIES].get(update_data["category_id"])
        if not category:
            return {"error": "category_not_found"}
        if not category["is_active"]:
            return {"error": "category_inactive"}
    
    for field, value in update_data.items():
        expense[field] = value
    
    expense["updated_at"] = datetime.utcnow()
    return format_expense_response(store, expense)


def delete_expense(store: dict[str, Any], expense_id: str) -> dict:
    expense = store[_EXPENSES].get(expense_id)
    if not expense:
        return {"error": "not_found"}
    
    if expense["status"] != "Draft":
        return {"error": "not_draft"}
    
    del store[_EXPENSES][expense_id]
    return {"success": True}


def submit_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[_EXPENSES].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "Draft":
        return {"error": "not_draft"}
    
    now = datetime.utcnow()
    expense["status"] = "Pending Approval"
    expense["submitted_at"] = now
    expense["updated_at"] = now
    
    return format_expense_response(store, expense)


def approve_expense(store: dict[str, Any], expense_id: str, reviewer_id: str, comment: str = None) -> Optional[dict]:
    expense = store[_EXPENSES].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "Pending Approval":
        return {"error": "not_pending"}
    
    now = datetime.utcnow()
    expense["status"] = "Approved"
    expense["reviewer_id"] = reviewer_id
    expense["reviewer_comment"] = comment
    expense["reviewed_at"] = now
    expense["updated_at"] = now
    
    return format_expense_response(store, expense)


def reject_expense(store: dict[str, Any], expense_id: str, reviewer_id: str, rejection_reason: str) -> Optional[dict]:
    expense = store[_EXPENSES].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "Pending Approval":
        return {"error": "not_pending"}
    
    now = datetime.utcnow()
    expense["status"] = "Rejected"
    expense["reviewer_id"] = reviewer_id
    expense["rejection_reason"] = rejection_reason
    expense["reviewed_at"] = now
    expense["updated_at"] = now
    
    return format_expense_response(store, expense)


def mark_expense_paid(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[_EXPENSES].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "Approved":
        return {"error": "not_approved"}
    
    now = datetime.utcnow()
    expense["status"] = "Paid"
    expense["paid_at"] = now
    expense["updated_at"] = now
    
    return format_expense_response(store, expense)


def export_expenses(store: dict[str, Any], status: str = None, date_from: str = None, date_to: str = None) -> str:
    items = list(store[_EXPENSES].values())
    
    if status:
        items = [e for e in items if e["status"] == status]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [e for e in items if e["expense_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [e for e in items if e["expense_date"] <= to_date]
        except ValueError:
            pass
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow([
        "Expense Number", "Date", "Category", "Amount", "Description",
        "Business Purpose", "Status", "Submitter", "Submitted At", "Reviewed At", "Paid At"
    ])
    
    for expense in items:
        category = store[_CATEGORIES].get(expense["category_id"])
        category_name = category["name"] if category else "Unknown"
        
        submitter = store[_USERS].get(expense["submitter_id"])
        submitter_name = f"{submitter['first_name']} {submitter['last_name']}" if submitter else "Unknown"
        
        writer.writerow([
            expense["expense_number"],
            expense["expense_date"].isoformat() if hasattr(expense["expense_date"], 'isoformat') else str(expense["expense_date"]),
            category_name,
            expense["amount"],
            expense["description"],
            expense["business_purpose"],
            expense["status"],
            submitter_name,
            expense.get("submitted_at", "").isoformat() if expense.get("submitted_at") else "",
            expense.get("reviewed_at", "").isoformat() if expense.get("reviewed_at") else "",
            expense.get("paid_at", "").isoformat() if expense.get("paid_at") else ""
        ])
    
    return output.getvalue()


def get_presigned_upload_url(filename: str, content_type: str) -> dict:
    file_key = f"receipts/{uuid.uuid4()}/{filename}"
    upload_url = f"https://storage.example.com/upload?key={file_key}"
    
    return {
        "upload_url": upload_url,
        "file_key": file_key,
        "expires_in": 900
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_USERS]:
        return
    
    now = datetime.utcnow()
    
    admin_id = str(uuid.uuid4())
    admin = {
        "id": admin_id,
        "email": "admin@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Alice",
        "last_name": "Anderson",
        "role": "Admin",
        "manager_id": None,
        "is_active": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now
    }
    store[_USERS][admin_id] = admin
    
    manager_id = str(uuid.uuid4())
    manager = {
        "id": manager_id,
        "email": "manager@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Bob",
        "last_name": "Brown",
        "role": "Manager",
        "manager_id": None,
        "is_active": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now
    }
    store[_USERS][manager_id] = manager
    
    employee1_id = str(uuid.uuid4())
    employee1 = {
        "id": employee1_id,
        "email": "john.doe@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Doe",
        "role": "Employee",
        "manager_id": manager_id,
        "is_active": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now
    }
    store[_USERS][employee1_id] = employee1
    
    employee2_id = str(uuid.uuid4())
    employee2 = {
        "id": employee2_id,
        "email": "jane.smith@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Jane",
        "last_name": "Smith",
        "role": "Employee",
        "manager_id": manager_id,
        "is_active": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now
    }
    store[_USERS][employee2_id] = employee2
    
    travel_id = str(uuid.uuid4())
    travel = {
        "id": travel_id,
        "name": "Travel",
        "description": "Business travel expenses including flights, hotels, and transportation",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    store[_CATEGORIES][travel_id] = travel
    
    meals_id = str(uuid.uuid4())
    meals = {
        "id": meals_id,
        "name": "Meals & Entertainment",
        "description": "Business meals and client entertainment expenses",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    store[_CATEGORIES][meals_id] = meals
    
    office_id = str(uuid.uuid4())
    office = {
        "id": office_id,
        "name": "Office Supplies",
        "description": "Office supplies and equipment purchases",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    store[_CATEGORIES][office_id] = office
    
    software_id = str(uuid.uuid4())
    software = {
        "id": software_id,
        "name": "Software & Subscriptions",
        "description": "Software licenses and subscription services",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    store[_CATEGORIES][software_id] = software
    
    training_id = str(uuid.uuid4())
    training = {
        "id": training_id,
        "name": "Training & Development",
        "description": "Professional development and training courses",
        "is_active": False,
        "created_at": now,
        "updated_at": now
    }
    store[_CATEGORIES][training_id] = training
    
    expense1_id = str(uuid.uuid4())
    expense1 = {
        "id": expense1_id,
        "expense_number": "EXP-000001",
        "expense_date": date.today() - timedelta(days=5),
        "category_id": travel_id,
        "amount": 450.00,
        "description": "Flight to New York for client meeting",
        "business_purpose": "Quarterly review meeting with ABC Corp",
        "receipt_url": None,
        "receipt_filename": None,
        "status": "Approved",
        "submitter_id": employee1_id,
        "reviewer_id": manager_id,
        "reviewer_comment": "Approved - important client meeting",
        "rejection_reason": None,
        "submitted_at": now - timedelta(days=4),
        "reviewed_at": now - timedelta(days=3),
        "paid_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3)
    }
    store[_EXPENSES][expense1_id] = expense1
    
    expense2_id = str(uuid.uuid4())
    expense2 = {
        "id": expense2_id,
        "expense_number": "EXP-000002",
        "expense_date": date.today() - timedelta(days=3),
        "category_id": meals_id,
        "amount": 85.50,
        "description": "Team lunch meeting",
        "business_purpose": "Monthly team sync and planning session",
        "receipt_url": None,
        "receipt_filename": None,
        "status": "Pending Approval",
        "submitter_id": employee1_id,
        "reviewer_id": None,
        "reviewer_comment": None,
        "rejection_reason": None,
        "submitted_at": now - timedelta(days=2),
        "reviewed_at": None,
        "paid_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=2)
    }
    store[_EXPENSES][expense2_id] = expense2
    
    expense3_id = str(uuid.uuid4())
    expense3 = {
        "id": expense3_id,
        "expense_number": "EXP-000003",
        "expense_date": date.today() - timedelta(days=7),
        "category_id": office_id,
        "amount": 125.00,
        "description": "Office supplies for home office",
        "business_purpose": "Work from home setup - ergonomic mouse and keyboard",
        "receipt_url": None,
        "receipt_filename": None,
        "status": "Paid",
        "submitter_id": employee2_id,
        "reviewer_id": manager_id,
        "reviewer_comment": "Approved for WFH setup",
        "rejection_reason": None,
        "submitted_at": now - timedelta(days=6),
        "reviewed_at": now - timedelta(days=5),
        "paid_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=2)
    }
    store[_EXPENSES][expense3_id] = expense3
    
    expense4_id = str(uuid.uuid4())
    expense4 = {
        "id": expense4_id,
        "expense_number": "EXP-000004",
        "expense_date": date.today() - timedelta(days=2),
        "category_id": software_id,
        "amount": 299.00,
        "description": "Annual Figma subscription",
        "business_purpose": "Design tool for UI/UX work on client projects",
        "receipt_url": None,
        "receipt_filename": None,
        "status": "Rejected",
        "submitter_id": employee2_id,
        "reviewer_id": manager_id,
        "reviewer_comment": None,
        "rejection_reason": "Company already has enterprise license - please use corporate account",
        "submitted_at": now - timedelta(days=1),
        "reviewed_at": now - timedelta(hours=12),
        "paid_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=12)
    }
    store[_EXPENSES][expense4_id] = expense4
    
    expense5_id = str(uuid.uuid4())
    expense5 = {
        "id": expense5_id,
        "expense_number": "EXP-000005",
        "expense_date": date.today(),
        "category_id": meals_id,
        "amount": 45.00,
        "description": "Client coffee meeting",
        "business_purpose": "Initial discussion with potential new client",
        "receipt_url": None,
        "receipt_filename": None,
        "status": "Draft",
        "submitter_id": employee1_id,
        "reviewer_id": None,
        "reviewer_comment": None,
        "rejection_reason": None,
        "submitted_at": None,
        "reviewed_at": None,
        "paid_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[_EXPENSES][expense5_id] = expense5