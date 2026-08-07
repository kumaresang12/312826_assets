import uuid
import re
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import (
    LeadCreate,
    LeadUpdate,
    SalesRepCreate,
    SalesRepUpdate,
    FollowUpTaskCreate,
    FollowUpTaskUpdate,
)
from src.database import get_store

LEADS_COLLECTION = "leads"
SALES_REPS_COLLECTION = "sales_reps"
TASKS_COLLECTION = "follow_up_tasks"

DISPOSABLE_DOMAINS = ["tempmail.com", "throwaway.com", "mailinator.com", "guerrillamail.com"]

TEAM_ROUTING = {
    "enterprise_software": "enterprise",
    "cloud_services": "cloud",
    "professional_services": "services",
    "support_maintenance": "services",
    "multiple_unclear": "customer_success",
}

SLA_HOURS = {"P0": 1, "P1": 2, "P2": 4, "P3": 8, "P4": 24}


def _validate_email(email: str) -> bool:
    pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    if not re.match(pattern, email):
        return False
    domain = email.split("@")[1].lower()
    if domain in DISPOSABLE_DOMAINS:
        return False
    return True


def _next_lead_number(store: dict[str, Any]) -> str:
    count = len(store[LEADS_COLLECTION])
    return f"LD-{count + 1:03d}"


def _calculate_priority(
    product_category: str,
    lead_source: Optional[str],
    company_size: Optional[int],
) -> str:
    base_priority = {
        "enterprise_software": 1,
        "cloud_services": 2,
        "professional_services": 3,
        "support_maintenance": 4,
        "multiple_unclear": 0,
    }
    priority_num = base_priority.get(product_category, 2)
    if lead_source == "referral":
        priority_num = max(0, priority_num - 1)
    if company_size and company_size > 500:
        priority_num = max(0, priority_num - 1)
    return f"P{priority_num}"


def _calculate_sla_deadline(priority: str, created_at: datetime) -> datetime:
    hours = SLA_HOURS.get(priority, 24)
    return created_at + timedelta(hours=hours)


def _is_sla_breached(lead: dict) -> bool:
    if lead.get("status") not in ["new", "contacted"]:
        return False
    sla_deadline = lead.get("sla_deadline")
    if not sla_deadline:
        return False
    return datetime.utcnow() > sla_deadline


def _get_active_leads_count(store: dict[str, Any], rep_id: str) -> int:
    leads = store[LEADS_COLLECTION].values()
    terminal_statuses = ["converted", "disqualified"]
    count = sum(
        1
        for lead in leads
        if lead.get("assigned_to_id") == rep_id
        and lead.get("status") not in terminal_statuses
    )
    return count


def _find_least_loaded_rep(store: dict[str, Any], team: str) -> Optional[dict]:
    reps = [
        r
        for r in store[SALES_REPS_COLLECTION].values()
        if r.get("team") == team and r.get("is_active", True)
    ]
    if not reps:
        return None
    best_rep = None
    min_load = float("inf")
    for rep in reps:
        active_count = _get_active_leads_count(store, rep["id"])
        if active_count < rep.get("max_capacity", 20) and active_count < min_load:
            min_load = active_count
            best_rep = rep
    return best_rep


def _enrich_lead(store: dict[str, Any], lead: dict) -> dict:
    enriched = {**lead}
    enriched["is_sla_breached"] = _is_sla_breached(lead)
    assigned_to_id = lead.get("assigned_to_id")
    if assigned_to_id:
        rep = store[SALES_REPS_COLLECTION].get(assigned_to_id)
        enriched["assigned_to_name"] = rep["name"] if rep else None
    else:
        enriched["assigned_to_name"] = None
    return enriched


def _enrich_sales_rep(store: dict[str, Any], rep: dict) -> dict:
    enriched = {**rep}
    active_count = _get_active_leads_count(store, rep["id"])
    enriched["active_leads_count"] = active_count
    max_cap = rep.get("max_capacity", 20)
    enriched["capacity_percentage"] = round((active_count / max_cap) * 100, 2) if max_cap > 0 else 0
    return enriched


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = {**task}
    lead = store[LEADS_COLLECTION].get(task.get("lead_id"))
    if lead:
        enriched["lead_name"] = f"{lead.get('first_name', '')} {lead.get('last_name', '')}".strip()
        enriched["lead_company"] = lead.get("company_name")
    else:
        enriched["lead_name"] = None
        enriched["lead_company"] = None
    assigned_to_id = task.get("assigned_to_id")
    if assigned_to_id:
        rep = store[SALES_REPS_COLLECTION].get(assigned_to_id)
        enriched["assigned_to_name"] = rep["name"] if rep else None
    else:
        enriched["assigned_to_name"] = None
    if task.get("status") == "pending" and task.get("due_date"):
        due_date = task["due_date"]
        if isinstance(due_date, str):
            due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
        if due_date < datetime.utcnow():
            enriched["status"] = "overdue"
    return enriched


