import uuid
import csv
import io
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from src.schemas import (
    UserRequest, ExpenseRequest, 
    CategoryStats, EmployeeStats, DashboardStats
)

_USERS_COLLECTION = "users"
_EXPENSES_COLLECTION = "expenses"
_RECEIPTS_COLLECTION = "receipts"

def _next_expense_number(store: dict[str, Any]) -> str:
    count = len(store[_EXPENSES_COLLECTION])
    return f"EXP-{count + 1:04d}"

def _get_user_full_name(store: dict[str, Any], user_id: str) -> str:
    user = store[_USERS_COLLECTION].get(user_id)
    if user:
        return f"{user['first_name']} {user['last_name']}"
    return ""

def _get_manager_name(store: dict[str, Any], manager_id: Optional[str]) -> Optional[str]:
    if not manager_id:
        return None
    return _get_user_full_name(store, manager_id)

def _enrich_expense(store: dict[str, Any], expense: dict) -> dict:
    """Add computed fields to expense record"""
    enriched = expense.copy()
    enriched["employee_name"] = _get_user_full_name(store, expense["employee_id"])
    enriched["manager_name"] = _get_manager_name(store, expense.get("manager_id"))
    
    # Get receipts for this expense
    receipts = [
        receipt for receipt in store[_RECEIPTS_COLLECTION].values()
        if receipt["expense_id"] == expense["id"]
    ]
    enriched["receipts"] = receipts
    
    return enriched

def _enrich_user(store: dict[str, Any], user: dict) -> dict:
    """Add computed fields to user record"""
    enriched = user.copy()
    enriched["full_name"] = f"{user['first_name']} {user['last_name']}"
    enriched["manager_name"] = _get_manager_name(store, user.get("manager_id"))
    return enriched

# User functions
def create_user(store: dict[str, Any], data: UserRequest) -> dict:
    # Check if email already exists
    for user in store[_USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate manager exists if provided
    if data.manager_id:
        manager = store[_USERS_COLLECTION].get(data.manager_id)
        if not manager:
            raise HTTPException(status_code=404, detail="Manager not found")
        if manager["role"] not in ["manager", "finance_admin", "system_admin"]:
            raise HTTPException(status_code=400, detail="Invalid manager role")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS_COLLECTION][record_id] = record
    return _enrich_user(store, record)

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[_USERS_COLLECTION].get(user_id)
    return _enrich_user(store, user) if user else None

