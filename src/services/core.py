import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List, Dict
from fastapi import HTTPException

from src.schemas import (
    ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseResponse,
    ApprovalResponse, ProjectResponse, DashboardResponse, ReportResponse,
    CategoryBreakdown, CategoryTotal, StatusTotal
)

# Collection constants
EXPENSES_COLLECTION = "expenses"
APPROVALS_COLLECTION = "approvals"
PROJECTS_COLLECTION = "projects"
EMPLOYEES_COLLECTION = "employees"

# Current user simulation (in a real app, this would come from auth)
CURRENT_USER_ID = "current-user-id"

def _next_expense_number(store: dict[str, Any]) -> str:
    count = len(store[EXPENSES_COLLECTION])
    return f"EXP-{count + 1:03d}"

def create_expense(store: dict[str, Any], data: ExpenseCreateRequest) -> dict:
    # Validate project exists if provided
    if data.project_id:
        if data.project_id not in store[PROJECTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate expense date is not in future
    if data.expense_date > date.today():
        raise HTTPException(status_code=422, detail="Expense date cannot be in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "expense_number": _next_expense_number(store),
        "employee_id": CURRENT_USER_ID,
        "status": "draft",
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[EXPENSES_COLLECTION][record_id] = record
    return _expense_with_project_name(store, record)

def get_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense:
        return None
    return _expense_with_project_name(store, expense)

def get_expenses(store: dict[str, Any], status: str = None, category: str = None, 
                project_id: str = None, date_from: date = None, date_to: date = None,
                amount_min: float = None, amount_max: float = None, search: str = None,
                sort_by: str = "expense_date", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = [exp for exp in store[EXPENSES_COLLECTION].values() if exp.get("employee_id") == CURRENT_USER_ID]
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if date_from:
        items = [i for i in items if i.get("expense_date") and 
                date.fromisoformat(str(i["expense_date"])) >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("expense_date") and 
                date.fromisoformat(str(i["expense_date"])) <= date_to]
    
    if amount_min is not None:
        items = [i for i in items if i.get("amount", 0) >= amount_min]
    
    if amount_max is not None:
        items = [i for i in items if i.get("amount", 0) <= amount_max]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("description", "")).lower() or
                search_lower in str(i.get("merchant", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "expense_date":
        items.sort(key=lambda i: i.get("expense_date") or date.min, reverse=reverse)
    elif sort_by == "amount":
        items.sort(key=lambda i: i.get("amount") or 0, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add project names
    expenses_with_projects = [_expense_with_project_name(store, exp) for exp in paginated]
    
    return {
        "expenses": expenses_with_projects,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_expense(store: dict[str, Any], expense_id: str, data: ExpenseUpdateRequest) -> Optional[dict]:
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense or expense.get("employee_id") != CURRENT_USER_ID:
        return None
    
    if expense.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only update draft expenses")
    
    # Validate project exists if provided
    update_data = data.model_dump(exclude_unset=True)
    if "project_id" in update_data and update_data["project_id"]:
        if update_data["project_id"] not in store[PROJECTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate expense date is not in future
    if "expense_date" in update_data and update_data["expense_date"] > date.today():
        raise HTTPException(status_code=422, detail="Expense date cannot be in the future")
    
    for field, value in update_data.items():
        expense[field] = value
    expense["updated_at"] = datetime.utcnow()
    
    return _expense_with_project_name(store, expense)

def delete_expense(store: dict[str, Any], expense_id: str) -> bool:
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense or expense.get("employee_id") != CURRENT_USER_ID:
        return False
    
    if expense.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only delete draft expenses")
    
    # Delete associated approvals
    for approval_id in list(store[APPROVALS_COLLECTION].keys()):
        approval = store[APPROVALS_COLLECTION][approval_id]
        if approval.get("expense_id") == expense_id:
            del store[APPROVALS_COLLECTION][approval_id]
    
    del store[EXPENSES_COLLECTION][expense_id]
    return True

def submit_expense(store: dict[str, Any], expense_id: str) -> Optional[dict]:
    expense = store[EXPENSES_COLLECTION].get(expense_id)
    if not expense or expense.get("employee_id") != CURRENT_USER_ID:
        return None
    
    if expense.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only submit draft expenses")
    
    # Validate required fields
    if not all([expense.get("description"), expense.get("amount"), 
                expense.get("expense_date"), expense.get("category")]):
        raise HTTPException(status_code=422, detail="Missing required fields for submission")
    
    # Auto-approve for amounts < $100
    if expense.get("amount", 0) < 100:
        expense["status"] = "approved"
    else:
        expense["status"] = "submitted"
        # Create approval record
        _create_approval(store, expense_id, _get_manager_id(store))
    
    expense["updated_at"] = datetime.utcnow()
    return _expense_with_project_name(store, expense)

def get_pending_approvals(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    # Get approvals where current user is the approver and status is pending
    items = [approval for approval in store[APPROVALS_COLLECTION].values() 
             if approval.get("approver_id") == CURRENT_USER_ID and approval.get("status") == "pending"]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with expense and approver details
    enriched = []
    for approval in paginated:
        approval_dict = dict(approval)
        
        # Add expense details
        expense = store[EXPENSES_COLLECTION].get(approval["expense_id"])
        if expense:
            approval_dict["expense"] = _expense_with_project_name(store, expense)
        
        # Add approver name
        approver = store[EMPLOYEES_COLLECTION].get(approval["approver_id"])
        if approver:
            approval_dict["approver_name"] = f"{approver.get('first_name', '')} {approver.get('last_name', '')}"
        
        enriched.append(approval_dict)
    
    return {
        "approvals": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def approve_expense(store: dict[str, Any], approval_id: str, comment: str = None) -> Optional[dict]:
    approval = store[APPROVALS_COLLECTION].get(approval_id)
    if not approval or approval.get("approver_id") != CURRENT_USER_ID:
        return None
    
    if approval.get("status") != "pending":
        raise HTTPException(status_code=422, detail="Approval is not pending")
    
    # Update approval
    approval["status"] = "approved"
    approval["comment"] = comment
    approval["approved_at"] = datetime.utcnow()
    
    # Update expense status
    expense = store[EXPENSES_COLLECTION].get(approval["expense_id"])
    if expense:
        expense["status"] = "approved"
        expense["updated_at"] = datetime.utcnow()
    
    # Add expense and approver details
    approval_dict = dict(approval)
    if expense:
        approval_dict["expense"] = _expense_with_project_name(store, expense)
    
    approver = store[EMPLOYEES_COLLECTION].get(approval["approver_id"])
    if approver:
        approval_dict["approver_name"] = f"{approver.get('first_name', '')} {approver.get('last_name', '')}"
    
    return approval_dict

def reject_expense(store: dict[str, Any], approval_id: str, reason: str) -> Optional[dict]:
    approval = store[APPROVALS_COLLECTION].get(approval_id)
    if not approval or approval.get("approver_id") != CURRENT_USER_ID:
        return None
    
    if approval.get("status") != "pending":
        raise HTTPException(status_code=422, detail="Approval is not pending")
    
    # Update approval
    approval["status"] = "rejected"
    approval["comment"] = reason
    approval["approved_at"] = datetime.utcnow()
    
    # Update expense status
    expense = store[EXPENSES_COLLECTION].get(approval["expense_id"])
    if expense:
        expense["status"] = "rejected"
        expense["updated_at"] = datetime.utcnow()
    
    # Add expense and approver details
    approval_dict = dict(approval)
    if expense:
        approval_dict["expense"] = _expense_with_project_name(store, expense)
    
    approver = store[EMPLOYEES_COLLECTION].get(approval["approver_id"])
    if approver:
        approval_dict["approver_name"] = f"{approver.get('first_name', '')} {approver.get('last_name', '')}"
    
    return approval_dict

def get_projects(store: dict[str, Any]) -> List[dict]:
    projects = [proj for proj in store[PROJECTS_COLLECTION].values() 
                if proj.get("status") == "active"]
    
    # Calculate spent amount for each project
    enriched_projects = []
    for project in projects:
        project_dict = dict(project)
        
        # Calculate spent amount from approved expenses
        spent = sum(
            exp.get("amount", 0) for exp in store[EXPENSES_COLLECTION].values()
            if exp.get("project_id") == project["id"] and exp.get("status") == "approved"
        )
        project_dict["spent"] = spent
        enriched_projects.append(project_dict)
    
    # Sort by name
    enriched_projects.sort(key=lambda p: p.get("name", ""))
    return enriched_projects

def get_dashboard_data(store: dict[str, Any]) -> dict:
    # Get current user's expenses
    user_expenses = [exp for exp in store[EXPENSES_COLLECTION].values() 
                    if exp.get("employee_id") == CURRENT_USER_ID]
    
    # Calculate totals
    total_expenses = sum(exp.get("amount", 0) for exp in user_expenses)
    pending_amount = sum(exp.get("amount", 0) for exp in user_expenses if exp.get("status") == "submitted")
    approved_amount = sum(exp.get("amount", 0) for exp in user_expenses if exp.get("status") == "approved")
    reimbursed_amount = sum(exp.get("amount", 0) for exp in user_expenses if exp.get("status") == "reimbursed")
    
    # Calculate counts
    draft_count = len([exp for exp in user_expenses if exp.get("status") == "draft"])
    pending_approval_count = len([exp for exp in user_expenses if exp.get("status") == "submitted"])
    
    # Get recent expenses (last 5)
    recent_expenses = sorted(user_expenses, key=lambda e: e.get("created_at") or datetime.min, reverse=True)[:5]
    recent_with_projects = [_expense_with_project_name(store, exp) for exp in recent_expenses]
    
    # Category breakdown
    category_breakdown = {}
    for exp in user_expenses:
        category = exp.get("category", "other")
        amount = exp.get("amount", 0)
        if category in category_breakdown:
            category_breakdown[category]["amount"] += amount
            category_breakdown[category]["count"] += 1
        else:
            category_breakdown[category] = {"amount": amount, "count": 1}
    
    category_list = [
        {"category": cat, "amount": data["amount"], "count": data["count"]}
        for cat, data in category_breakdown.items()
    ]
    
    return {
        "total_expenses": total_expenses,
        "pending_amount": pending_amount,
        "approved_amount": approved_amount,
        "reimbursed_amount": reimbursed_amount,
        "draft_count": draft_count,
        "pending_approval_count": pending_approval_count,
        "recent_expenses": recent_with_projects,
        "category_breakdown": category_list
    }

def get_personal_report(store: dict[str, Any], start_date: date = None, 
                       end_date: date = None, category: str = None) -> dict:
    # Get current user's expenses
    expenses = [exp for exp in store[EXPENSES_COLLECTION].values() 
               if exp.get("employee_id") == CURRENT_USER_ID]
    
    # Apply filters
    if start_date:
        expenses = [exp for exp in expenses if exp.get("expense_date") and 
                   date.fromisoformat(str(exp["expense_date"])) >= start_date]
    
    if end_date:
        expenses = [exp for exp in expenses if exp.get("expense_date") and 
                   date.fromisoformat(str(exp["expense_date"])) <= end_date]
    
    if category:
        expenses = [exp for exp in expenses if exp.get("category") == category]
    
    # Add project names
    expenses_with_projects = [_expense_with_project_name(store, exp) for exp in expenses]
    
    # Calculate totals
    total_amount = sum(exp.get("amount", 0) for exp in expenses)
    total_count = len(expenses)
    
    # Category totals
    category_totals = {}
    for exp in expenses:
        cat = exp.get("category", "other")
        amount = exp.get("amount", 0)
        if cat in category_totals:
            category_totals[cat]["amount"] += amount
            category_totals[cat]["count"] += 1
        else:
            category_totals[cat] = {"amount": amount, "count": 1}
    
    category_list = [
        {"category": cat, "amount": data["amount"], "count": data["count"]}
        for cat, data in category_totals.items()
    ]
    
    # Status totals
    status_totals = {}
    for exp in expenses:
        status = exp.get("status", "draft")
        amount = exp.get("amount", 0)
        if status in status_totals:
            status_totals[status]["amount"] += amount
            status_totals[status]["count"] += 1
        else:
            status_totals[status] = {"amount": amount, "count": 1}
    
    status_list = [
        {"status": status, "amount": data["amount"], "count": data["count"]}
        for status, data in status_totals.items()
    ]
    
    return {
        "expenses": expenses_with_projects,
        "total_amount": total_amount,
        "total_count": total_count,
        "category_totals": category_list,
        "status_totals": status_list
    }

# Helper functions
def _expense_with_project_name(store: dict[str, Any], expense: dict) -> dict:
    expense_dict = dict(expense)
    if expense.get("project_id"):
        project = store[PROJECTS_COLLECTION].get(expense["project_id"])
        if project:
            expense_dict["project_name"] = project.get("name")
    return expense_dict

def _create_approval(store: dict[str, Any], expense_id: str, approver_id: str) -> dict:
    approval_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    approval = {
        "id": approval_id,
        "expense_id": expense_id,
        "approver_id": approver_id,
        "status": "pending",
        "comment": None,
        "approved_at": None,
        "created_at": now
    }
    
    store[APPROVALS_COLLECTION][approval_id] = approval
    return approval

def _get_manager_id(store: dict[str, Any]) -> str:
    # In a real app, this would lookup the current user's manager
    # For demo purposes, return a fixed manager ID
    return "manager-user-id"

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed employees
    if not store[EMPLOYEES_COLLECTION]:
        employees = [
            {
                "id": CURRENT_USER_ID,
                "email": "john.doe@company.com",
                "first_name": "John",
                "last_name": "Doe",
                "role": "employee",
                "manager_id": "manager-user-id",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": "manager-user-id",
                "email": "jane.smith@company.com",
                "first_name": "Jane",
                "last_name": "Smith",
                "role": "manager",
                "manager_id": None,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": "finance-user-id",
                "email": "bob.wilson@company.com",
                "first_name": "Bob",
                "last_name": "Wilson",
                "role": "finance",
                "manager_id": None,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
        ]
        
        for emp in employees:
            store[EMPLOYEES_COLLECTION][emp["id"]] = emp
    
    # Seed projects
    if not store[PROJECTS_COLLECTION]:
        today = date.today()
        projects = [
            {
                "id": str(uuid.uuid4()),
                "name": "Website Redesign",
                "code": "WEB-2024",
                "status": "active",
                "budget": 50000.00,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Mobile App Development",
                "code": "MOB-2024",
                "status": "active",
                "budget": 75000.00,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Marketing Campaign Q1",
                "code": "MKT-Q1",
                "status": "active",
                "budget": 25000.00,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
        ]
        
        for proj in projects:
            store[PROJECTS_COLLECTION][proj["id"]] = proj
    
    # Seed expenses
    if not store[EXPENSES_COLLECTION]:
        project_ids = list(store[PROJECTS_COLLECTION].keys())
        today = date.today()
        
        expenses = [
            {
                "id": str(uuid.uuid4()),
                "expense_number": "EXP-001",
                "description": "Client lunch meeting",
                "amount": 85.50,
                "expense_date": today - timedelta(days=3),
                "category": "meals",
                "merchant": "Restaurant ABC",
                "status": "approved",
                "project_id": project_ids[0],
                "employee_id": CURRENT_USER_ID,
                "notes": "Discussed project requirements with client",
                "created_at": datetime.utcnow() - timedelta(days=3),
                "updated_at": datetime.utcnow() - timedelta(days=2)
            },
            {
                "id": str(uuid.uuid4()),
                "expense_number": "EXP-002",
                "description": "Flight to conference",
                "amount": 450.00,
                "expense_date": today - timedelta(days=7),
                "category": "travel",
                "merchant": "Airline XYZ",
                "status": "approved",
                "project_id": project_ids[1],
                "employee_id": CURRENT_USER_ID,
                "notes": "Technical conference attendance",
                "created_at": datetime.utcnow() - timedelta(days=7),
                "updated_at": datetime.utcnow() - timedelta(days=6)
            },
            {
                "id": str(uuid.uuid4()),
                "expense_number": "EXP-003",
                "description": "Office supplies",
                "amount": 32.75,
                "expense_date": today - timedelta(days=1),
                "category": "office_supplies",
                "merchant": "Office Depot",
                "status": "submitted",
                "project_id": None,
                "employee_id": CURRENT_USER_ID,
                "notes": "Notebooks and pens for team",
                "created_at": datetime.utcnow() - timedelta(days=1),
                "updated_at": datetime.utcnow() - timedelta(days=1)
            },
            {
                "id": str(uuid.uuid4()),
                "expense_number": "EXP-004",
                "description": "Hotel accommodation",
                "amount": 125.00,
                "expense_date": today - timedelta(days=5),
                "category": "lodging",
                "merchant": "Downtown Hotel",
                "status": "draft",
                "project_id": project_ids[2],
                "employee_id": CURRENT_USER_ID,
                "notes": "Business trip overnight stay",
                "created_at": datetime.utcnow() - timedelta(days=1),
                "updated_at": datetime.utcnow() - timedelta(days=1)
            }
        ]
        
        for exp in expenses:
            store[EXPENSES_COLLECTION][exp["id"]] = exp
        
        # Create approval for submitted expense
        submitted_expense = next((exp for exp in expenses if exp["status"] == "submitted"), None)
        if submitted_expense:
            _create_approval(store, submitted_expense["id"], "manager-user-id")