# Lead CRUD
def create_lead(store: dict[str, Any], data: LeadCreate) -> dict:
    email = data.email.lower()
    if not _validate_email(email):
        return {"error": "invalid_email", "message": "Invalid email format or disposable domain"}
    for lead in store[LEADS_COLLECTION].values():
        if lead.get("email", "").lower() == email:
            return {"error": "duplicate", "existing_id": lead["id"]}
    now = datetime.utcnow()
    lead_number = _next_lead_number(store)
    priority = _calculate_priority(
        data.product_category, data.lead_source, data.company_size
    )
    sla_deadline = _calculate_sla_deadline(priority, now)
    team = TEAM_ROUTING.get(data.product_category, "customer_success")
    assigned_rep = _find_least_loaded_rep(store, team)
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "lead_number": lead_number,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": email,
        "phone": data.phone,
        "company_name": data.company_name,
        "company_size": data.company_size,
        "job_title": data.job_title,
        "product_category": data.product_category,
        "lead_source": data.lead_source,
        "status": "new",
        "priority": priority,
        "budget_range": data.budget_range,
        "purchase_timeline": data.purchase_timeline,
        "notes": data.notes,
        "marketing_consent": data.marketing_consent,
        "consent_date": now if data.marketing_consent else None,
        "assigned_to_id": assigned_rep["id"] if assigned_rep else None,
        "sla_deadline": sla_deadline,
        "created_at": now,
        "updated_at": now,
    }
    store[LEADS_COLLECTION][record_id] = record
    return _enrich_lead(store, record)