def get_users(store: dict[str, Any], role: list[str] = None, department: str = None,
              active: bool = None, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_USERS_COLLECTION].values())
    
    # Filters
    if role:
        items = [i for i in items if i.get("role") in role]
    if department:
        items = [i for i in items if i.get("department") == department]
    if active is not None:
        items = [i for i in items if i.get("active") == active]
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in i.get("email", "").lower())
        ]
    
    # Sort by name
    items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_user(store, item) for item in paginated]
    
    return {
        "users": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_user(store: dict[str, Any], user_id: str, data: UserRequest) -> Optional[dict]:
    user = store[_USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Check email uniqueness (excluding current user)
    for uid, u in store[_USERS_COLLECTION].items():
        if uid != user_id and u["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate manager if provided
    if data.manager_id:
        manager = store[_USERS_COLLECTION].get(data.manager_id)
        if not manager:
            raise HTTPException(status_code=404, detail="Manager not found")
        if manager["role"] not in ["manager", "finance_admin", "system_admin"]:
            raise HTTPException(status_code=400, detail="Invalid manager role")
    
    for field, value in data.model_dump().items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return _enrich_user(store, user)

# Expense functions
def create_expense(store: dict[str, Any], data: ExpenseRequest) -> dict:
    # Auto-assign employee_id (in real app this would come from auth)
    # For demo, use first employee in store
    employees = [u for u in store[_USERS_COLLECTION].values() if u["role"] == "employee"]
    if not employees:
        raise HTTPException(status_code=400, detail="No employees found")
    
    employee = employees[0]  # Use first employee for demo
    
    # Validate expense date not in future
    if data.date > date.today():
        raise HTTPException(status_code=400, detail="Expense date cannot be in the future")
    
    # Validate expense date within 90 days
    if data.date < date.today() - timedelta(days=90):
        raise HTTPException(status_code=400, detail="Expense date must be within 90 days")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "expense_number": _next_expense_number(store),
        "employee_id": employee["id"],
        "manager_id": employee.get("manager_id"),
        **data.model_dump(),
        "amount": float(data.amount),  # Convert Decimal to float for JSON serialization
        "status": "draft",
        "approval_comment": None,
        "rejection_reason": None,
        "submitted_at": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXPENSES_COLLECTION][record_id] = record
    return _enrich_expense(store, record)

def get_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[_EXPENSES_COLLECTION].get(expense_id)
    return _enrich_expense(store, expense) if expense else None

def get_expenses(store: dict[str, Any], status: list[str] = None, category: list[str] = None,
                start_date: str = None, end_date: str = None, employee_id: str = None,
                sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EXPENSES_COLLECTION].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") in status]
    if category:
        items = [i for i in items if i.get("category") in category]
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if start_date:
        start_dt = datetime.strptime(start_date, "%Y-%m-%d").date()
        items = [i for i in items if datetime.strptime(str(i.get("date")), "%Y-%m-%d").date() >= start_dt]
    if end_date:
        end_dt = datetime.strptime(end_date, "%Y-%m-%d").date()
        items = [i for i in items if datetime.strptime(str(i.get("date")), "%Y-%m-%d").date() <= end_dt]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_expense(store, item) for item in paginated]
    
    return {
        "expenses": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_expense(store: dict[str, Any], expense_id: str, data: ExpenseRequest) -> Optional[dict]:
    expense = store[_EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    # Only allow updates when status is draft or rejected
    if expense["status"] not in ["draft", "rejected"]:
        raise HTTPException(status_code=422, detail="Cannot update expense in current status")
    
    # Validate expense date
    if data.date > date.today():
        raise HTTPException(status_code=400, detail="Expense date cannot be in the future")
    
    for field, value in data.model_dump().items():
        if field == "amount":
            expense[field] = float(value)
        else:
            expense[field] = value
    expense["updated_at"] = datetime.utcnow()
    return _enrich_expense(store, expense)

def delete_expense(store: dict[str, Any], expense_id: str) -> bool:
    expense = store[_EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return False
    
    # Only allow deletion when status is draft
    if expense["status"] != "draft":
        raise HTTPException(status_code=422, detail="Cannot delete expense in current status")
    
    # Delete associated receipts
    receipts_to_delete = [
        r_id for r_id, receipt in store[_RECEIPTS_COLLECTION].items()
        if receipt["expense_id"] == expense_id
    ]
    for r_id in receipts_to_delete:
        del store[_RECEIPTS_COLLECTION][r_id]
    
    del store[_EXPENSES_COLLECTION][expense_id]
    return True

def submit_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[_EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "draft":
        raise HTTPException(status_code=422, detail="Can only submit draft expenses")
    
    # Check at least one receipt attached
    receipts = [r for r in store[_RECEIPTS_COLLECTION].values() if r["expense_id"] == expense_id]
    if not receipts:
        raise HTTPException(status_code=422, detail="At least one receipt is required")
    
    expense["status"] = "pending"
    expense["submitted_at"] = datetime.utcnow()
    expense["updated_at"] = datetime.utcnow()
    
    return _enrich_expense(store, expense)

def approve_expense(store: dict[str, Any], expense_id: str, comment: Optional[str]) -> Optional[dict]:
    expense = store[_EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "pending":
        raise HTTPException(status_code=422, detail="Can only approve pending expenses")
    
    expense["status"] = "approved"
    expense["approved_at"] = datetime.utcnow()
    expense["approval_comment"] = comment
    expense["updated_at"] = datetime.utcnow()
    
    return _enrich_expense(store, expense)

def reject_expense(store: dict[str, Any], expense_id: str, reason: str, comment: Optional[str]) -> Optional[dict]:
    expense = store[_EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    
    if expense["status"] != "pending":
        raise HTTPException(status_code=422, detail="Can only reject pending expenses")
    
    expense["status"] = "rejected"
    expense["rejection_reason"] = reason
    expense["approval_comment"] = comment
    expense["updated_at"] = datetime.utcnow()
    
    return _enrich_expense(store, expense)

# Receipt functions
async def upload_receipt(store: dict[str, Any], file: UploadFile, expense_id: Optional[str]) -> dict:
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "application/pdf"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Only JPG, PNG, and PDF are allowed")
    
    # Read file content to get size
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:  # 5MB limit
        raise HTTPException(status_code=400, detail="File size exceeds 5MB limit")
    
    # Validate expense exists if provided
    if expense_id and not store[_EXPENSES_COLLECTION].get(expense_id):
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Check receipt limit per expense
    if expense_id:
        existing_receipts = [r for r in store[_RECEIPTS_COLLECTION].values() if r["expense_id"] == expense_id]
        if len(existing_receipts) >= 3:
            raise HTTPException(status_code=400, detail="Maximum 3 receipts per expense")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate S3 key and URLs
    s3_key = f"receipts/{record_id}/{file.filename}"
    url = f"https://example-bucket.s3.amazonaws.com/{s3_key}"
    thumbnail_url = None
    if file.content_type.startswith("image/"):
        thumbnail_url = f"https://example-bucket.s3.amazonaws.com/thumbnails/{record_id}/{file.filename}"
    
    record = {
        "id": record_id,
        "expense_id": expense_id,
        "filename": file.filename,
        "file_size": len(content),
        "mime_type": file.content_type,
        "s3_key": s3_key,
        "url": url,
        "thumbnail_url": thumbnail_url,
        "created_at": now,
    }
    
    store[_RECEIPTS_COLLECTION][record_id] = record
    return record

def delete_receipt(store: dict[str, Any], receipt_id: str) -> bool:
    if receipt_id not in store[_RECEIPTS_COLLECTION]:
        return False
    del store[_RECEIPTS_COLLECTION][receipt_id]
    return True

# Dashboard/Reports functions
def get_dashboard_stats(store: dict[str, Any], start_date: str = None, end_date: str = None) -> DashboardStats:
    expenses = list(store[_EXPENSES_COLLECTION].values())
    
    # Apply date filters if provided
    if start_date:
        start_dt = datetime.strptime(start_date, "%Y-%m-%d").date()
        expenses = [e for e in expenses if datetime.strptime(str(e.get("date")), "%Y-%m-%d").date() >= start_dt]
    if end_date:
        end_dt = datetime.strptime(end_date, "%Y-%m-%d").date()
        expenses = [e for e in expenses if datetime.strptime(str(e.get("date")), "%Y-%m-%d").date() <= end_dt]
    
    # Calculate totals
    total_expenses = sum(Decimal(str(e.get("amount", 0))) for e in expenses)
    pending_count = sum(1 for e in expenses if e.get("status") == "pending")
    approved_count = sum(1 for e in expenses if e.get("status") == "approved")
    rejected_count = sum(1 for e in expenses if e.get("status") == "rejected")
    
    # Group by category
    by_category = {}
    for expense in expenses:
        cat = expense.get("category", "other")
        if cat not in by_category:
            by_category[cat] = {"amount": Decimal("0"), "count": 0}
        by_category[cat]["amount"] += Decimal(str(expense.get("amount", 0)))
        by_category[cat]["count"] += 1
    
    expenses_by_category = [
        CategoryStats(category=cat, amount=data["amount"], count=data["count"])
        for cat, data in by_category.items()
    ]
    
    # Group by employee
    by_employee = {}
    for expense in expenses:
        emp_id = expense.get("employee_id")
        emp_name = _get_user_full_name(store, emp_id) if emp_id else "Unknown"
        if emp_name not in by_employee:
            by_employee[emp_name] = {"amount": Decimal("0"), "count": 0}
        by_employee[emp_name]["amount"] += Decimal(str(expense.get("amount", 0)))
        by_employee[emp_name]["count"] += 1
    
    expenses_by_employee = [
        EmployeeStats(employee_name=name, amount=data["amount"], count=data["count"])
        for name, data in by_employee.items()
    ]
    
    return DashboardStats(
        total_expenses=total_expenses,
        pending_count=pending_count,
        approved_count=approved_count,
        rejected_count=rejected_count,
        expenses_by_category=expenses_by_category,
        expenses_by_employee=expenses_by_employee
    )

def export_expenses(store: dict[str, Any], status: str = None, start_date: str = None,
                   end_date: str = None, employee_id: str = None) -> str:
    expenses = list(store[_EXPENSES_COLLECTION].values())
    
    # Apply filters
    if status:
        expenses = [e for e in expenses if e.get("status") == status]
    if employee_id:
        expenses = [e for e in expenses if e.get("employee_id") == employee_id]
    if start_date:
        start_dt = datetime.strptime(start_date, "%Y-%m-%d").date()
        expenses = [e for e in expenses if datetime.strptime(str(e.get("date")), "%Y-%m-%d").date() >= start_dt]
    if end_date:
        end_dt = datetime.strptime(end_date, "%Y-%m-%d").date()
        expenses = [e for e in expenses if datetime.strptime(str(e.get("date")), "%Y-%m-%d").date() <= end_dt]
    
    # Create CSV
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    writer.writerow([
        "Expense Number", "Employee Name", "Manager Name", "Category", "Amount",
        "Date", "Description", "Business Purpose", "Status", "Submitted At",
        "Approved At", "Approval Comment", "Rejection Reason", "Created At"
    ])
    
    # Data rows
    for expense in expenses:
        writer.writerow([
            expense.get("expense_number", ""),
            _get_user_full_name(store, expense.get("employee_id", "")),
            _get_manager_name(store, expense.get("manager_id")),
            expense.get("category", ""),
            expense.get("amount", ""),
            expense.get("date", ""),
            expense.get("description", ""),
            expense.get("business_purpose", ""),
            expense.get("status", ""),
            expense.get("submitted_at", ""),
            expense.get("approved_at", ""),
            expense.get("approval_comment", ""),
            expense.get("rejection_reason", ""),
            expense.get("created_at", "")
        ])
    
    return output.getvalue()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed users first
    if not store[_USERS_COLLECTION]:
        # Create managers first
        manager1_id = str(uuid.uuid4())
        manager2_id = str(uuid.uuid4())
        admin_id = str(uuid.uuid4())
        
        now = datetime.utcnow()
        
        # System admin
        store[_USERS_COLLECTION][admin_id] = {
            "id": admin_id,
            "email": "admin@company.com",
            "first_name": "System",
            "last_name": "Admin",
            "role": "system_admin",
            "department": "IT",
            "manager_id": None,
            "active": True,
            "last_login": None,
            "created_at": now,
            "updated_at": now
        }
        
        # Finance admin
        finance_id = str(uuid.uuid4())
        store[_USERS_COLLECTION][finance_id] = {
            "id": finance_id,
            "email": "finance@company.com",
            "first_name": "Finance",
            "last_name": "Manager",
            "role": "finance_admin",
            "department": "Finance",
            "manager_id": admin_id,
            "active": True,
            "last_login": None,
            "created_at": now,
            "updated_at": now
        }
        
        # Managers
        store[_USERS_COLLECTION][manager1_id] = {
            "id": manager1_id,
            "email": "john.manager@company.com",
            "first_name": "John",
            "last_name": "Manager",
            "role": "manager",
            "department": "Engineering",
            "manager_id": admin_id,
            "active": True,
            "last_login": None,
            "created_at": now,
            "updated_at": now
        }
        
        store[_USERS_COLLECTION][manager2_id] = {
            "id": manager2_id,
            "email": "sarah.lead@company.com",
            "first_name": "Sarah",
            "last_name": "Lead",
            "role": "manager", 
            "department": "Sales",
            "manager_id": admin_id,
            "active": True,
            "last_login": None,
            "created_at": now,
            "updated_at": now
        }
        
        # Employees
        employees = [
            {"email": "alice.developer@company.com", "first_name": "Alice", "last_name": "Developer", "department": "Engineering", "manager_id": manager1_id},
            {"email": "bob.engineer@company.com", "first_name": "Bob", "last_name": "Engineer", "department": "Engineering", "manager_id": manager1_id},
            {"email": "carol.sales@company.com", "first_name": "Carol", "last_name": "Sales", "department": "Sales", "manager_id": manager2_id},
            {"email": "david.rep@company.com", "first_name": "David", "last_name": "Rep", "department": "Sales", "manager_id": manager2_id},
        ]
        
        employee_ids = []
        for emp in employees:
            emp_id = str(uuid.uuid4())
            employee_ids.append(emp_id)
            store[_USERS_COLLECTION][emp_id] = {
                "id": emp_id,
                **emp,
                "role": "employee",
                "active": True,
                "last_login": None,
                "created_at": now,
                "updated_at": now
            }
    
    # Seed expenses
    if not store[_EXPENSES_COLLECTION]:
        employee_ids = [u["id"] for u in store[_USERS_COLLECTION].values() if u["role"] == "employee"]
        
        sample_expenses = [
            {
                "employee_id": employee_ids[0],
                "category": "travel",
                "amount": 250.75,
                "date": (date.today() - timedelta(days=5)),
                "description": "Flight to client meeting in Denver",
                "business_purpose": "Meet with potential new client for Q4 project",
                "status": "approved"
            },
            {
                "employee_id": employee_ids[1], 
                "category": "meals",
                "amount": 45.50,
                "date": (date.today() - timedelta(days=3)),
                "description": "Team dinner after conference",
                "business_purpose": "Networking dinner with conference attendees",
                "status": "pending"
            },
            {
                "employee_id": employee_ids[0],
                "category": "supplies",
                "amount": 89.99,
                "date": (date.today() - timedelta(days=7)),
                "description": "Office supplies and equipment",
                "business_purpose": "Laptop accessories for remote work setup",
                "status": "draft"
            },
            {
                "employee_id": employee_ids[2],
                "category": "training",
                "amount": 299.00,
                "date": (date.today() - timedelta(days=10)),
                "description": "Online certification course",
                "business_purpose": "Professional development in sales techniques",
                "status": "approved"
            },
            {
                "employee_id": employee_ids[3],
                "category": "equipment",
                "amount": 1250.00,
                "date": (date.today() - timedelta(days=2)),
                "description": "New laptop for field work",
                "business_purpose": "Replace damaged laptop for client presentations",
                "status": "rejected"
            }
        ]
        
        for i, exp_data in enumerate(sample_expenses):
            exp_id = str(uuid.uuid4())
            employee = store[_USERS_COLLECTION][exp_data["employee_id"]]
            
            now = datetime.utcnow()
            submitted_at = None
            approved_at = None
            
            if exp_data["status"] in ["pending", "approved", "rejected"]:
                submitted_at = now - timedelta(days=2)
            if exp_data["status"] == "approved":
                approved_at = now - timedelta(days=1)
            
            expense = {
                "id": exp_id,
                "expense_number": f"EXP-{i+1:04d}",
                "employee_id": exp_data["employee_id"],
                "manager_id": employee.get("manager_id"),
                "category": exp_data["category"],
                "amount": exp_data["amount"],
                "date": exp_data["date"],
                "description": exp_data["description"],
                "business_purpose": exp_data["business_purpose"],
                "status": exp_data["status"],
                "approval_comment": "Approved for business needs" if exp_data["status"] == "approved" else None,
                "rejection_reason": "Amount exceeds policy limit" if exp_data["status"] == "rejected" else None,
                "submitted_at": submitted_at,
                "approved_at": approved_at,
                "created_at": now - timedelta(days=10-i),
                "updated_at": now - timedelta(days=10-i)
            }
            store[_EXPENSES_COLLECTION][exp_id] = expense
            
            # Add sample receipt for each expense
            if exp_data["status"] != "draft":
                receipt_id = str(uuid.uuid4())
                receipt = {
                    "id": receipt_id,
                    "expense_id": exp_id,
                    "filename": f"receipt_{i+1}.jpg",
                    "file_size": 1024 * (100 + i * 50),
                    "mime_type": "image/jpeg",
                    "s3_key": f"receipts/{receipt_id}/receipt_{i+1}.jpg",
                    "url": f"https://example-bucket.s3.amazonaws.com/receipts/{receipt_id}/receipt_{i+1}.jpg",
                    "thumbnail_url": f"https://example-bucket.s3.amazonaws.com/thumbnails/{receipt_id}/receipt_{i+1}.jpg",
                    "created_at": now - timedelta(days=10-i)
                }
                store[_RECEIPTS_COLLECTION][receipt_id] = receipt