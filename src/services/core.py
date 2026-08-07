"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    LeadCreateRequest, LeadUpdateRequest,
    SalesRepCreateRequest, SalesRepUpdateRequest,
    FollowUpTaskCreateRequest, FollowUpTaskUpdateRequest
)

_LEADS = "leads"
_SALES_REPS = "sales_reps"
_FOLLOW_UP_TASKS = "follow_up_tasks"


# Helper functions
def _next_lead_number(store: dict[str, Any]) -> str:
    """Generate the next lead number."""
    count = len(store[_LEADS])
    return f"LD-{count + 1:04d}"


def _calculate_priority(data: LeadCreateRequest) -> str:
    """Calculate lead priority based on business rules."""
    priority_level = 1  # 0=low, 1=medium, 2=high, 3=urgent
    
    # company_size > 500 → high
    if data.company_size and data.company_size > 500:
        priority_level = max(priority_level, 2)
    
    # source = referral → +1 priority level
    if data.source == "referral":
        priority_level = min(priority_level + 1, 3)
    
    # purchase_timeline = immediate → urgent
    if data.purchase_timeline == "immediate":
        priority_level = 3
    
    priority_map = {0: "low", 1: "medium", 2: "high", 3: "urgent"}
    return priority_map[priority_level]


def _get_active_leads_count(store: dict[str, Any], sales_rep_id: str) -> int:
    """Count active leads for a sales rep."""
    inactive_statuses = {"disqualified", "converted"}
    count = 0
    for lead in store[_LEADS].values():
        if lead.get("assigned_to_id") == sales_rep_id and lead.get("status") not in inactive_statuses:
            count += 1
    return count


def _get_sales_rep_name(store: dict[str, Any], sales_rep_id: Optional[str]) -> Optional[str]:
    """Get sales rep name by ID."""
    if not sales_rep_id:
        return None
    rep = store[_SALES_REPS].get(sales_rep_id)
    return rep.get("name") if rep else None


def _get_lead_name(store: dict[str, Any], lead_id: str) -> str:
    """Get lead full name by ID."""
    lead = store[_LEADS].get(lead_id)
    if lead:
        return f"{lead.get('first_name', '')} {lead.get('last_name', '')}".strip()
    return ""


def _is_task_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if task.get("status") != "pending":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
    return due_date < datetime.utcnow()


def _enrich_lead(store: dict[str, Any], lead: dict) -> dict:
    """Add computed fields to a lead."""
    enriched = lead.copy()
    enriched["assigned_to_name"] = _get_sales_rep_name(store, lead.get("assigned_to_id"))
    return enriched


