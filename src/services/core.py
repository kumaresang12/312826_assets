import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple
from src.schemas import (
    ExpenseCategoryCreate, ExpenseCategoryUpdate,
    ExpenseClaimCreate, ExpenseClaimUpdate,
    ExpenseClaimLineCreate, ExpenseClaimLineUpdate,
    ApprovalDecision
)
from src.database import get_store


# Collection keys
EMPLOYEES = "employees"
EXPENSE_CATEGORIES = "expense_categories"
EXPENSE_CLAIMS = "expense_claims"
EXPENSE_CLAIM_LINES = "expense_claim_lines"
APPROVALS = "approvals"


def _get_employee_name(store: dict[str, Any], employee_id: str) -> str:
    emp = store[EMPLOYEES].get(employee_id)
    if emp:
        return f"{emp['first_name']} {emp['last_name']}"
    return ""


def _get_manager_name(store: dict[str, Any], manager_id: Optional[str]) -> Optional[str]:
    if not manager_id:
        return None
    return _get_employee_name(store, manager_id)


def _get_category_name(store: dict[str, Any], category_id: str) -> str:
    cat = store[EXPENSE_CATEGORIES].get(category_id)
    return cat["name"] if cat else ""


def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store[EXPENSE_CLAIMS])
    return f"EXP-{count + 1:04d}"


def _recalculate_claim_total(store: dict[str, Any], claim_id: str) -> None:
    lines = [l for l in store[EXPENSE_CLAIM_LINES].values() if l["expense_claim_id"] == claim_id]
    total = sum(l["amount"] for l in lines)
    if claim_id in store[EXPENSE_CLAIMS]:
        store[EXPENSE_CLAIMS][claim_id]["total_amount"] = total
        store[EXPENSE_CLAIMS][claim_id]["updated_at"] = datetime.utcnow()


def _get_line_count(store: dict[str, Any], claim_id: str) -> int:
    return len([l for l in store[EXPENSE_CLAIM_LINES].values() if l["expense_claim_id"] == claim_id])


def _is_overdue(due_date: datetime) -> bool:
    return due_date < datetime.utcnow()


def _build_employee_response(store: dict[str, Any], emp: dict) -> dict:
    return {
        **emp,
        "manager_name": _get_manager_name(store, emp.get("manager_id"))
    }


def _build_claim_response(store: dict[str, Any], claim: dict) -> dict:
    return {
        **claim,
        "employee_name": _get_employee_name(store, claim["employee_id"]),
        "line_count": _get_line_count(store, claim["id"])
    }


def _build_line_response(store: dict[str, Any], line: dict) -> dict:
    return {
        **line,
        "category_name": _get_category_name(store, line["category_id"])
    }


def _build_approval_response(store: dict[str, Any], approval: dict) -> dict:
    claim = store[EXPENSE_CLAIMS].get(approval["expense_claim_id"], {})
    approver = store[EMPLOYEES].get(approval["approver_id"], {})
    return {
        **approval,
        "claim_number": claim.get("claim_number", ""),
        "claimant_name": _get_employee_name(store, claim.get("employee_id", "")),
        "claim_description": claim.get("description", ""),
        "total_amount": claim.get("total_amount", 0),
        "currency": claim.get("currency", "USD"),
        "approver_name": f"{approver.get('first_name', '')} {approver.get('last_name', '')}".strip(),
        "is_overdue": approval["status"] == "PENDING" and _is_overdue(approval["due_date"])
    }


def _get_approval_history(store: dict[str, Any], claim_id: str) -> list:
    approvals = [a for a in store[APPROVALS].values() if a["expense_claim_id"] == claim_id]
    approvals.sort(key=lambda x: x["approval_level"])
    return [
        {
            "approver_name": _get_employee_name(store, a["approver_id"]),
            "approval_level": a["approval_level"],
            "status": a["status"],
            "decision_date": a.get("decision_date"),
            "comments": a.get("comments")
        }
        for a in approvals
    ]


