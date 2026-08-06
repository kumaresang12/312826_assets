import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    EmployeeCreate, EmployeeUpdate,
    ProjectCreate, ProjectUpdate,
    PolicyRuleCreate, PolicyRuleUpdate,
    ClaimCreate, ClaimUpdate
)
from src.database import get_store


# Claim number counter
_claim_counter = 0


def _next_claim_number(store: dict[str, Any]) -> str:
    global _claim_counter
    _claim_counter = max(_claim_counter, len(store.get("claims", {})))
    _claim_counter += 1
    return f"EXP-{_claim_counter:06d}"


def _get_employee_name(store: dict[str, Any], employee_id: Optional[str]) -> Optional[str]:
    if not employee_id:
        return None
    emp = store["employees"].get(employee_id)
    if emp:
        return f"{emp['first_name']} {emp['last_name']}"
    return None


def _get_project_info(store: dict[str, Any], project_id: Optional[str]) -> tuple:
    if not project_id:
        return None, None
    proj = store["projects"].get(project_id)
    if proj:
        return proj["code"], proj["name"]
    return None, None


def _compute_total_expenses(store: dict[str, Any], project_id: str) -> float:
    total = 0.0
    for claim in store["claims"].values():
        if claim.get("project_id") == project_id and claim.get("status") in ["approved", "processing", "reimbursed"]:
            total += claim.get("amount", 0)
    return total


def _enrich_employee(store: dict[str, Any], emp: dict) -> dict:
    result = dict(emp)
    result["full_name"] = f"{emp['first_name']} {emp['last_name']}"
    result["manager_name"] = _get_employee_name(store, emp.get("manager_id"))
    return result


def _enrich_project(store: dict[str, Any], proj: dict) -> dict:
    result = dict(proj)
    result["primary_approver_name"] = _get_employee_name(store, proj.get("primary_approver_id")) or ""
    result["backup_approver_name"] = _get_employee_name(store, proj.get("backup_approver_id"))
    result["total_expenses"] = _compute_total_expenses(store, proj["id"])
    return result


def _enrich_claim(store: dict[str, Any], claim: dict) -> dict:
    result = dict(claim)
    result["employee_name"] = _get_employee_name(store, claim.get("employee_id")) or ""
    project_code, project_name = _get_project_info(store, claim.get("project_id"))
    result["project_code"] = project_code
    result["project_name"] = project_name
    result["approver_name"] = _get_employee_name(store, claim.get("approver_id"))
    return result


def _enrich_audit_entry(store: dict[str, Any], entry: dict) -> dict:
    result = dict(entry)
    result["performed_by_name"] = _get_employee_name(store, entry.get("performed_by_id")) or "System"
    return result


def _create_audit_entry(
    store: dict[str, Any],
    claim_id: str,
    action: str,
    old_status: Optional[str],
    new_status: Optional[str],
    performed_by_id: str,
    details: Optional[str] = None
) -> dict:
    entry_id = str(uuid.uuid4())
    now = datetime.utcnow()
    entry = {
        "id": entry_id,
        "claim_id": claim_id,
        "action": action,
        "old_status": old_status,
        "new_status": new_status,
        "performed_by_id": performed_by_id,
        "details": details,
        "created_at": now
    }
    store["audit_entries"][entry_id] = entry
    return entry