def _enrich_sales_rep(store: dict[str, Any], rep: dict) -> dict:
    """Add computed fields to a sales rep."""
    enriched = rep.copy()
    enriched["active_leads_count"] = _get_active_leads_count(store, rep["id"])
    return enriched


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to a follow-up task."""
    enriched = task.copy()
    enriched["lead_name"] = _get_lead_name(store, task.get("lead_id", ""))
    enriched["assigned_to_name"] = _get_sales_rep_name(store, task.get("assigned_to_id"))
    enriched["is_overdue"] = _is_task_overdue(task)
    return enriched


# Lead CRUD
def create_lead(store: dict[str, Any], data: LeadCreateRequest) -> dict:
    """Create a new lead."""
    # Check for duplicate email
    for lead in store[_LEADS].values():
        if lead.get("email", "").lower() == data.email.lower():
            return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "lead_number": _next_lead_number(store),
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "company_name": data.company_name,
        "company_size": data.company_size,
        "phone": data.phone,
        "product_category": data.product_category,
        "budget_range": data.budget_range,
        "purchase_timeline": data.purchase_timeline,
        "source": data.source,
        "status": "new",
        "priority": _calculate_priority(data),
        "marketing_consent": data.marketing_consent,
        "notes": data.notes,
        "assigned_to_id": None,
        "assigned_to_name": None,
        "assigned_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_LEADS][record_id] = record
    return _enrich_lead(store, record)


def get_lead(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    """Get a lead by ID."""
    lead = store[_LEADS].get(lead_id)
    if not lead:
        return None
    return _enrich_lead(store, lead)


def list_leads(
    store: dict[str, Any],
    search: Optional[str] = None,
    product_category: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    created_from: Optional[date] = None,
    created_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List leads with filtering and pagination."""
    items = list(store[_LEADS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
            or search_lower in str(i.get("company_name", "")).lower()
        ]
    
    # Enum filters
    if product_category:
        items = [i for i in items if i.get("product_category") == product_category]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    
    # Date range filter
    if created_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= created_from]
    if created_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= created_to]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_lead(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_lead(store: dict[str, Any], lead_id: str, data: LeadUpdateRequest) -> Optional[dict]:
    """Update a lead."""
    record = store[_LEADS].get(lead_id)
    if not record:
        return None
    
    old_status = record.get("status")
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set assigned_at when status changes to "assigned"
    new_status = record.get("status")
    if new_status == "assigned" and old_status != "assigned" and record.get("assigned_at") is None:
        record["assigned_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_lead(store, record)


def delete_lead(store: dict[str, Any], lead_id: str) -> bool:
    """Delete a lead and cascade to follow-up tasks."""
    if lead_id not in store[_LEADS]:
        return False
    
    # Cascade delete follow-up tasks
    task_ids_to_delete = [
        task_id for task_id, task in store[_FOLLOW_UP_TASKS].items()
        if task.get("lead_id") == lead_id
    ]
    for task_id in task_ids_to_delete:
        del store[_FOLLOW_UP_TASKS][task_id]
    
    del store[_LEADS][lead_id]
    return True


def assign_lead(store: dict[str, Any], lead_id: str, sales_rep_id: str) -> dict:
    """Assign a lead to a sales rep."""
    lead = store[_LEADS].get(lead_id)
    if not lead:
        return {"error": True, "status_code": 404, "message": "Lead not found"}
    
    rep = store[_SALES_REPS].get(sales_rep_id)
    if not rep:
        return {"error": True, "status_code": 404, "message": "Sales rep not found"}
    
    if not rep.get("is_active", False):
        return {"error": True, "status_code": 422, "message": "Sales rep is inactive"}
    
    active_count = _get_active_leads_count(store, sales_rep_id)
    if active_count >= rep.get("max_active_leads", 20):
        return {"error": True, "status_code": 422, "message": "Sales rep at maximum capacity"}
    
    lead["assigned_to_id"] = sales_rep_id
    lead["assigned_at"] = datetime.utcnow()
    lead["status"] = "assigned"
    lead["updated_at"] = datetime.utcnow()
    
    return _enrich_lead(store, lead)


# Sales Rep CRUD
def create_sales_rep(store: dict[str, Any], data: SalesRepCreateRequest) -> dict:
    """Create a new sales rep."""
    # Check for duplicate email
    for rep in store[_SALES_REPS].values():
        if rep.get("email", "").lower() == data.email.lower():
            return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "team": data.team,
        "max_active_leads": data.max_active_leads,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_SALES_REPS][record_id] = record
    return _enrich_sales_rep(store, record)


def get_sales_rep(store: dict[str, Any], sales_rep_id: str) -> Optional[dict]:
    """Get a sales rep by ID."""
    rep = store[_SALES_REPS].get(sales_rep_id)
    if not rep:
        return None
    return _enrich_sales_rep(store, rep)


def list_sales_reps(
    store: dict[str, Any],
    search: Optional[str] = None,
    team: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List sales reps with filtering and pagination."""
    items = list(store[_SALES_REPS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Enum/boolean filters
    if team:
        items = [i for i in items if i.get("team") == team]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Enrich items for sorting
    enriched_items = [_enrich_sales_rep(store, i) for i in items]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    enriched_items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_sales_rep(store: dict[str, Any], sales_rep_id: str, data: SalesRepUpdateRequest) -> Optional[dict]:
    """Update a sales rep."""
    record = store[_SALES_REPS].get(sales_rep_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_sales_rep(store, record)


def delete_sales_rep(store: dict[str, Any], sales_rep_id: str) -> Any:
    """Delete a sales rep."""
    if sales_rep_id not in store[_SALES_REPS]:
        return {"error": True, "status_code": 404, "message": "Sales rep not found"}
    
    # Check for active leads
    active_count = _get_active_leads_count(store, sales_rep_id)
    if active_count > 0:
        return {"error": True, "status_code": 422, "message": "Cannot delete sales rep with active leads"}
    
    # Set assigned_to_id to NULL for historical records
    for lead in store[_LEADS].values():
        if lead.get("assigned_to_id") == sales_rep_id:
            lead["assigned_to_id"] = None
    
    for task in store[_FOLLOW_UP_TASKS].values():
        if task.get("assigned_to_id") == sales_rep_id:
            task["assigned_to_id"] = None
    
    del store[_SALES_REPS][sales_rep_id]
    return True


# Follow-Up Task CRUD
def create_follow_up_task(store: dict[str, Any], data: FollowUpTaskCreateRequest) -> dict:
    """Create a new follow-up task."""
    # Validate lead exists
    if data.lead_id not in store[_LEADS]:
        return {"error": True, "status_code": 404, "message": "Lead not found"}
    
    # Validate assigned_to_id if provided
    if data.assigned_to_id:
        rep = store[_SALES_REPS].get(data.assigned_to_id)
        if not rep:
            return {"error": True, "status_code": 404, "message": "Sales rep not found"}
        if not rep.get("is_active", False):
            return {"error": True, "status_code": 422, "message": "Sales rep is inactive"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "lead_id": data.lead_id,
        "task_type": data.task_type,
        "title": data.title,
        "description": data.description,
        "due_date": data.due_date,
        "status": "pending",
        "assigned_to_id": data.assigned_to_id,
        "completion_notes": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_FOLLOW_UP_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_follow_up_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a follow-up task by ID."""
    task = store[_FOLLOW_UP_TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def list_follow_up_tasks(
    store: dict[str, Any],
    lead_id: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    due_from: Optional[date] = None,
    due_to: Optional[date] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List follow-up tasks with filtering and pagination."""
    items = list(store[_FOLLOW_UP_TASKS].values())
    
    # Filters
    if lead_id:
        items = [i for i in items if i.get("lead_id") == lead_id]
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    # Date range filter
    if due_from:
        def get_due_date(item):
            d = item.get("due_date")
            if isinstance(d, datetime):
                return d.date()
            return None
        items = [i for i in items if get_due_date(i) and get_due_date(i) >= due_from]
    if due_to:
        def get_due_date2(item):
            d = item.get("due_date")
            if isinstance(d, datetime):
                return d.date()
            return None
        items = [i for i in items if get_due_date2(i) and get_due_date2(i) <= due_to]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by == "due_date" else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_task(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_follow_up_task(store: dict[str, Any], task_id: str, data: FollowUpTaskUpdateRequest) -> Optional[dict]:
    """Update a follow-up task."""
    record = store[_FOLLOW_UP_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assigned_to_id if being changed
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        rep = store[_SALES_REPS].get(update_data["assigned_to_id"])
        if not rep:
            return {"error": True, "status_code": 404, "message": "Sales rep not found"}
        if not rep.get("is_active", False):
            return {"error": True, "status_code": 422, "message": "Sales rep is inactive"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_follow_up_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a follow-up task."""
    if task_id not in store[_FOLLOW_UP_TASKS]:
        return False
    del store[_FOLLOW_UP_TASKS][task_id]
    return True


def complete_follow_up_task(store: dict[str, Any], task_id: str, notes: Optional[str] = None) -> Any:
    """Mark a follow-up task as completed."""
    record = store[_FOLLOW_UP_TASKS].get(task_id)
    if not record:
        return None
    
    if record.get("status") == "completed":
        return {"error": True, "status_code": 422, "message": "Task is already completed"}
    
    record["status"] = "completed"
    record["completed_at"] = datetime.utcnow()
    record["completion_notes"] = notes
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    leads = list(store[_LEADS].values())
    tasks = list(store[_FOLLOW_UP_TASKS].values())
    reps = list(store[_SALES_REPS].values())
    
    now = datetime.utcnow()
    today = now.date()
    
    # Lead stats
    total_leads = len(leads)
    leads_today = sum(1 for l in leads if l.get("created_at") and l["created_at"].date() == today)
    unassigned_leads = sum(1 for l in leads if l.get("status") == "new" and l.get("assigned_to_id") is None)
    
    # Task stats
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    overdue_tasks = sum(1 for t in tasks if _is_task_overdue(t))
    
    # Leads by status
    leads_by_status: dict[str, int] = {}
    for lead in leads:
        s = lead.get("status", "unknown")
        leads_by_status[s] = leads_by_status.get(s, 0) + 1
    
    # Leads by product category
    leads_by_product_category: dict[str, int] = {}
    for lead in leads:
        c = lead.get("product_category", "unknown")
        leads_by_product_category[c] = leads_by_product_category.get(c, 0) + 1
    
    # Top reps by active leads count
    rep_lead_counts = []
    for rep in reps:
        if rep.get("is_active", False):
            active_count = _get_active_leads_count(store, rep["id"])
            rep_lead_counts.append({
                "id": rep["id"],
                "name": rep["name"],
                "active_leads": active_count,
            })
    
    rep_lead_counts.sort(key=lambda x: x["active_leads"], reverse=True)
    top_reps = rep_lead_counts[:5]
    
    return {
        "total_leads": total_leads,
        "leads_today": leads_today,
        "unassigned_leads": unassigned_leads,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "leads_by_status": leads_by_status,
        "leads_by_product_category": leads_by_product_category,
        "top_reps": top_reps,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_LEADS] or store[_SALES_REPS] or store[_FOLLOW_UP_TASKS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sales reps
    rep1_id = str(uuid.uuid4())
    rep2_id = str(uuid.uuid4())
    rep3_id = str(uuid.uuid4())
    
    store[_SALES_REPS][rep1_id] = {
        "id": rep1_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "phone": "+1-555-0101",
        "team": "enterprise_software",
        "max_active_leads": 25,
        "is_active": True,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    
    store[_SALES_REPS][rep2_id] = {
        "id": rep2_id,
        "name": "Michael Chen",
        "email": "michael.chen@company.com",
        "phone": "+1-555-0102",
        "team": "cloud_services",
        "max_active_leads": 20,
        "is_active": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    store[_SALES_REPS][rep3_id] = {
        "id": rep3_id,
        "name": "Emily Davis",
        "email": "emily.davis@company.com",
        "phone": "+1-555-0103",
        "team": "professional_services",
        "max_active_leads": 15,
        "is_active": True,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=7),
    }
    
    # Create leads
    lead1_id = str(uuid.uuid4())
    lead2_id = str(uuid.uuid4())
    lead3_id = str(uuid.uuid4())
    lead4_id = str(uuid.uuid4())
    lead5_id = str(uuid.uuid4())
    
    store[_LEADS][lead1_id] = {
        "id": lead1_id,
        "lead_number": "LD-0001",
        "email": "john.smith@techcorp.com",
        "first_name": "John",
        "last_name": "Smith",
        "company_name": "TechCorp Industries",
        "company_size": 750,
        "phone": "+1-555-1001",
        "product_category": "enterprise_software",
        "budget_range": "100k_500k",
        "purchase_timeline": "1_3_months",
        "source": "referral",
        "status": "assigned",
        "priority": "high",
        "marketing_consent": True,
        "notes": "Interested in enterprise deployment. Decision maker.",
        "assigned_to_id": rep1_id,
        "assigned_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_LEADS][lead2_id] = {
        "id": lead2_id,
        "lead_number": "LD-0002",
        "email": "lisa.wong@startupxyz.io",
        "first_name": "Lisa",
        "last_name": "Wong",
        "company_name": "StartupXYZ",
        "company_size": 50,
        "phone": "+1-555-1002",
        "product_category": "cloud_services",
        "budget_range": "10k_50k",
        "purchase_timeline": "immediate",
        "source": "website",
        "status": "contacted",
        "priority": "urgent",
        "marketing_consent": True,
        "notes": "Looking for immediate implementation. Fast-moving deal.",
        "assigned_to_id": rep2_id,
        "assigned_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_LEADS][lead3_id] = {
        "id": lead3_id,
        "lead_number": "LD-0003",
        "email": "robert.garcia@megainc.com",
        "first_name": "Robert",
        "last_name": "Garcia",
        "company_name": "MegaInc",
        "company_size": 2500,
        "phone": "+1-555-1003",
        "product_category": "professional_services",
        "budget_range": "over_500k",
        "purchase_timeline": "3_6_months",
        "source": "trade_show",
        "status": "qualified",
        "priority": "high",
        "marketing_consent": False,
        "notes": "Met at TechExpo 2024. Very interested in consulting services.",
        "assigned_to_id": rep3_id,
        "assigned_at": now - timedelta(days=14),
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_LEADS][lead4_id] = {
        "id": lead4_id,
        "lead_number": "LD-0004",
        "email": "amanda.taylor@smallbiz.net",
        "first_name": "Amanda",
        "last_name": "Taylor",
        "company_name": "SmallBiz Solutions",
        "company_size": 25,
        "phone": "+1-555-1004",
        "product_category": "support_maintenance",
        "budget_range": "under_10k",
        "purchase_timeline": "exploring",
        "source": "cold_outreach",
        "status": "new",
        "priority": "low",
        "marketing_consent": True,
        "notes": "Initial outreach. Needs nurturing.",
        "assigned_to_id": None,
        "assigned_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_LEADS][lead5_id] = {
        "id": lead5_id,
        "lead_number": "LD-0005",
        "email": "david.kim@globaltech.com",
        "first_name": "David",
        "last_name": "Kim",
        "company_name": "GlobalTech Solutions",
        "company_size": 350,
        "phone": "+1-555-1005",
        "product_category": "enterprise_software",
        "budget_range": "50k_100k",
        "purchase_timeline": "6_12_months",
        "source": "partner",
        "status": "new",
        "priority": "medium",
        "marketing_consent": True,
        "notes": "Referred by partner ABC Corp.",
        "assigned_to_id": None,
        "assigned_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create follow-up tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[_FOLLOW_UP_TASKS][task1_id] = {
        "id": task1_id,
        "lead_id": lead1_id,
        "task_type": "call",
        "title": "Discovery call with John Smith",
        "description": "Discuss requirements and budget with the decision maker.",
        "due_date": now + timedelta(days=2),
        "status": "pending",
        "assigned_to_id": rep1_id,
        "completion_notes": None,
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_FOLLOW_UP_TASKS][task2_id] = {
        "id": task2_id,
        "lead_id": lead2_id,
        "task_type": "meeting",
        "title": "Product demo for StartupXYZ",
        "description": "Demonstrate cloud services platform capabilities.",
        "due_date": now + timedelta(days=1),
        "status": "pending",
        "assigned_to_id": rep2_id,
        "completion_notes": None,
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    store[_FOLLOW_UP_TASKS][task3_id] = {
        "id": task3_id,
        "lead_id": lead3_id,
        "task_type": "email",
        "title": "Send proposal to MegaInc",
        "description": "Prepare and send detailed consulting proposal.",
        "due_date": now - timedelta(days=1),  # Overdue
        "status": "pending",
        "assigned_to_id": rep3_id,
        "completion_notes": None,
        "completed_at": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    
    store[_FOLLOW_UP_TASKS][task4_id] = {
        "id": task4_id,
        "lead_id": lead1_id,
        "task_type": "email",
        "title": "Send product brochure",
        "description": "Follow up initial call with product documentation.",
        "due_date": now - timedelta(days=3),
        "status": "completed",
        "assigned_to_id": rep1_id,
        "completion_notes": "Sent comprehensive product guide and pricing sheet.",
        "completed_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=3),
    }
    
    store[_FOLLOW_UP_TASKS][task5_id] = {
        "id": task5_id,
        "lead_id": lead2_id,
        "task_type": "manual",
        "title": "Prepare custom pricing",
        "description": "Create custom pricing tier for startup volume requirements.",
        "due_date": now + timedelta(days=3),
        "status": "pending",
        "assigned_to_id": rep2_id,
        "completion_notes": None,
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }