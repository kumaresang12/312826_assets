import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from src.schemas import ExpenseCreateRequest, ExpenseUpdateRequest

# Collection names
USERS_COLLECTION = "users"
EXPENSES_COLLECTION = "expenses"
RECEIPTS_COLLECTION = "receipts"

# Helper function to generate reference numbers
def _next_expense_reference(store: dict[str, Any]) -> str:
    count = len(store[EXPENSES_COLLECTION])
    return f"EXP-{count + 1:04d}"

# User functions
def create_user(store: dict[str, Any], data: dict) -> dict:
    """Create a new user"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get manager name if manager_id is provided
    manager_name = None
    if data.get("manager_id"):
        manager = store[USERS_COLLECTION].get(data["manager_id"])
        if manager:
            manager_name = f"{manager['first_name']} {manager['last_name']}"
    
    record = {
        "id": record_id,
        "email": data["email"],
        "first_name": data["first_name"],
        "last_name": data["last_name"],
        "full_name": f"{data['first_name']} {data['last_name']}",
        "role": data["role"],
        "manager_id": data.get("manager_id"),
        "manager_name": manager_name,
        "created_at": now,
        "updated_at": now
    }
    store[USERS_COLLECTION][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID with manager info"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Add manager name if manager_id exists
    if user.get("manager_id"):
        manager = store[USERS_COLLECTION].get(user["manager_id"])
        if manager:
            user = user.copy()
            user["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
    
    return user

def get_users(store: dict[str, Any], role: str = None, search: str = None, 
              page: int = 1, page_size: int = 20) -> dict:
    """Get users list with filtering and pagination"""
    users = list(store[USERS_COLLECTION].values())
    
    # Role filter
    if role:
        users = [u for u in users if u.get("role") == role]
    
    # Search filter
    if search:
        search_lower = search.lower()
        users = [u for u in users if (
            search_lower in u.get("first_name", "").lower() or
            search_lower in u.get("last_name", "").lower() or
            search_lower in u.get("email", "").lower()
        )]
    
    # Add manager names
    for user in users:
        if user.get("manager_id"):
            manager = store[USERS_COLLECTION].get(user["manager_id"])
            if manager:
                user["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
    
    # Sort by created_at desc
    users.sort(key=lambda u: u.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start:start + page_size]
    
    return {
        "users": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Receipt functions
async def upload_receipt(store: dict[str, Any], file: UploadFile) -> dict:
    """Upload receipt file"""
    # Validate file type
    allowed_types = ["image/jpeg", "image/jpg", "image/png", "application/pdf"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=422, detail="Invalid file type. Only JPG, PNG, and PDF files are allowed.")
    
    # Read file content to get size
    content = await file.read()
    file_size = len(content)
    
    # Validate file size (5MB limit)
    if file_size > 5 * 1024 * 1024:
        raise HTTPException(status_code=422, detail="File too large. Maximum size is 5MB.")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate mock S3 URLs
    s3_key = f"receipts/{record_id}/{file.filename}"
    url = f"https://mock-bucket.s3.amazonaws.com/{s3_key}"
    thumbnail_url = None
    if file.content_type.startswith("image/"):
        thumbnail_url = f"https://mock-bucket.s3.amazonaws.com/thumbnails/{record_id}.jpg"
    
    record = {
        "id": record_id,
        "filename": file.filename,
        "file_size": file_size,
        "content_type": file.content_type,
        "s3_key": s3_key,
        "url": url,
        "thumbnail_url": thumbnail_url,
        "created_at": now
    }
    
    store[RECEIPTS_COLLECTION][record_id] = record
    return record

def get_receipt(store: dict[str, Any], receipt_id: str) -> Optional[dict]:
    """Get receipt by ID"""
    return store[RECEIPTS_COLLECTION].get(receipt_id)

def delete_receipt(store: dict[str, Any], receipt_id: str) -> bool:
    """Delete receipt"""
    if receipt_id not in store[RECEIPTS_COLLECTION]:
        return False
    del store[RECEIPTS_COLLECTION][receipt_id]
    return True

# Expense functions
def create_expense(store: dict[str, Any], data: ExpenseCreateRequest) -> dict:
    """Create a new expense"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # For this demo, use the first employee as the current user
    employees = [u for u in store[USERS_COLLECTION].values() if u.get("role") == "employee"]
    if not employees:
        raise HTTPException(status_code=422, detail="No employees found")
    current_employee = employees[0]
    
    record = {
        "id": record_id,
        "employee_id": current_employee["id"],
        "employee_name": current_employee["full_name"],
        "reference_number": _next_expense_reference(store),
        "category": data.category,
        "amount": float(data.amount),
        "currency": data.currency,
        "date": data.date.isoformat(),
        "description": data.description,
        "status": "draft",
        "receipt_ids": data.receipt_ids or [],
        "approval_comment": None,
        "rejection_reason": None,
        "approved_by": None,
        "approved_at": None,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[EXPENSES_COLLECTION][record_id] = record
    return _format_expense_response(store, record)

def get_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    """Get expense by ID with receipts"""
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    return _format_expense_response(store, expense)

def get_expenses(store: dict[str, Any], status: str = None, category: str = None,
                employee_id: str = None, date_from: date = None, date_to: date = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get expenses list with filtering and pagination"""
    expenses = list(store[EXPENSES_COLLECTION].values())
    
    # Status filter
    if status:
        expenses = [e for e in expenses if e.get("status") == status]
    
    # Category filter
    if category:
        expenses = [e for e in expenses if e.get("category") == category]
    
    # Employee filter
    if employee_id:
        expenses = [e for e in expenses if e.get("employee_id") == employee_id]
    
    # Date range filter
    if date_from:
        expenses = [e for e in expenses if e.get("date") and e["date"] >= date_from.isoformat()]
    
    if date_to:
        expenses = [e for e in expenses if e.get("date") and e["date"] <= date_to.isoformat()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "amount":
        expenses.sort(key=lambda e: e.get("amount") or 0, reverse=reverse)
    elif sort_by == "date":
        expenses.sort(key=lambda e: e.get("date") or "", reverse=reverse)
    else:  # created_at or status
        expenses.sort(key=lambda e: e.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(expenses)
    start = (page - 1) * page_size
    paginated = expenses[start:start + page_size]
    
    # Format responses
    formatted_expenses = [_format_expense_response(store, e) for e in paginated]
    
    return {
        "expenses": formatted_expenses,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_expense(store: dict[str, Any], expense_id: str, data: ExpenseUpdateRequest) -> Optional[dict]:
    """Update expense (only if draft or needs_info)"""
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    # Check if expense can be updated
    if expense.get("status") not in ["draft", "needs_info"]:
        raise HTTPException(status_code=422, detail="Can only update draft or needs_info expenses")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "date" and value:
            expense[field] = value.isoformat()
        elif field == "amount" and value:
            expense[field] = float(value)
        else:
            expense[field] = value
    
    expense["updated_at"] = datetime.utcnow()
    
    return _format_expense_response(store, expense)

def delete_expense(store: dict[str, Any], expense_id: str) -> bool:
    """Delete expense (only if draft)"""
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return False
    
    if expense.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only delete draft expenses")
    
    del store[EXPENSES_COLLECTION][expense_id]
    return True

def submit_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    """Submit expense for approval"""
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    if expense.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only submit draft expenses")
    
    if not expense.get("description") or not expense.get("amount"):
        raise HTTPException(status_code=422, detail="Expense must have description and amount")
    
    expense["status"] = "submitted"
    expense["submitted_at"] = datetime.utcnow()
    expense["updated_at"] = datetime.utcnow()
    
    return _format_expense_response(store, expense)

def approve_expense(store: dict[str, Any], expense_id: str, comment: str = None) -> Optional[dict]:
    """Approve expense"""
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    if expense.get("status") != "submitted":
        raise HTTPException(status_code=422, detail="Can only approve submitted expenses")
    
    # For this demo, use the first manager as the approver
    managers = [u for u in store[USERS_COLLECTION].values() if u.get("role") in ["manager", "finance_admin"]]
    if not managers:
        raise HTTPException(status_code=422, detail="No managers found")
    approver = managers[0]
    
    expense["status"] = "approved"
    expense["approved_by"] = approver["id"]
    expense["approved_at"] = datetime.utcnow()
    expense["approval_comment"] = comment
    expense["updated_at"] = datetime.utcnow()
    
    return _format_expense_response(store, expense)

def reject_expense(store: dict[str, Any], expense_id: str, reason: str, comment: str = None) -> Optional[dict]:
    """Reject expense"""
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    if expense.get("status") != "submitted":
        raise HTTPException(status_code=422, detail="Can only reject submitted expenses")
    
    expense["status"] = "rejected"
    expense["rejection_reason"] = reason
    expense["approval_comment"] = comment
    expense["updated_at"] = datetime.utcnow()
    
    return _format_expense_response(store, expense)

def get_expense_summary(store: dict[str, Any], date_from: date = None, date_to: date = None,
                       category: str = None, status: str = None) -> dict:
    """Get expense summary report"""
    expenses = list(store[EXPENSES_COLLECTION].values())
    
    # Apply filters
    if date_from:
        expenses = [e for e in expenses if e.get("date") and e["date"] >= date_from.isoformat()]
    
    if date_to:
        expenses = [e for e in expenses if e.get("date") and e["date"] <= date_to.isoformat()]
    
    if category:
        expenses = [e for e in expenses if e.get("category") == category]
    
    if status:
        expenses = [e for e in expenses if e.get("status") == status]
    
    # Calculate totals
    total_amount = sum(e.get("amount", 0) for e in expenses)
    total_count = len(expenses)
    
    # Group by status
    by_status = {}
    for expense in expenses:
        status = expense.get("status", "unknown")
        if status not in by_status:
            by_status[status] = {"count": 0, "amount": 0}
        by_status[status]["count"] += 1
        by_status[status]["amount"] += expense.get("amount", 0)
    
    # Group by category
    by_category = {}
    for expense in expenses:
        category = expense.get("category", "unknown")
        if category not in by_category:
            by_category[category] = {"count": 0, "amount": 0}
        by_category[category]["count"] += 1
        by_category[category]["amount"] += expense.get("amount", 0)
    
    return {
        "total_amount": total_amount,
        "total_count": total_count,
        "by_status": by_status,
        "by_category": by_category
    }

def _format_expense_response(store: dict[str, Any], expense: dict) -> dict:
    """Format expense for response with receipts"""
    # Get employee name
    employee = store[USERS_COLLECTION].get(expense["employee_id"])
    employee_name = employee["full_name"] if employee else "Unknown Employee"
    
    # Get receipts
    receipt_ids = expense.get("receipt_ids", [])
    receipts = [store[RECEIPTS_COLLECTION].get(rid) for rid in receipt_ids if rid in store[RECEIPTS_COLLECTION]]
    receipts = [r for r in receipts if r]  # Filter out None values
    
    # Convert date string back to date object for proper serialization
    expense_date = expense.get("date")
    if isinstance(expense_date, str):
        try:
            expense_date = datetime.fromisoformat(expense_date).date()
        except:
            expense_date = None
    
    formatted = expense.copy()
    formatted["employee_name"] = employee_name
    formatted["receipts"] = receipts
    formatted["date"] = expense_date
    formatted["amount"] = Decimal(str(expense.get("amount", 0)))
    
    return formatted

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed users if empty
    if not store[USERS_COLLECTION]:
        # Create manager first
        manager_data = {
            "email": "alice.johnson@company.com",
            "first_name": "Alice",
            "last_name": "Johnson",
            "role": "manager"
        }
        manager = create_user(store, manager_data)
        
        # Create employees
        employees_data = [
            {
                "email": "john.doe@company.com",
                "first_name": "John",
                "last_name": "Doe",
                "role": "employee",
                "manager_id": manager["id"]
            },
            {
                "email": "sarah.smith@company.com",
                "first_name": "Sarah",
                "last_name": "Smith",
                "role": "employee",
                "manager_id": manager["id"]
            }
        ]
        
        for emp_data in employees_data:
            create_user(store, emp_data)
        
        # Create finance admin
        admin_data = {
            "email": "finance@company.com",
            "first_name": "Finance",
            "last_name": "Admin",
            "role": "finance_admin"
        }
        create_user(store, admin_data)
    
    # Seed receipts if empty
    if not store[RECEIPTS_COLLECTION]:
        today = datetime.utcnow()
        
        receipts_data = [
            {
                "id": str(uuid.uuid4()),
                "filename": "hotel_receipt.pdf",
                "file_size": 245760,
                "content_type": "application/pdf",
                "s3_key": "receipts/sample1/hotel_receipt.pdf",
                "url": "https://mock-bucket.s3.amazonaws.com/receipts/sample1/hotel_receipt.pdf",
                "thumbnail_url": None,
                "created_at": today - timedelta(days=5)
            },
            {
                "id": str(uuid.uuid4()),
                "filename": "dinner_receipt.jpg", 
                "file_size": 156432,
                "content_type": "image/jpeg",
                "s3_key": "receipts/sample2/dinner_receipt.jpg",
                "url": "https://mock-bucket.s3.amazonaws.com/receipts/sample2/dinner_receipt.jpg",
                "thumbnail_url": "https://mock-bucket.s3.amazonaws.com/thumbnails/sample2.jpg",
                "created_at": today - timedelta(days=3)
            }
        ]
        
        for receipt_data in receipts_data:
            store[RECEIPTS_COLLECTION][receipt_data["id"]] = receipt_data
    
    # Seed expenses if empty
    if not store[EXPENSES_COLLECTION]:
        employees = [u for u in store[USERS_COLLECTION].values() if u.get("role") == "employee"]
        receipts = list(store[RECEIPTS_COLLECTION].values())
        
        if employees and receipts:
            today = date.today()
            
            expenses_data = [
                {
                    "category": "travel",
                    "amount": Decimal("125.50"),
                    "currency": "USD",
                    "date": today - timedelta(days=7),
                    "description": "Hotel stay for client meeting",
                    "receipt_ids": [receipts[0]["id"]] if len(receipts) > 0 else []
                },
                {
                    "category": "meals",
                    "amount": Decimal("45.75"),
                    "currency": "USD", 
                    "date": today - timedelta(days=3),
                    "description": "Business dinner with prospects",
                    "receipt_ids": [receipts[1]["id"]] if len(receipts) > 1 else []
                },
                {
                    "category": "supplies",
                    "amount": Decimal("89.99"),
                    "currency": "USD",
                    "date": today - timedelta(days=1),
                    "description": "Office supplies for Q4 project",
                    "receipt_ids": []
                }
            ]
            
            # Create expenses for the first employee
            employee = employees[0]
            for i, exp_data in enumerate(expenses_data):
                record_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                record = {
                    "id": record_id,
                    "employee_id": employee["id"],
                    "employee_name": employee["full_name"],
                    "reference_number": f"EXP-{i+1:04d}",
                    "category": exp_data["category"],
                    "amount": float(exp_data["amount"]),
                    "currency": exp_data["currency"],
                    "date": exp_data["date"].isoformat(),
                    "description": exp_data["description"],
                    "status": "submitted" if i < 2 else "draft",
                    "receipt_ids": exp_data["receipt_ids"],
                    "approval_comment": None,
                    "rejection_reason": None,
                    "approved_by": None,
                    "approved_at": None,
                    "submitted_at": now - timedelta(hours=i) if i < 2 else None,
                    "created_at": now - timedelta(days=7-i),
                    "updated_at": now - timedelta(days=7-i)
                }
                
                store[EXPENSES_COLLECTION][record_id] = record