# Employee Services
def get_employees(store: dict[str, Any], search: str = None, department: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EMPLOYEES].values())

    if search:
        search_lower = search.lower()
        items = [e for e in items if
                 search_lower in e.get("first_name", "").lower() or
                 search_lower in e.get("last_name", "").lower() or
                 search_lower in e.get("employee_number", "").lower()]

    if department:
        items = [e for e in items if e.get("department") == department]

    items.sort(key=lambda x: x.get("last_name", ""))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": [_build_employee_response(store, e) for e in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    emp = store[EMPLOYEES].get(employee_id)
    if not emp:
        return None
    return _build_employee_response(store, emp)


# Expense Category Services
def create_expense_category(store: dict[str, Any], data: ExpenseCategoryCreate) -> Optional[dict]:
    existing = [c for c in store[EXPENSE_CATEGORIES].values() if c["code"] == data.code]
    if existing:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[EXPENSE_CATEGORIES][record_id] = record
    return record


def get_expense_categories(store: dict[str, Any], is_active: bool = None,
                           page: int = 1, page_size: int = 50) -> dict:
    items = list(store[EXPENSE_CATEGORIES].values())

    if is_active is not None:
        items = [c for c in items if c.get("is_active") == is_active]

    items.sort(key=lambda x: x.get("name", ""))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_expense_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    return store[EXPENSE_CATEGORIES].get(category_id)


def update_expense_category(store: dict[str, Any], category_id: str, data: ExpenseCategoryUpdate) -> Optional[dict]:
    record = store[EXPENSE_CATEGORIES].get(category_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "code":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_expense_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[EXPENSE_CATEGORIES]:
        return False

    lines_using = [l for l in store[EXPENSE_CLAIM_LINES].values() if l["category_id"] == category_id]
    if lines_using:
        store[EXPENSE_CATEGORIES][category_id]["is_active"] = False
        store[EXPENSE_CATEGORIES][category_id]["updated_at"] = datetime.utcnow()
    else:
        del store[EXPENSE_CATEGORIES][category_id]
    return True


# Expense Claim Services
def create_expense_claim(store: dict[str, Any], data: ExpenseClaimCreate) -> Optional[dict]:
    if data.employee_id not in store[EMPLOYEES]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        "employee_id": data.employee_id,
        "description": data.description,
        "expense_date": data.expense_date,
        "business_purpose": data.business_purpose,
        "project_code": data.project_code,
        "total_amount": 0.0,
        "currency": "USD",
        "status": "DRAFT",
        "compliance_status": None,
        "compliance_notes": None,
        "submitted_at": None,
        "approved_at": None,
        "paid_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[EXPENSE_CLAIMS][record_id] = record
    return _build_claim_response(store, record)


def get_expense_claims(store: dict[str, Any], search: str = None, status: str = None,
                       employee_id: str = None, date_from: str = None, date_to: str = None,
                       sort_by: str = "created_at", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EXPENSE_CLAIMS].values())

    if search:
        search_lower = search.lower()
        items = [c for c in items if
                 search_lower in c.get("claim_number", "").lower() or
                 search_lower in c.get("description", "").lower()]

    if status:
        items = [c for c in items if c.get("status") == status]

    if employee_id:
        items = [c for c in items if c.get("employee_id") == employee_id]

    if date_from:
        try:
            df = date.fromisoformat(date_from)
            items = [c for c in items if c.get("expense_date") and c["expense_date"] >= df]
        except ValueError:
            pass

    if date_to:
        try:
            dt = date.fromisoformat(date_to)
            items = [c for c in items if c.get("expense_date") and c["expense_date"] <= dt]
        except ValueError:
            pass

    reverse = (order == "desc")
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": [_build_claim_response(store, c) for c in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_expense_claim_detail(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store[EXPENSE_CLAIMS].get(claim_id)
    if not claim:
        return None

    employee = store[EMPLOYEES].get(claim["employee_id"], {})
    lines = [l for l in store[EXPENSE_CLAIM_LINES].values() if l["expense_claim_id"] == claim_id]

    return {
        **claim,
        "employee_name": _get_employee_name(store, claim["employee_id"]),
        "employee_email": employee.get("email", ""),
        "employee_department": employee.get("department", ""),
        "line_items": [_build_line_response(store, l) for l in lines],
        "approval_history": _get_approval_history(store, claim_id)
    }