def get_lead(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    lead = store[LEADS_COLLECTION].get(lead_id)
    if not lead:
        return None
    return _enrich_lead(store, lead)


def list_leads(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    product_category: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[LEADS_COLLECTION].values())
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in (i.get("company_name") or "").lower()
        ]
    if status:
        items = [i for i in items if i.get("status") == status]
    if product_category:
        items = [i for i in items if i.get("product_category") == product_category]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    reverse = order == "desc"
    if sort_by == "priority":
        items.sort(key=lambda i: i.get("priority", "P4"), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    enriched = [_enrich_lead(store, lead) for lead in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_lead(store: dict[str, Any], lead_id: str, data: LeadUpdate) -> Optional[dict]:
    lead = store[LEADS_COLLECTION].get(lead_id)
    if not lead:
        return None
    current_status = lead.get("status")
    new_status = data.status
    terminal_statuses = ["converted", "disqualified"]
    if new_status and current_status in terminal_statuses and new_status != current_status:
        return {"error": "invalid_transition", "message": f"Cannot change status from {current_status}"}
    update_data = data.model_dump(exclude_unset=True)
    if "product_category" in update_data:
        new_priority = _calculate_priority(
            update_data["product_category"],
            lead.get("lead_source"),
            lead.get("company_size"),
        )
        update_data["priority"] = new_priority
    for field, value in update_data.items():
        lead[field] = value
    lead["updated_at"] = datetime.utcnow()
    return _enrich_lead(store, lead)


def delete_lead(store: dict[str, Any], lead_id: str) -> bool:
    if lead_id not in store[LEADS_COLLECTION]:
        return False
    tasks_to_delete = [
        tid for tid, task in store[TASKS_COLLECTION].items() if task.get("lead_id") == lead_id
    ]
    for tid in tasks_to_delete:
        del store[TASKS_COLLECTION][tid]
    del store[LEADS_COLLECTION][lead_id]
    return True


def reassign_lead(
    store: dict[str, Any],
    lead_id: str,
    sales_rep_id: str,
    reason: Optional[str] = None,
) -> Optional[dict]:
    lead = store[LEADS_COLLECTION].get(lead_id)
    if not lead:
        return None
    rep = store[SALES_REPS_COLLECTION].get(sales_rep_id)
    if not rep:
        return {"error": "rep_not_found", "message": "Sales rep not found"}
    if not rep.get("is_active", True):
        return {"error": "rep_inactive", "message": "Sales rep is not active"}
    active_count = _get_active_leads_count(store, sales_rep_id)
    if active_count >= rep.get("max_capacity", 20):
        return {"error": "at_capacity", "message": "Sales rep is at maximum capacity"}
    lead["assigned_to_id"] = sales_rep_id
    lead["updated_at"] = datetime.utcnow()
    return _enrich_lead(store, lead)


# Sales Rep CRUD
def create_sales_rep(store: dict[str, Any], data: SalesRepCreate) -> dict:
    email = data.email.lower()
    for rep in store[SALES_REPS_COLLECTION].values():
        if rep.get("email", "").lower() == email:
            return {"error": "duplicate", "message": "Email already exists"}
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "name": data.name,
        "email": email,
        "phone": data.phone,
        "team": data.team,
        "max_capacity": data.max_capacity,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[SALES_REPS_COLLECTION][record_id] = record
    return _enrich_sales_rep(store, record)


def get_sales_rep(store: dict[str, Any], rep_id: str) -> Optional[dict]:
    rep = store[SALES_REPS_COLLECTION].get(rep_id)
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
    items = list(store[SALES_REPS_COLLECTION].values())
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    if team:
        items = [i for i in items if i.get("team") == team]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    enriched = [_enrich_sales_rep(store, rep) for rep in items]
    reverse = order == "desc"
    if sort_by == "active_leads_count":
        enriched.sort(key=lambda i: i.get("active_leads_count", 0), reverse=reverse)
    else:
        enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start : start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_sales_rep(store: dict[str, Any], rep_id: str, data: SalesRepUpdate) -> Optional[dict]:
    rep = store[SALES_REPS_COLLECTION].get(rep_id)
    if not rep:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        rep[field] = value
    rep["updated_at"] = datetime.utcnow()
    return _enrich_sales_rep(store, rep)


def delete_sales_rep(store: dict[str, Any], rep_id: str) -> Any:
    rep = store[SALES_REPS_COLLECTION].get(rep_id)
    if not rep:
        return False
    active_count = _get_active_leads_count(store, rep_id)
    if active_count > 0:
        return {"error": "has_leads", "message": f"Cannot delete rep with {active_count} active leads"}
    del store[SALES_REPS_COLLECTION][rep_id]
    return True


# Follow-Up Task CRUD
def create_follow_up_task(store: dict[str, Any], data: FollowUpTaskCreate) -> dict:
    lead = store[LEADS_COLLECTION].get(data.lead_id)
    if not lead:
        return {"error": "lead_not_found", "message": "Lead not found"}
    assigned_to_id = data.assigned_to_id
    if not assigned_to_id:
        assigned_to_id = lead.get("assigned_to_id")
    if assigned_to_id and assigned_to_id not in store[SALES_REPS_COLLECTION]:
        return {"error": "rep_not_found", "message": "Sales rep not found"}
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "lead_id": data.lead_id,
        "task_type": data.task_type,
        "description": data.description,
        "status": "pending",
        "due_date": data.due_date,
        "completed_at": None,
        "completion_notes": None,
        "assigned_to_id": assigned_to_id,
        "sequence_step": None,
        "is_automated": False,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_follow_up_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def list_follow_up_tasks(
    store: dict[str, Any],
    lead_id: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    due_date_from: Optional[date] = None,
    due_date_to: Optional[date] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    if lead_id:
        items = [i for i in items if i.get("lead_id") == lead_id]
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    enriched = [_enrich_task(store, task) for task in items]
    if status:
        enriched = [i for i in enriched if i.get("status") == status]
    if due_date_from:
        enriched = [
            i
            for i in enriched
            if i.get("due_date")
            and (
                i["due_date"].date() if isinstance(i["due_date"], datetime) else i["due_date"]
            )
            >= due_date_from
        ]
    if due_date_to:
        enriched = [
            i
            for i in enriched
            if i.get("due_date")
            and (
                i["due_date"].date() if isinstance(i["due_date"], datetime) else i["due_date"]
            )
            <= due_date_to
        ]
    reverse = order == "desc"
    enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start : start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_follow_up_task(
    store: dict[str, Any], task_id: str, data: FollowUpTaskUpdate
) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store[SALES_REPS_COLLECTION]:
            return {"error": "rep_not_found", "message": "Sales rep not found"}
    for field, value in update_data.items():
        task[field] = value
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def delete_follow_up_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


def complete_follow_up_task(
    store: dict[str, Any], task_id: str, notes: Optional[str] = None
) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    if task.get("status") == "completed":
        return {"error": "already_completed", "message": "Task is already completed"}
    now = datetime.utcnow()
    task["status"] = "completed"
    task["completed_at"] = now
    task["completion_notes"] = notes
    task["updated_at"] = now
    return _enrich_task(store, task)


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    leads = list(store[LEADS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    reps = list(store[SALES_REPS_COLLECTION].values())
    total_leads = len(leads)
    today = datetime.utcnow().date()
    new_leads_today = sum(
        1
        for lead in leads
        if lead.get("created_at") and lead["created_at"].date() == today
    )
    leads_by_status: dict[str, int] = {}
    for lead in leads:
        status = lead.get("status", "unknown")
        leads_by_status[status] = leads_by_status.get(status, 0) + 1
    leads_by_product: dict[str, int] = {}
    for lead in leads:
        product = lead.get("product_category", "unknown")
        leads_by_product[product] = leads_by_product.get(product, 0) + 1
    pending_tasks = sum(1 for task in tasks if task.get("status") == "pending")
    now = datetime.utcnow()
    overdue_tasks = sum(
        1
        for task in tasks
        if (task.get("status") == "overdue")
        or (
            task.get("status") == "pending"
            and task.get("due_date")
            and task["due_date"] < now
        )
    )
    sla_breached_leads = sum(1 for lead in leads if _is_sla_breached(lead))
    teams = ["enterprise", "cloud", "services", "customer_success"]
    team_capacity = []
    for team in teams:
        team_reps = [r for r in reps if r.get("team") == team]
        total_reps = len(team_reps)
        active_reps = len([r for r in team_reps if r.get("is_active", True)])
        team_lead_count = 0
        total_capacity_pct = 0.0
        for rep in team_reps:
            if rep.get("is_active", True):
                active_count = _get_active_leads_count(store, rep["id"])
                team_lead_count += active_count
                max_cap = rep.get("max_capacity", 20)
                if max_cap > 0:
                    total_capacity_pct += (active_count / max_cap) * 100
        avg_capacity = round(total_capacity_pct / active_reps, 2) if active_reps > 0 else 0
        team_capacity.append(
            {
                "team": team,
                "total_reps": total_reps,
                "active_reps": active_reps,
                "total_leads": team_lead_count,
                "avg_capacity_percentage": avg_capacity,
            }
        )
    return {
        "total_leads": total_leads,
        "new_leads_today": new_leads_today,
        "leads_by_status": leads_by_status,
        "leads_by_product": leads_by_product,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "sla_breached_leads": sla_breached_leads,
        "team_capacity": team_capacity,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[SALES_REPS_COLLECTION]:
        return
    now = datetime.utcnow()
    reps_data = [
        {
            "name": "Sarah Johnson",
            "email": "sarah.johnson@company.com",
            "phone": "+1-555-0101",
            "team": "enterprise",
            "max_capacity": 25,
            "is_active": True,
        },
        {
            "name": "Michael Chen",
            "email": "michael.chen@company.com",
            "phone": "+1-555-0102",
            "team": "cloud",
            "max_capacity": 20,
            "is_active": True,
        },
        {
            "name": "Emily Rodriguez",
            "email": "emily.rodriguez@company.com",
            "phone": "+1-555-0103",
            "team": "services",
            "max_capacity": 15,
            "is_active": True,
        },
        {
            "name": "David Kim",
            "email": "david.kim@company.com",
            "phone": "+1-555-0104",
            "team": "customer_success",
            "max_capacity": 30,
            "is_active": True,
        },
        {
            "name": "Jessica Williams",
            "email": "jessica.williams@company.com",
            "phone": "+1-555-0105",
            "team": "enterprise",
            "max_capacity": 20,
            "is_active": False,
        },
    ]
    rep_ids = []
    for rep_data in reps_data:
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            **rep_data,
            "created_at": now,
            "updated_at": now,
        }
        store[SALES_REPS_COLLECTION][record_id] = record
        rep_ids.append(record_id)
    leads_data = [
        {
            "first_name": "John",
            "last_name": "Smith",
            "email": "john.smith@techcorp.com",
            "phone": "+1-555-1001",
            "company_name": "TechCorp Industries",
            "company_size": 750,
            "job_title": "VP of Engineering",
            "product_category": "enterprise_software",
            "lead_source": "referral",
            "budget_range": "100k_500k",
            "purchase_timeline": "1_3_months",
            "notes": "Met at TechConf 2024. Very interested in our enterprise solution.",
            "marketing_consent": True,
        },
        {
            "first_name": "Amanda",
            "last_name": "Peters",
            "email": "amanda.peters@cloudstart.io",
            "phone": "+1-555-1002",
            "company_name": "CloudStart Inc",
            "company_size": 120,
            "job_title": "CTO",
            "product_category": "cloud_services",
            "lead_source": "website",
            "budget_range": "50k_100k",
            "purchase_timeline": "3_6_months",
            "notes": "Downloaded cloud migration whitepaper.",
            "marketing_consent": True,
        },
        {
            "first_name": "Robert",
            "last_name": "Garcia",
            "email": "robert.garcia@consulting.biz",
            "phone": "+1-555-1003",
            "company_name": "Garcia Consulting",
            "company_size": 45,
            "job_title": "Managing Director",
            "product_category": "professional_services",
            "lead_source": "cold_outreach",
            "budget_range": "10k_50k",
            "purchase_timeline": "exploring",
            "notes": "Responded to cold email campaign.",
            "marketing_consent": False,
        },
        {
            "first_name": "Lisa",
            "last_name": "Wong",
            "email": "lisa.wong@globaltech.com",
            "phone": "+1-555-1004",
            "company_name": "GlobalTech Solutions",
            "company_size": 2500,
            "job_title": "IT Director",
            "product_category": "support_maintenance",
            "lead_source": "partner",
            "budget_range": "over_500k",
            "purchase_timeline": "immediate",
            "notes": "Existing customer looking to expand support coverage.",
            "marketing_consent": True,
        },
        {
            "first_name": "Mark",
            "last_name": "Thompson",
            "email": "mark.thompson@startup.co",
            "phone": "+1-555-1005",
            "company_name": "Thompson Startup",
            "company_size": 15,
            "job_title": "Founder",
            "product_category": "multiple_unclear",
            "lead_source": "event",
            "budget_range": "unknown",
            "purchase_timeline": "6_12_months",
            "notes": "Met at startup pitch event. Interested but needs budget approval.",
            "marketing_consent": True,
        },
    ]
    lead_ids = []
    for idx, lead_data in enumerate(leads_data):
        record_id = str(uuid.uuid4())
        lead_number = f"LD-{idx + 1:03d}"
        priority = _calculate_priority(
            lead_data["product_category"],
            lead_data.get("lead_source"),
            lead_data.get("company_size"),
        )
        sla_deadline = _calculate_sla_deadline(priority, now)
        team = TEAM_ROUTING.get(lead_data["product_category"], "customer_success")
        assigned_rep = None
        for rep_id in rep_ids:
            rep = store[SALES_REPS_COLLECTION][rep_id]
            if rep.get("team") == team and rep.get("is_active", True):
                assigned_rep = rep
                break
        record = {
            "id": record_id,
            "lead_number": lead_number,
            "status": "new",
            "priority": priority,
            "consent_date": now if lead_data.get("marketing_consent") else None,
            "assigned_to_id": assigned_rep["id"] if assigned_rep else None,
            "sla_deadline": sla_deadline,
            "created_at": now,
            "updated_at": now,
            **lead_data,
        }
        store[LEADS_COLLECTION][record_id] = record
        lead_ids.append(record_id)
    tasks_data = [
        {
            "lead_id": lead_ids[0],
            "task_type": "call",
            "description": "Initial discovery call to understand requirements",
            "due_date": now + timedelta(days=1),
        },
        {
            "lead_id": lead_ids[0],
            "task_type": "email",
            "description": "Send product brochure and pricing information",
            "due_date": now + timedelta(days=2),
        },
        {
            "lead_id": lead_ids[1],
            "task_type": "meeting",
            "description": "Schedule technical demo with engineering team",
            "due_date": now + timedelta(days=3),
        },
        {
            "lead_id": lead_ids[2],
            "task_type": "email",
            "description": "Follow up on service proposal",
            "due_date": now + timedelta(days=-1),
        },
        {
            "lead_id": lead_ids[3],
            "task_type": "demo",
            "description": "Conduct live product demonstration",
            "due_date": now + timedelta(days=5),
        },
    ]
    for task_data in tasks_data:
        lead = store[LEADS_COLLECTION].get(task_data["lead_id"])
        assigned_to_id = lead.get("assigned_to_id") if lead else None
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "status": "pending",
            "completed_at": None,
            "completion_notes": None,
            "assigned_to_id": assigned_to_id,
            "sequence_step": None,
            "is_automated": False,
            "created_at": now,
            "updated_at": now,
            **task_data,
        }
        store[TASKS_COLLECTION][record_id] = record