# Employee CRUD
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    # Check email uniqueness
    for emp in store["employees"].values():
        if emp["email"].lower() == data.email.lower():
            return {"error": "email_exists"}
    
    # Check manager exists if provided
    if data.manager_id and data.manager_id not in store["employees"]:
        return {"error": "manager_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store["employees"][record_id] = record
    return _enrich_employee(store, record)


def get_employees(
    store: dict[str, Any],
    search: Optional[str] = None,
    department: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["employees"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower()
        )]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_employee(store, e) for e in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    emp = store["employees"].get(employee_id)
    if emp:
        return _enrich_employee(store, emp)
    return None


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    record = store["employees"].get(employee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if updating
    if "email" in update_data:
        for emp in store["employees"].values():
            if emp["id"] != employee_id and emp["email"].lower() == update_data["email"].lower():
                return {"error": "email_exists"}
    
    # Check manager exists if updating
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store["employees"]:
            return {"error": "manager_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_employee(store, record)


def delete_employee(store: dict[str, Any], employee_id: str) -> Optional[bool]:
    if employee_id not in store["employees"]:
        return None
    
    # Check for non-reimbursed claims
    for claim in store["claims"].values():
        if claim.get("employee_id") == employee_id and claim.get("status") != "reimbursed":
            return False
    
    # Check if assigned as approver
    for project in store["projects"].values():
        if project.get("primary_approver_id") == employee_id or project.get("backup_approver_id") == employee_id:
            return False
    
    # Soft delete
    store["employees"][employee_id]["is_active"] = False
    store["employees"][employee_id]["updated_at"] = datetime.utcnow()
    return True


# Project CRUD
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    # Check code uniqueness
    for proj in store["projects"].values():
        if proj["code"].lower() == data.code.lower():
            return {"error": "code_exists"}
    
    # Check primary approver exists
    if data.primary_approver_id not in store["employees"]:
        return {"error": "primary_approver_not_found"}
    
    # Check backup approver exists if provided
    if data.backup_approver_id and data.backup_approver_id not in store["employees"]:
        return {"error": "backup_approver_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("code", "").lower() or
            search_lower in i.get("name", "").lower() or
            search_lower in str(i.get("client_name", "")).lower()
        )]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_project(store, p) for p in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    proj = store["projects"].get(project_id)
    if proj:
        return _enrich_project(store, proj)
    return None


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check approvers exist
    if "primary_approver_id" in update_data and update_data["primary_approver_id"]:
        if update_data["primary_approver_id"] not in store["employees"]:
            return {"error": "primary_approver_not_found"}
    
    if "backup_approver_id" in update_data and update_data["backup_approver_id"]:
        if update_data["backup_approver_id"] not in store["employees"]:
            return {"error": "backup_approver_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> Optional[bool]:
    if project_id not in store["projects"]:
        return None
    
    # Check for associated claims
    for claim in store["claims"].values():
        if claim.get("project_id") == project_id:
            return False
    
    del store["projects"][project_id]
    return True


# Policy Rule CRUD
def create_policy_rule(store: dict[str, Any], data: PolicyRuleCreate) -> dict:
    # Check code uniqueness
    for rule in store["policy_rules"].values():
        if rule["code"].lower() == data.code.lower():
            return {"error": "code_exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store["policy_rules"][record_id] = record
    return record


def get_policy_rules(
    store: dict[str, Any],
    category: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["policy_rules"].values())
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort by priority ascending
    items.sort(key=lambda i: i.get("priority", 50))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_policy_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["policy_rules"].get(rule_id)


def update_policy_rule(store: dict[str, Any], rule_id: str, data: PolicyRuleUpdate) -> Optional[dict]:
    record = store["policy_rules"].get(rule_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policy_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store["policy_rules"]:
        return False
    del store["policy_rules"][rule_id]
    return True


# Claim CRUD
def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Check employee exists
    if data.employee_id not in store["employees"]:
        return {"error": "employee_not_found"}
    
    # Check project exists if provided
    if data.project_id and data.project_id not in store["projects"]:
        return {"error": "project_not_found"}
    
    # Validate expense date not in future
    if data.expense_date > date.today():
        return {"error": "future_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    claim_number = _next_claim_number(store)
    
    record = {
        "id": record_id,
        "claim_number": claim_number,
        **data.model_dump(),
        "status": "draft",
        "policy_violations": [],
        "approver_id": None,
        "approval_comments": None,
        "rejection_reason": None,
        "payment_method": None,
        "payment_reference": None,
        "reimbursed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["claims"][record_id] = record
    
    # Create audit entry
    _create_audit_entry(
        store, record_id, "created", None, "draft",
        data.employee_id, "Claim created"
    )
    
    return _enrich_claim(store, record)


def get_claims(
    store: dict[str, Any],
    status: Optional[str] = None,
    employee_id: Optional[str] = None,
    project_code: Optional[str] = None,
    category: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["claims"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if project_code:
        project_ids = [p["id"] for p in store["projects"].values() if p.get("code") == project_code]
        items = [i for i in items if i.get("project_id") in project_ids]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if date_from:
        items = [i for i in items if i.get("expense_date") and i["expense_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("expense_date") and i["expense_date"] <= date_to]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "amount":
        items.sort(key=lambda i: i.get("amount", 0), reverse=reverse)
    elif sort_by == "expense_date":
        items.sort(key=lambda i: i.get("expense_date") or date.min, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_claim(store, c) for c in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if claim:
        return _enrich_claim(store, claim)
    return None


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "not_draft"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check project exists if updating
    if "project_id" in update_data and update_data["project_id"]:
        if update_data["project_id"] not in store["projects"]:
            return {"error": "project_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, record)


def delete_claim(store: dict[str, Any], claim_id: str) -> Optional[bool]:
    if claim_id not in store["claims"]:
        return None
    
    if store["claims"][claim_id]["status"] != "draft":
        return False
    
    del store["claims"][claim_id]
    return True


def _validate_policy(store: dict[str, Any], claim: dict) -> tuple:
    """Validate claim against policy rules. Returns (violations list, auto_reject boolean)."""
    violations = []
    auto_reject = False
    
    # Get active rules sorted by priority
    rules = [r for r in store["policy_rules"].values() if r.get("is_active", True)]
    rules.sort(key=lambda r: r.get("priority", 50))
    
    claim_category = claim.get("category")
    claim_amount = claim.get("amount", 0)
    expense_date = claim.get("expense_date")
    receipt_url = claim.get("receipt_url")
    justification = claim.get("justification")
    mileage_miles = claim.get("mileage_miles")
    
    for rule in rules:
        rule_category = rule.get("category")
        if rule_category != "all" and rule_category != claim_category:
            continue
        
        rule_type = rule.get("rule_type")
        threshold = rule.get("threshold_value", 0)
        action = rule.get("action")
        
        triggered = False
        
        if rule_type == "amount_threshold":
            if claim_amount > threshold:
                triggered = True
                violations.append(f"Amount ${claim_amount:.2f} exceeds threshold ${threshold:.2f} ({rule['name']})")
        
        elif rule_type == "receipt_required":
            if not receipt_url:
                triggered = True
                violations.append(f"Receipt required for {claim_category} expenses ({rule['name']})")
        
        elif rule_type == "age_limit":
            if expense_date:
                days_old = (date.today() - expense_date).days
                if days_old > threshold:
                    triggered = True
                    violations.append(f"Expense is {days_old} days old, exceeds {int(threshold)} day limit ({rule['name']})")
        
        elif rule_type == "justification_required":
            needs_justification = False
            if claim_amount > threshold:
                needs_justification = True
            if mileage_miles and mileage_miles > threshold:
                needs_justification = True
            if needs_justification and not justification:
                triggered = True
                violations.append(f"Justification required for this expense ({rule['name']})")
        
        if triggered and action == "auto_reject":
            auto_reject = True
    
    return violations, auto_reject


def _determine_approver(store: dict[str, Any], claim: dict) -> Optional[str]:
    """Determine the approver for a claim based on project routing."""
    project_id = claim.get("project_id")
    
    if project_id:
        project = store["projects"].get(project_id)
        if project:
            # Check primary approver is active
            primary_id = project.get("primary_approver_id")
            if primary_id:
                primary = store["employees"].get(primary_id)
                if primary and primary.get("is_active", True):
                    return primary_id
            
            # Fallback to backup approver
            backup_id = project.get("backup_approver_id")
            if backup_id:
                backup = store["employees"].get(backup_id)
                if backup and backup.get("is_active", True):
                    return backup_id
    
    # Fallback: find employee's manager
    employee_id = claim.get("employee_id")
    if employee_id:
        employee = store["employees"].get(employee_id)
        if employee and employee.get("manager_id"):
            manager = store["employees"].get(employee["manager_id"])
            if manager and manager.get("is_active", True):
                return employee["manager_id"]
    
    # Last fallback: any active approver
    for emp in store["employees"].values():
        if emp.get("is_approver", False) and emp.get("is_active", True):
            return emp["id"]
    
    return None


def submit_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "not_draft"}
    
    old_status = record["status"]
    
    # Run policy validation
    violations, auto_reject = _validate_policy(store, record)
    record["policy_violations"] = violations
    
    if auto_reject:
        record["status"] = "rejected"
        record["rejection_reason"] = "Auto-rejected due to policy violation: " + "; ".join(violations)
        new_status = "rejected"
    else:
        record["status"] = "submitted"
        # Transition to under_review and assign approver
        approver_id = _determine_approver(store, record)
        if approver_id:
            record["approver_id"] = approver_id
            record["status"] = "under_review"
            new_status = "under_review"
        else:
            new_status = "submitted"
    
    record["updated_at"] = datetime.utcnow()
    
    # Create audit entry
    _create_audit_entry(
        store, claim_id, "submitted", old_status, new_status,
        record["employee_id"],
        f"Policy violations: {', '.join(violations)}" if violations else None
    )
    
    return _enrich_claim(store, record)


def approve_claim(store: dict[str, Any], claim_id: str, comments: Optional[str]) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return {"error": "not_under_review"}
    
    old_status = record["status"]
    record["status"] = "approved"
    record["approval_comments"] = comments
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_entry(
        store, claim_id, "approved", old_status, "approved",
        record.get("approver_id") or record["employee_id"],
        comments
    )
    
    return _enrich_claim(store, record)


def reject_claim(store: dict[str, Any], claim_id: str, rejection_reason: str) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return {"error": "not_under_review"}
    
    old_status = record["status"]
    record["status"] = "rejected"
    record["rejection_reason"] = rejection_reason
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_entry(
        store, claim_id, "rejected", old_status, "rejected",
        record.get("approver_id") or record["employee_id"],
        rejection_reason
    )
    
    return _enrich_claim(store, record)


def process_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "approved":
        return {"error": "not_approved"}
    
    old_status = record["status"]
    record["status"] = "processing"
    record["updated_at"] = datetime.utcnow()
    
    # Find a finance user for the audit entry
    finance_user_id = record["employee_id"]
    for emp in store["employees"].values():
        if emp.get("is_finance", False) and emp.get("is_active", True):
            finance_user_id = emp["id"]
            break
    
    _create_audit_entry(
        store, claim_id, "processing", old_status, "processing",
        finance_user_id,
        "Claim marked for processing"
    )
    
    return _enrich_claim(store, record)


def reimburse_claim(
    store: dict[str, Any],
    claim_id: str,
    payment_method: str,
    payment_reference: str
) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "processing":
        return {"error": "not_processing"}
    
    old_status = record["status"]
    record["status"] = "reimbursed"
    record["payment_method"] = payment_method
    record["payment_reference"] = payment_reference
    record["reimbursed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    # Find a finance user for the audit entry
    finance_user_id = record["employee_id"]
    for emp in store["employees"].values():
        if emp.get("is_finance", False) and emp.get("is_active", True):
            finance_user_id = emp["id"]
            break
    
    _create_audit_entry(
        store, claim_id, "reimbursed", old_status, "reimbursed",
        finance_user_id,
        f"Payment: {payment_method} - {payment_reference}"
    )
    
    return _enrich_claim(store, record)


def get_claim_audit_trail(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    if claim_id not in store["claims"]:
        return None
    
    entries = [e for e in store["audit_entries"].values() if e.get("claim_id") == claim_id]
    entries.sort(key=lambda e: e.get("created_at") or datetime.min, reverse=True)
    
    return {
        "items": [_enrich_audit_entry(store, e) for e in entries]
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["employees"]:
        return
    
    # Create employees
    manager_id = str(uuid.uuid4())
    finance_id = str(uuid.uuid4())
    emp1_id = str(uuid.uuid4())
    emp2_id = str(uuid.uuid4())
    emp3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store["employees"][manager_id] = {
        "id": manager_id,
        "email": "sarah.johnson@company.com",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "department": "Engineering",
        "manager_id": None,
        "is_approver": True,
        "is_finance": False,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][finance_id] = {
        "id": finance_id,
        "email": "mike.chen@company.com",
        "first_name": "Mike",
        "last_name": "Chen",
        "department": "Finance",
        "manager_id": None,
        "is_approver": True,
        "is_finance": True,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][emp1_id] = {
        "id": emp1_id,
        "email": "alex.rivera@company.com",
        "first_name": "Alex",
        "last_name": "Rivera",
        "department": "Engineering",
        "manager_id": manager_id,
        "is_approver": False,
        "is_finance": False,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][emp2_id] = {
        "id": emp2_id,
        "email": "emma.wilson@company.com",
        "first_name": "Emma",
        "last_name": "Wilson",
        "department": "Sales",
        "manager_id": manager_id,
        "is_approver": False,
        "is_finance": False,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][emp3_id] = {
        "id": emp3_id,
        "email": "james.taylor@company.com",
        "first_name": "James",
        "last_name": "Taylor",
        "department": "Marketing",
        "manager_id": manager_id,
        "is_approver": False,
        "is_finance": False,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    # Create projects
    proj1_id = str(uuid.uuid4())
    proj2_id = str(uuid.uuid4())
    proj3_id = str(uuid.uuid4())
    
    store["projects"][proj1_id] = {
        "id": proj1_id,
        "code": "PROJ-001",
        "name": "Website Redesign",
        "client_name": "Acme Corporation",
        "primary_approver_id": manager_id,
        "backup_approver_id": finance_id,
        "budget": 50000.00,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][proj2_id] = {
        "id": proj2_id,
        "code": "PROJ-002",
        "name": "Mobile App Development",
        "client_name": "TechStart Inc",
        "primary_approver_id": manager_id,
        "backup_approver_id": None,
        "budget": 75000.00,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][proj3_id] = {
        "id": proj3_id,
        "code": "PROJ-003",
        "name": "Internal Training",
        "client_name": None,
        "primary_approver_id": finance_id,
        "backup_approver_id": manager_id,
        "budget": 10000.00,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    # Create policy rules
    rule1_id = str(uuid.uuid4())
    rule2_id = str(uuid.uuid4())
    rule3_id = str(uuid.uuid4())
    rule4_id = str(uuid.uuid4())
    
    store["policy_rules"][rule1_id] = {
        "id": rule1_id,
        "code": "POL-001",
        "name": "High Value Approval",
        "description": "Expenses over $500 require manager approval",
        "category": "all",
        "rule_type": "amount_threshold",
        "threshold_value": 500.00,
        "action": "require_approval",
        "priority": 10,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["policy_rules"][rule2_id] = {
        "id": rule2_id,
        "code": "POL-002",
        "name": "Receipt Required for Meals",
        "description": "All meal expenses require a receipt",
        "category": "meals",
        "rule_type": "receipt_required",
        "threshold_value": 0,
        "action": "auto_reject",
        "priority": 20,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["policy_rules"][rule3_id] = {
        "id": rule3_id,
        "code": "POL-003",
        "name": "Expense Age Limit",
        "description": "Expenses older than 60 days are auto-rejected",
        "category": "all",
        "rule_type": "age_limit",
        "threshold_value": 60,
        "action": "auto_reject",
        "priority": 5,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["policy_rules"][rule4_id] = {
        "id": rule4_id,
        "code": "POL-004",
        "name": "Mileage Justification",
        "description": "Mileage over 100 miles requires justification",
        "category": "mileage",
        "rule_type": "justification_required",
        "threshold_value": 100,
        "action": "flag_warning",
        "priority": 30,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    # Create sample claims
    global _claim_counter
    _claim_counter = 0
    
    claim1_id = str(uuid.uuid4())
    _claim_counter += 1
    store["claims"][claim1_id] = {
        "id": claim1_id,
        "claim_number": f"EXP-{_claim_counter:06d}",
        "employee_id": emp1_id,
        "project_id": proj1_id,
        "amount": 125.50,
        "category": "meals",
        "description": "Team lunch meeting with client",
        "expense_date": date.today() - timedelta(days=5),
        "receipt_url": "https://receipts.example.com/receipt1.pdf",
        "mileage_miles": None,
        "justification": None,
        "status": "draft",
        "policy_violations": [],
        "approver_id": None,
        "approval_comments": None,
        "rejection_reason": None,
        "payment_method": None,
        "payment_reference": None,
        "reimbursed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }
    
    claim2_id = str(uuid.uuid4())
    _claim_counter += 1
    store["claims"][claim2_id] = {
        "id": claim2_id,
        "claim_number": f"EXP-{_claim_counter:06d}",
        "employee_id": emp2_id,
        "project_id": proj2_id,
        "amount": 450.00,
        "category": "travel",
        "description": "Flight to client site",
        "expense_date": date.today() - timedelta(days=10),
        "receipt_url": "https://receipts.example.com/receipt2.pdf",
        "mileage_miles": None,
        "justification": None,
        "status": "under_review",
        "policy_violations": [],
        "approver_id": manager_id,
        "approval_comments": None,
        "rejection_reason": None,
        "payment_method": None,
        "payment_reference": None,
        "reimbursed_at": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=8)
    }
    
    claim3_id = str(uuid.uuid4())
    _claim_counter += 1
    store["claims"][claim3_id] = {
        "id": claim3_id,
        "claim_number": f"EXP-{_claim_counter:06d}",
        "employee_id": emp3_id,
        "project_id": proj3_id,
        "amount": 85.00,
        "category": "supplies",
        "description": "Office supplies for training materials",
        "expense_date": date.today() - timedelta(days=3),
        "receipt_url": "https://receipts.example.com/receipt3.pdf",
        "mileage_miles": None,
        "justification": None,
        "status": "approved",
        "policy_violations": [],
        "approver_id": finance_id,
        "approval_comments": "Approved for training budget",
        "rejection_reason": None,
        "payment_method": None,
        "payment_reference": None,
        "reimbursed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1)
    }
    
    claim4_id = str(uuid.uuid4())
    _claim_counter += 1
    store["claims"][claim4_id] = {
        "id": claim4_id,
        "claim_number": f"EXP-{_claim_counter:06d}",
        "employee_id": emp1_id,
        "project_id": proj1_id,
        "amount": 78.75,
        "category": "mileage",
        "description": "Client site visit",
        "expense_date": date.today() - timedelta(days=15),
        "receipt_url": None,
        "mileage_miles": 150,
        "justification": "Extended visit to multiple client locations for project requirements gathering",
        "status": "reimbursed",
        "policy_violations": [],
        "approver_id": manager_id,
        "approval_comments": "Approved",
        "rejection_reason": None,
        "payment_method": "direct_deposit",
        "payment_reference": "PAY-2024-001234",
        "reimbursed_at": now - timedelta(days=7),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=7)
    }
    
    # Create audit entries for the claims
    audit1_id = str(uuid.uuid4())
    store["audit_entries"][audit1_id] = {
        "id": audit1_id,
        "claim_id": claim1_id,
        "action": "created",
        "old_status": None,
        "new_status": "draft",
        "performed_by_id": emp1_id,
        "details": "Claim created",
        "created_at": now - timedelta(days=5)
    }
    
    audit2_id = str(uuid.uuid4())
    store["audit_entries"][audit2_id] = {
        "id": audit2_id,
        "claim_id": claim2_id,
        "action": "created",
        "old_status": None,
        "new_status": "draft",
        "performed_by_id": emp2_id,
        "details": "Claim created",
        "created_at": now - timedelta(days=10)
    }
    
    audit3_id = str(uuid.uuid4())
    store["audit_entries"][audit3_id] = {
        "id": audit3_id,
        "claim_id": claim2_id,
        "action": "submitted",
        "old_status": "draft",
        "new_status": "under_review",
        "performed_by_id": emp2_id,
        "details": None,
        "created_at": now - timedelta(days=8)
    }
    
    audit4_id = str(uuid.uuid4())
    store["audit_entries"][audit4_id] = {
        "id": audit4_id,
        "claim_id": claim3_id,
        "action": "approved",
        "old_status": "under_review",
        "new_status": "approved",
        "performed_by_id": finance_id,
        "details": "Approved for training budget",
        "created_at": now - timedelta(days=1)
    }
    
    audit5_id = str(uuid.uuid4())
    store["audit_entries"][audit5_id] = {
        "id": audit5_id,
        "claim_id": claim4_id,
        "action": "reimbursed",
        "old_status": "processing",
        "new_status": "reimbursed",
        "performed_by_id": finance_id,
        "details": "Payment: direct_deposit - PAY-2024-001234",
        "created_at": now - timedelta(days=7)
    }