def update_expense_claim(store: dict[str, Any], claim_id: str, data: ExpenseClaimUpdate) -> Tuple[Optional[dict], Optional[str]]:
    claim = store[EXPENSE_CLAIMS].get(claim_id)
    if not claim:
        return None, "not_found"

    if claim["status"] != "DRAFT":
        return None, "not_draft"

    for field, value in data.model_dump(exclude_unset=True).items():
        claim[field] = value
    claim["updated_at"] = datetime.utcnow()

    return _build_claim_response(store, claim), None


def delete_expense_claim(store: dict[str, Any], claim_id: str) -> Tuple[bool, Optional[str]]:
    claim = store[EXPENSE_CLAIMS].get(claim_id)
    if not claim:
        return False, "not_found"

    if claim["status"] != "DRAFT":
        return False, "not_draft"

    lines_to_delete = [l_id for l_id, l in store[EXPENSE_CLAIM_LINES].items() if l["expense_claim_id"] == claim_id]
    for l_id in lines_to_delete:
        del store[EXPENSE_CLAIM_LINES][l_id]

    del store[EXPENSE_CLAIMS][claim_id]
    return True, None


def submit_expense_claim(store: dict[str, Any], claim_id: str) -> Tuple[Optional[dict], Optional[str]]:
    claim = store[EXPENSE_CLAIMS].get(claim_id)
    if not claim:
        return None, "not_found"

    if claim["status"] != "DRAFT":
        return None, "not_draft"

    line_count = _get_line_count(store, claim_id)
    if line_count == 0:
        return None, "no_lines"

    now = datetime.utcnow()
    claim["status"] = "SUBMITTED"
    claim["submitted_at"] = now
    claim["updated_at"] = now

    employee = store[EMPLOYEES].get(claim["employee_id"])
    approver_id = employee.get("manager_id") if employee else None

    if approver_id and approver_id in store[EMPLOYEES]:
        approval_id = str(uuid.uuid4())
        due_date = now + timedelta(days=3)
        approval_record = {
            "id": approval_id,
            "expense_claim_id": claim_id,
            "approver_id": approver_id,
            "approval_level": 1,
            "status": "PENDING",
            "decision_date": None,
            "comments": None,
            "due_date": due_date,
            "created_at": now,
            "updated_at": now
        }
        store[APPROVALS][approval_id] = approval_record
        claim["status"] = "PENDING_APPROVAL"

    return _build_claim_response(store, claim), None


# Expense Claim Line Services
def create_expense_claim_line(store: dict[str, Any], data: ExpenseClaimLineCreate) -> Tuple[Optional[dict], Optional[str]]:
    claim = store[EXPENSE_CLAIMS].get(data.expense_claim_id)
    if not claim:
        return None, "claim_not_found"

    if claim["status"] != "DRAFT":
        return None, "not_draft"

    if data.category_id not in store[EXPENSE_CATEGORIES]:
        return None, "category_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "validation_status": "PENDING",
        "validation_notes": None,
        "created_at": now,
        "updated_at": now
    }
    store[EXPENSE_CLAIM_LINES][record_id] = record

    _recalculate_claim_total(store, data.expense_claim_id)

    return _build_line_response(store, record), None


def get_expense_claim_lines(store: dict[str, Any], expense_claim_id: str,
                            page: int = 1, page_size: int = 50) -> dict:
    items = [l for l in store[EXPENSE_CLAIM_LINES].values() if l["expense_claim_id"] == expense_claim_id]
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": [_build_line_response(store, l) for l in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_expense_claim_line(store: dict[str, Any], line_id: str) -> Optional[dict]:
    line = store[EXPENSE_CLAIM_LINES].get(line_id)
    if not line:
        return None
    return _build_line_response(store, line)


def update_expense_claim_line(store: dict[str, Any], line_id: str, data: ExpenseClaimLineUpdate) -> Tuple[Optional[dict], Optional[str]]:
    line = store[EXPENSE_CLAIM_LINES].get(line_id)
    if not line:
        return None, "not_found"

    claim = store[EXPENSE_CLAIMS].get(line["expense_claim_id"])
    if not claim or claim["status"] != "DRAFT":
        return None, "not_draft"

    update_data = data.model_dump(exclude_unset=True)
    if "category_id" in update_data and update_data["category_id"] not in store[EXPENSE_CATEGORIES]:
        return None, "category_not_found"

    for field, value in update_data.items():
        line[field] = value
    line["updated_at"] = datetime.utcnow()

    _recalculate_claim_total(store, line["expense_claim_id"])

    return _build_line_response(store, line), None


def delete_expense_claim_line(store: dict[str, Any], line_id: str) -> Tuple[bool, Optional[str]]:
    line = store[EXPENSE_CLAIM_LINES].get(line_id)
    if not line:
        return False, "not_found"

    claim = store[EXPENSE_CLAIMS].get(line["expense_claim_id"])
    if not claim or claim["status"] != "DRAFT":
        return False, "not_draft"

    claim_id = line["expense_claim_id"]
    del store[EXPENSE_CLAIM_LINES][line_id]

    _recalculate_claim_total(store, claim_id)

    return True, None


# Approval Services
def get_approvals(store: dict[str, Any], status: str = None, approver_id: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPROVALS].values())

    if status:
        items = [a for a in items if a.get("status") == status]

    if approver_id:
        items = [a for a in items if a.get("approver_id") == approver_id]

    reverse = (order == "desc")
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": [_build_approval_response(store, a) for a in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_approval_detail(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None

    claim = store[EXPENSE_CLAIMS].get(approval["expense_claim_id"], {})
    employee = store[EMPLOYEES].get(claim.get("employee_id", ""), {})
    approver = store[EMPLOYEES].get(approval["approver_id"], {})

    lines = [l for l in store[EXPENSE_CLAIM_LINES].values() if l["expense_claim_id"] == approval["expense_claim_id"]]

    previous = [a for a in store[APPROVALS].values()
                if a["expense_claim_id"] == approval["expense_claim_id"]
                and a["approval_level"] < approval["approval_level"]]
    previous.sort(key=lambda x: x["approval_level"])

    return {
        **approval,
        "claim_number": claim.get("claim_number", ""),
        "claimant_name": _get_employee_name(store, claim.get("employee_id", "")),
        "claimant_department": employee.get("department", ""),
        "claim_description": claim.get("description", ""),
        "business_purpose": claim.get("business_purpose"),
        "total_amount": claim.get("total_amount", 0),
        "currency": claim.get("currency", "USD"),
        "expense_date": claim.get("expense_date"),
        "line_items": [_build_line_response(store, l) for l in lines],
        "compliance_status": claim.get("compliance_status") or "PENDING",
        "compliance_notes": claim.get("compliance_notes"),
        "approver_name": f"{approver.get('first_name', '')} {approver.get('last_name', '')}".strip(),
        "is_overdue": approval["status"] == "PENDING" and _is_overdue(approval["due_date"]),
        "previous_approvals": [
            {
                "approver_name": _get_employee_name(store, a["approver_id"]),
                "approval_level": a["approval_level"],
                "status": a["status"],
                "decision_date": a.get("decision_date"),
                "comments": a.get("comments")
            }
            for a in previous
        ]
    }


def approve_claim(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Tuple[Optional[dict], Optional[str]]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None, "not_found"

    if approval["status"] != "PENDING":
        return None, "already_decided"

    now = datetime.utcnow()
    approval["status"] = "APPROVED"
    approval["decision_date"] = now
    approval["comments"] = data.comments
    approval["updated_at"] = now

    claim = store[EXPENSE_CLAIMS].get(approval["expense_claim_id"])
    if claim:
        claim["status"] = "APPROVED"
        claim["approved_at"] = now
        claim["updated_at"] = now

    return _build_approval_response(store, approval), None


def reject_claim(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Tuple[Optional[dict], Optional[str]]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None, "not_found"

    if approval["status"] != "PENDING":
        return None, "already_decided"

    now = datetime.utcnow()
    approval["status"] = "REJECTED"
    approval["decision_date"] = now
    approval["comments"] = data.comments
    approval["updated_at"] = now

    claim = store[EXPENSE_CLAIMS].get(approval["expense_claim_id"])
    if claim:
        claim["status"] = "REJECTED"
        claim["updated_at"] = now

    return _build_approval_response(store, approval), None


# Dashboard Services
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    claims = list(store[EXPENSE_CLAIMS].values())
    total_claims = len(claims)

    now = datetime.utcnow()
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    pending_claims = [c for c in claims if c["status"] == "PENDING_APPROVAL"]
    pending_approval_count = len(pending_claims)
    pending_approval_amount = sum(c["total_amount"] for c in pending_claims)

    approved_this_month = [c for c in claims
                          if c["status"] == "APPROVED"
                          and c.get("approved_at")
                          and c["approved_at"] >= current_month_start]
    approved_count = len(approved_this_month)
    approved_amount = sum(c["total_amount"] for c in approved_this_month)

    rejected_this_month = len([c for c in claims
                               if c["status"] == "REJECTED"
                               and c.get("updated_at")
                               and c["updated_at"] >= current_month_start])

    processing_count = len([c for c in claims if c["status"] == "PROCESSING"])

    paid_this_month = [c for c in claims
                       if c["status"] == "PAID"
                       and c.get("paid_at")
                       and c["paid_at"] >= current_month_start]
    paid_count = len(paid_this_month)
    paid_amount = sum(c["total_amount"] for c in paid_this_month)

    status_counts = {}
    for c in claims:
        status = c["status"]
        status_counts[status] = status_counts.get(status, 0) + 1

    claims_by_status = [{"status": s, "count": cnt} for s, cnt in status_counts.items()]

    recent = sorted(claims, key=lambda x: x.get("created_at") or "", reverse=True)[:5]

    return {
        "total_claims": total_claims,
        "pending_approval_count": pending_approval_count,
        "pending_approval_amount": pending_approval_amount,
        "approved_this_month": approved_count,
        "approved_amount_this_month": approved_amount,
        "rejected_this_month": rejected_this_month,
        "processing_count": processing_count,
        "paid_this_month": paid_count,
        "paid_amount_this_month": paid_amount,
        "claims_by_status": claims_by_status,
        "recent_claims": [_build_claim_response(store, c) for c in recent]
    }


def get_my_claims_summary(store: dict[str, Any], employee_id: str) -> dict:
    claims = [c for c in store[EXPENSE_CLAIMS].values() if c["employee_id"] == employee_id]

    draft_count = len([c for c in claims if c["status"] == "DRAFT"])
    submitted_count = len([c for c in claims if c["status"] == "SUBMITTED"])
    pending_count = len([c for c in claims if c["status"] == "PENDING_APPROVAL"])
    approved_count = len([c for c in claims if c["status"] == "APPROVED"])
    rejected_count = len([c for c in claims if c["status"] == "REJECTED"])
    paid_count = len([c for c in claims if c["status"] == "PAID"])

    pending_claims = [c for c in claims if c["status"] in ("DRAFT", "SUBMITTED", "PENDING_APPROVAL", "PROCESSING")]
    total_pending_amount = sum(c["total_amount"] for c in pending_claims)

    now = datetime.utcnow()
    year_start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    paid_this_year = [c for c in claims
                      if c["status"] == "PAID"
                      and c.get("paid_at")
                      and c["paid_at"] >= year_start]
    total_paid_this_year = sum(c["total_amount"] for c in paid_this_year)

    recent = sorted(claims, key=lambda x: x.get("created_at") or "", reverse=True)[:5]

    return {
        "draft_count": draft_count,
        "submitted_count": submitted_count,
        "pending_approval_count": pending_count,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "paid_count": paid_count,
        "total_pending_amount": total_pending_amount,
        "total_paid_this_year": total_paid_this_year,
        "recent_claims": [_build_claim_response(store, c) for c in recent]
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store[EMPLOYEES]:
        return

    now = datetime.utcnow()

    # Create employees
    manager_id = str(uuid.uuid4())
    store[EMPLOYEES][manager_id] = {
        "id": manager_id,
        "employee_number": "EMP-001",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.johnson@company.com",
        "department": "Finance",
        "manager_id": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    emp1_id = str(uuid.uuid4())
    store[EMPLOYEES][emp1_id] = {
        "id": emp1_id,
        "employee_number": "EMP-002",
        "first_name": "John",
        "last_name": "Smith",
        "email": "john.smith@company.com",
        "department": "Engineering",
        "manager_id": manager_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    emp2_id = str(uuid.uuid4())
    store[EMPLOYEES][emp2_id] = {
        "id": emp2_id,
        "employee_number": "EMP-003",
        "first_name": "Emily",
        "last_name": "Davis",
        "email": "emily.davis@company.com",
        "department": "Marketing",
        "manager_id": manager_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    emp3_id = str(uuid.uuid4())
    store[EMPLOYEES][emp3_id] = {
        "id": emp3_id,
        "employee_number": "EMP-004",
        "first_name": "Michael",
        "last_name": "Brown",
        "email": "michael.brown@company.com",
        "department": "Sales",
        "manager_id": manager_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    # Create expense categories
    cat_travel_id = str(uuid.uuid4())
    store[EXPENSE_CATEGORIES][cat_travel_id] = {
        "id": cat_travel_id,
        "name": "Travel",
        "code": "TRAVEL",
        "description": "Business travel expenses including flights, hotels, and ground transportation",
        "daily_limit": 500.00,
        "per_item_limit": 2000.00,
        "requires_receipt": True,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    cat_meals_id = str(uuid.uuid4())
    store[EXPENSE_CATEGORIES][cat_meals_id] = {
        "id": cat_meals_id,
        "name": "Meals & Entertainment",
        "code": "MEALS",
        "description": "Business meals and client entertainment",
        "daily_limit": 100.00,
        "per_item_limit": 200.00,
        "requires_receipt": True,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    cat_office_id = str(uuid.uuid4())
    store[EXPENSE_CATEGORIES][cat_office_id] = {
        "id": cat_office_id,
        "name": "Office Supplies",
        "code": "OFFICE",
        "description": "Office supplies and equipment",
        "daily_limit": None,
        "per_item_limit": 100.00,
        "requires_receipt": True,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    cat_training_id = str(uuid.uuid4())
    store[EXPENSE_CATEGORIES][cat_training_id] = {
        "id": cat_training_id,
        "name": "Training & Education",
        "code": "TRAINING",
        "description": "Professional development and training expenses",
        "daily_limit": None,
        "per_item_limit": 1000.00,
        "requires_receipt": True,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }

    # Create expense claims
    claim1_id = str(uuid.uuid4())
    store[EXPENSE_CLAIMS][claim1_id] = {
        "id": claim1_id,
        "claim_number": "EXP-0001",
        "employee_id": emp1_id,
        "description": "Client meeting in New York",
        "expense_date": date.today() - timedelta(days=5),
        "business_purpose": "Meeting with ABC Corp to discuss Q4 project requirements",
        "project_code": "PROJ-2024-001",
        "total_amount": 450.75,
        "currency": "USD",
        "status": "PENDING_APPROVAL",
        "compliance_status": "COMPLIANT",
        "compliance_notes": None,
        "submitted_at": now - timedelta(days=2),
        "approved_at": None,
        "paid_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2)
    }

    # Create lines for claim 1
    line1_id = str(uuid.uuid4())
    store[EXPENSE_CLAIM_LINES][line1_id] = {
        "id": line1_id,
        "expense_claim_id": claim1_id,
        "category_id": cat_travel_id,
        "description": "Round trip train ticket NYC",
        "amount": 250.00,
        "expense_date": date.today() - timedelta(days=5),
        "merchant_name": "Amtrak",
        "receipt_url": "https://receipts.example.com/r1.pdf",
        "vat_amount": None,
        "validation_status": "VALID",
        "validation_notes": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }

    line2_id = str(uuid.uuid4())
    store[EXPENSE_CLAIM_LINES][line2_id] = {
        "id": line2_id,
        "expense_claim_id": claim1_id,
        "category_id": cat_meals_id,
        "description": "Client lunch meeting",
        "amount": 125.75,
        "expense_date": date.today() - timedelta(days=5),
        "merchant_name": "The Capital Grille",
        "receipt_url": "https://receipts.example.com/r2.pdf",
        "vat_amount": 10.48,
        "validation_status": "VALID",
        "validation_notes": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }

    line3_id = str(uuid.uuid4())
    store[EXPENSE_CLAIM_LINES][line3_id] = {
        "id": line3_id,
        "expense_claim_id": claim1_id,
        "category_id": cat_travel_id,
        "description": "Taxi to client office",
        "amount": 75.00,
        "expense_date": date.today() - timedelta(days=5),
        "merchant_name": "NYC Taxi",
        "receipt_url": None,
        "vat_amount": None,
        "validation_status": "PENDING",
        "validation_notes": "Missing receipt",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }

    # Create approval for claim 1
    approval1_id = str(uuid.uuid4())
    store[APPROVALS][approval1_id] = {
        "id": approval1_id,
        "expense_claim_id": claim1_id,
        "approver_id": manager_id,
        "approval_level": 1,
        "status": "PENDING",
        "decision_date": None,
        "comments": None,
        "due_date": now + timedelta(days=1),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2)
    }

    # Create another claim (draft)
    claim2_id = str(uuid.uuid4())
    store[EXPENSE_CLAIMS][claim2_id] = {
        "id": claim2_id,
        "claim_number": "EXP-0002",
        "employee_id": emp2_id,
        "description": "Marketing conference expenses",
        "expense_date": date.today() - timedelta(days=10),
        "business_purpose": "Attended Digital Marketing Summit 2024",
        "project_code": "MKT-2024-Q4",
        "total_amount": 850.00,
        "currency": "USD",
        "status": "DRAFT",
        "compliance_status": None,
        "compliance_notes": None,
        "submitted_at": None,
        "approved_at": None,
        "paid_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }

    line4_id = str(uuid.uuid4())
    store[EXPENSE_CLAIM_LINES][line4_id] = {
        "id": line4_id,
        "expense_claim_id": claim2_id,
        "category_id": cat_training_id,
        "description": "Conference registration fee",
        "amount": 599.00,
        "expense_date": date.today() - timedelta(days=10),
        "merchant_name": "Digital Marketing Summit",
        "receipt_url": "https://receipts.example.com/r3.pdf",
        "vat_amount": 49.92,
        "validation_status": "PENDING",
        "validation_notes": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }

    line5_id = str(uuid.uuid4())
    store[EXPENSE_CLAIM_LINES][line5_id] = {
        "id": line5_id,
        "expense_claim_id": claim2_id,
        "category_id": cat_meals_id,
        "description": "Networking dinner",
        "amount": 251.00,
        "expense_date": date.today() - timedelta(days=10),
        "merchant_name": "Restaurant 360",
        "receipt_url": "https://receipts.example.com/r4.pdf",
        "vat_amount": 20.92,
        "validation_status": "PENDING",
        "validation_notes": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }

    # Create approved and paid claim
    claim3_id = str(uuid.uuid4())
    store[EXPENSE_CLAIMS][claim3_id] = {
        "id": claim3_id,
        "claim_number": "EXP-0003",
        "employee_id": emp3_id,
        "description": "Sales team offsite supplies",
        "expense_date": date.today() - timedelta(days=20),
        "business_purpose": "Supplies for quarterly sales team offsite",
        "project_code": "SALES-Q4",
        "total_amount": 175.50,
        "currency": "USD",
        "status": "PAID",
        "compliance_status": "COMPLIANT",
        "compliance_notes": None,
        "submitted_at": now - timedelta(days=18),
        "approved_at": now - timedelta(days=15),
        "paid_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=10)
    }

    line6_id = str(uuid.uuid4())
    store[EXPENSE_CLAIM_LINES][line6_id] = {
        "id": line6_id,
        "expense_claim_id": claim3_id,
        "category_id": cat_office_id,
        "description": "Presentation materials",
        "amount": 85.50,
        "expense_date": date.today() - timedelta(days=20),
        "merchant_name": "Office Depot",
        "receipt_url": "https://receipts.example.com/r5.pdf",
        "vat_amount": 7.12,
        "validation_status": "VALID",
        "validation_notes": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20)
    }

    line7_id = str(uuid.uuid4())
    store[EXPENSE_CLAIM_LINES][line7_id] = {
        "id": line7_id,
        "expense_claim_id": claim3_id,
        "category_id": cat_office_id,
        "description": "Name badges and lanyards",
        "amount": 90.00,
        "expense_date": date.today() - timedelta(days=20),
        "merchant_name": "Staples",
        "receipt_url": "https://receipts.example.com/r6.pdf",
        "vat_amount": 7.50,
        "validation_status": "VALID",
        "validation_notes": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20)
    }

    # Create completed approval for claim 3
    approval2_id = str(uuid.uuid4())
    store[APPROVALS][approval2_id] = {
        "id": approval2_id,
        "expense_claim_id": claim3_id,
        "approver_id": manager_id,
        "approval_level": 1,
        "status": "APPROVED",
        "decision_date": now - timedelta(days=15),
        "comments": "Approved - all receipts in order",
        "due_date": now - timedelta(days=15),
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=15)
    }