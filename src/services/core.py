import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    LeadCreate, LeadUpdate,
    TaskCreate, TaskUpdate,
    SalesRepCreate, SalesRepUpdate
)

# Round-robin tracking per territory
_assignment_index: dict[str, int] = {}


def _calculate_priority(lead_score: int, expected_revenue: Optional[float]) -> str:
    revenue = expected_revenue or 0
    if (lead_score >= 61 and revenue >= 50000) or lead_score >= 80 or revenue >= 100000:
        return "Hot"
    elif 31 <= lead_score <= 60 and 10000 <= revenue <= 49999:
        return "Warm"
    elif lead_score <= 30 or revenue < 10000:
        return "Cold"
    return "Warm"


def _calculate_priority_score(lead_score: int, expected_revenue: Optional[float]) -> float:
    revenue = expected_revenue or 0
    if revenue >= 100000:
        revenue_points = 20
    elif revenue >= 50000:
        revenue_points = 15
    elif revenue >= 10000:
        revenue_points = 10
    else:
        revenue_points = 0
    return round(lead_score * 0.6 + revenue_points, 2)


def _determine_assignment_tier(priority: str) -> str:
    if priority == "Hot":
        return "Senior"
    elif priority == "Warm":
        return "Standard"
    elif priority == "Cold":
        return "Queue"
    return "Unassigned"


def _get_rep_workload(store: dict[str, Any], rep_id: str) -> tuple[int, int]:
    leads = list(store["leads"].values())
    hot_count = sum(1 for l in leads if l.get("assigned_rep_id") == rep_id and l.get("priority") == "Hot")
    warm_count = sum(1 for l in leads if l.get("assigned_rep_id") == rep_id and l.get("priority") == "Warm")
    return hot_count, warm_count


def _auto_assign_lead(store: dict[str, Any], lead: dict) -> Optional[str]:
    priority = lead.get("priority")
    territory = lead.get("territory")
    tier = _determine_assignment_tier(priority)
    
    if tier == "Unassigned" or tier == "Queue":
        return None
    
    reps = [r for r in store["sales_reps"].values() 
            if r.get("is_active") and r.get("territory") == territory]
    
    if tier == "Senior":
        reps = [r for r in reps if r.get("tier") == "Senior"]
    
    if not reps:
        reps = [r for r in store["sales_reps"].values() 
                if r.get("is_active") and r.get("territory") == territory]
    
    if not reps:
        return None
    
    key = f"{territory}_{tier}"
    if key not in _assignment_index:
        _assignment_index[key] = 0
    
    for _ in range(len(reps)):
        idx = _assignment_index[key] % len(reps)
        rep = reps[idx]
        _assignment_index[key] = idx + 1
        
        hot_count, warm_count = _get_rep_workload(store, rep["id"])
        
        if priority == "Hot" and hot_count < rep.get("max_hot_leads", 15):
            return rep["id"]
        elif priority == "Warm" and warm_count < rep.get("max_warm_leads", 25):
            return rep["id"]
        elif priority not in ["Hot", "Warm"]:
            return rep["id"]
    
    return None


def _create_initial_tasks(store: dict[str, Any], lead: dict):
    now = datetime.utcnow()
    priority = lead.get("priority")
    lead_id = lead["id"]
    assigned_rep_id = lead.get("assigned_rep_id")
    
    tasks_to_create = []
    
    if priority == "Hot":
        tasks_to_create = [
            ("Phone Call", "Initial phone contact", 1, "Urgent"),
            ("Demo", "Schedule product demo", 4, "High"),
            ("Phone Call", "Follow-up call", 8, "High"),
        ]
    elif priority == "Warm":
        tasks_to_create = [
            ("Email", "Introduction email", 4, "Normal"),
            ("Follow-up", "24-hour follow-up", 24, "Normal"),
        ]
    elif priority == "Cold":
        tasks_to_create = [
            ("Check-in", "Weekly check-in", 168, "Low"),
        ]
    
    for task_type, title, hours, task_priority in tasks_to_create:
        task_id = str(uuid.uuid4())
        task = {
            "id": task_id,
            "lead_id": lead_id,
            "assigned_rep_id": assigned_rep_id,
            "task_type": task_type,
            "title": title,
            "description": None,
            "status": "Pending",
            "priority": task_priority,
            "due_at": now + timedelta(hours=hours),
            "completed_at": None,
            "completion_notes": None,
            "escalation_count": 0,
            "last_escalated_at": None,
            "created_at": now,
            "updated_at": now,
        }
        store["tasks"][task_id] = task


def _get_rep_name(store: dict[str, Any], rep_id: Optional[str]) -> Optional[str]:
    if not rep_id:
        return None
    rep = store["sales_reps"].get(rep_id)
    if rep:
        return f"{rep['first_name']} {rep['last_name']}"
    return None


def _get_lead_name(store: dict[str, Any], lead_id: str) -> Optional[str]:
    lead = store["leads"].get(lead_id)
    if lead:
        return f"{lead['first_name']} {lead['last_name']}"
    return None


def _enrich_lead(store: dict[str, Any], lead: dict) -> dict:
    enriched = lead.copy()
    enriched["assigned_rep_name"] = _get_rep_name(store, lead.get("assigned_rep_id"))
    return enriched


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = task.copy()
    enriched["lead_name"] = _get_lead_name(store, task.get("lead_id"))
    enriched["assigned_rep_name"] = _get_rep_name(store, task.get("assigned_rep_id"))
    now = datetime.utcnow()
    due_at = task.get("due_at")
    status = task.get("status")
    enriched["is_overdue"] = (
        due_at is not None and 
        due_at < now and 
        status not in ["Completed"]
    )
    return enriched


def _enrich_sales_rep(store: dict[str, Any], rep: dict) -> dict:
    enriched = rep.copy()
    hot_count, warm_count = _get_rep_workload(store, rep["id"])
    enriched["current_hot_leads"] = hot_count
    enriched["current_warm_leads"] = warm_count
    return enriched


# Lead CRUD
def create_lead(store: dict[str, Any], data: LeadCreate) -> dict:
    for lead in store["leads"].values():
        if lead.get("email") == data.email:
            return {"error": f"Lead with email {data.email} already exists"}
    
    lead_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    priority = _calculate_priority(data.lead_score, data.expected_revenue)
    priority_score = _calculate_priority_score(data.lead_score, data.expected_revenue)
    assignment_tier = _determine_assignment_tier(priority)
    
    lead = {
        "id": lead_id,
        **data.model_dump(),
        "expected_revenue_validated": data.expected_revenue is not None,
        "priority": priority,
        "priority_score": priority_score,
        "assignment_tier": assignment_tier,
        "assigned_rep_id": None,
        "assigned_rep_name": None,
        "assignment_timestamp": None,
        "priority_override": False,
        "override_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    assigned_rep_id = _auto_assign_lead(store, lead)
    if assigned_rep_id:
        lead["assigned_rep_id"] = assigned_rep_id
        lead["assignment_timestamp"] = now
    
    store["leads"][lead_id] = lead
    _create_initial_tasks(store, lead)
    
    return _enrich_lead(store, lead)


def list_leads(
    store: dict[str, Any],
    search: Optional[str] = None,
    priority: Optional[str] = None,
    assignment_tier: Optional[str] = None,
    assigned_rep_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["leads"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("company", "")).lower()
        )]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignment_tier:
        items = [i for i in items if i.get("assignment_tier") == assignment_tier]
    
    if assigned_rep_id:
        items = [i for i in items if i.get("assigned_rep_id") == assigned_rep_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_lead(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_lead(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    lead = store["leads"].get(lead_id)
    if lead:
        return _enrich_lead(store, lead)
    return None


def update_lead(store: dict[str, Any], lead_id: str, data: LeadUpdate) -> Optional[dict]:
    lead = store["leads"].get(lead_id)
    if not lead:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != lead.get("email"):
        del update_data["email"]
    
    for field, value in update_data.items():
        lead[field] = value
    
    if "lead_score" in update_data or "expected_revenue" in update_data:
        if not lead.get("priority_override"):
            lead["priority"] = _calculate_priority(lead["lead_score"], lead.get("expected_revenue"))
        lead["priority_score"] = _calculate_priority_score(lead["lead_score"], lead.get("expected_revenue"))
        lead["assignment_tier"] = _determine_assignment_tier(lead["priority"])
    
    lead["updated_at"] = datetime.utcnow()
    return _enrich_lead(store, lead)


def delete_lead(store: dict[str, Any], lead_id: str) -> bool:
    if lead_id not in store["leads"]:
        return False
    
    task_ids_to_delete = [t["id"] for t in store["tasks"].values() if t.get("lead_id") == lead_id]
    for task_id in task_ids_to_delete:
        del store["tasks"][task_id]
    
    del store["leads"][lead_id]
    return True


def assign_lead(store: dict[str, Any], lead_id: str, assigned_rep_id: str) -> Optional[dict]:
    lead = store["leads"].get(lead_id)
    if not lead:
        return None
    
    rep = store["sales_reps"].get(assigned_rep_id)
    if not rep:
        return {"error": "Sales rep not found"}
    
    if not rep.get("is_active"):
        return {"error": "Sales rep is not active"}
    
    hot_count, warm_count = _get_rep_workload(store, assigned_rep_id)
    priority = lead.get("priority")
    
    if priority == "Hot" and hot_count >= rep.get("max_hot_leads", 15):
        return {"error": "Sales rep is at maximum hot lead capacity"}
    
    if priority == "Warm" and warm_count >= rep.get("max_warm_leads", 25):
        return {"error": "Sales rep is at maximum warm lead capacity"}
    
    lead["assigned_rep_id"] = assigned_rep_id
    lead["assignment_timestamp"] = datetime.utcnow()
    lead["updated_at"] = datetime.utcnow()
    
    return _enrich_lead(store, lead)


def override_lead_priority(store: dict[str, Any], lead_id: str, priority: str, reason: str) -> Optional[dict]:
    lead = store["leads"].get(lead_id)
    if not lead:
        return None
    
    old_priority = lead.get("priority")
    lead["priority"] = priority
    lead["priority_override"] = True
    lead["override_reason"] = reason
    lead["assignment_tier"] = _determine_assignment_tier(priority)
    lead["updated_at"] = datetime.utcnow()
    
    if priority != old_priority:
        new_rep_id = _auto_assign_lead(store, lead)
        if new_rep_id and new_rep_id != lead.get("assigned_rep_id"):
            lead["assigned_rep_id"] = new_rep_id
            lead["assignment_timestamp"] = datetime.utcnow()
    
    return _enrich_lead(store, lead)


# Task CRUD
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    lead = store["leads"].get(data.lead_id)
    if not lead:
        return None
    
    if data.assigned_rep_id:
        rep = store["sales_reps"].get(data.assigned_rep_id)
        if not rep:
            return {"error": "Sales rep not found"}
    
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    task = {
        "id": task_id,
        **data.model_dump(),
        "status": "Pending",
        "completed_at": None,
        "completion_notes": None,
        "escalation_count": 0,
        "last_escalated_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tasks"][task_id] = task
    return _enrich_task(store, task)


def list_tasks(
    store: dict[str, Any],
    lead_id: Optional[str] = None,
    assigned_rep_id: Optional[str] = None,
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    due_before: Optional[datetime] = None,
    due_after: Optional[datetime] = None,
    sort_by: str = "due_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["tasks"].values())
    
    if lead_id:
        items = [i for i in items if i.get("lead_id") == lead_id]
    
    if assigned_rep_id:
        items = [i for i in items if i.get("assigned_rep_id") == assigned_rep_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    if due_before:
        items = [i for i in items if i.get("due_at") and i["due_at"] < due_before]
    
    if due_after:
        items = [i for i in items if i.get("due_at") and i["due_at"] > due_after]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if sort_by == "priority":
            priority_order = {"Urgent": 0, "High": 1, "Normal": 2, "Low": 3}
            return priority_order.get(val, 4)
        return val or ""
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_task(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if task:
        return _enrich_task(store, task)
    return None


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assigned_rep_id" in update_data and update_data["assigned_rep_id"]:
        rep = store["sales_reps"].get(update_data["assigned_rep_id"])
        if not rep:
            return {"error": "Sales rep not found"}
    
    for field, value in update_data.items():
        task[field] = value
    
    if update_data.get("status") == "Completed" and not task.get("completed_at"):
        task["completed_at"] = datetime.utcnow()
    
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


def complete_task(store: dict[str, Any], task_id: str, completion_notes: Optional[str]) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = "Completed"
    task["completed_at"] = datetime.utcnow()
    task["completion_notes"] = completion_notes
    task["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, task)


# Sales Rep CRUD
def create_sales_rep(store: dict[str, Any], data: SalesRepCreate) -> dict:
    for rep in store["sales_reps"].values():
        if rep.get("email") == data.email:
            return {"error": f"Sales rep with email {data.email} already exists"}
    
    rep_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    rep = {
        "id": rep_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store["sales_reps"][rep_id] = rep
    return _enrich_sales_rep(store, rep)


def list_sales_reps(
    store: dict[str, Any],
    search: Optional[str] = None,
    tier: Optional[str] = None,
    territory: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["sales_reps"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    if territory:
        items = [i for i in items if i.get("territory") == territory]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_sales_rep(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_sales_rep(store: dict[str, Any], rep_id: str) -> Optional[dict]:
    rep = store["sales_reps"].get(rep_id)
    if rep:
        return _enrich_sales_rep(store, rep)
    return None


def update_sales_rep(store: dict[str, Any], rep_id: str, data: SalesRepUpdate) -> Optional[dict]:
    rep = store["sales_reps"].get(rep_id)
    if not rep:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != rep.get("email"):
        del update_data["email"]
    
    for field, value in update_data.items():
        rep[field] = value
    
    rep["updated_at"] = datetime.utcnow()
    return _enrich_sales_rep(store, rep)


def delete_sales_rep(store: dict[str, Any], rep_id: str) -> bool:
    if rep_id not in store["sales_reps"]:
        return False
    
    for lead in store["leads"].values():
        if lead.get("assigned_rep_id") == rep_id:
            lead["assigned_rep_id"] = None
            lead["assignment_timestamp"] = None
    
    for task in store["tasks"].values():
        if task.get("assigned_rep_id") == rep_id:
            task["assigned_rep_id"] = None
    
    del store["sales_reps"][rep_id]
    return True


def get_sales_rep_workload(store: dict[str, Any], rep_id: str) -> Optional[dict]:
    rep = store["sales_reps"].get(rep_id)
    if not rep:
        return None
    
    hot_count, warm_count = _get_rep_workload(store, rep_id)
    
    tasks = [t for t in store["tasks"].values() if t.get("assigned_rep_id") == rep_id]
    now = datetime.utcnow()
    
    pending_tasks = sum(1 for t in tasks if t.get("status") in ["Pending", "In Progress"])
    overdue_tasks = sum(1 for t in tasks if (
        t.get("due_at") and t["due_at"] < now and t.get("status") not in ["Completed"]
    ))
    
    max_hot = rep.get("max_hot_leads", 15)
    max_warm = rep.get("max_warm_leads", 25)
    
    return {
        "rep_id": rep_id,
        "rep_name": f"{rep['first_name']} {rep['last_name']}",
        "current_hot_leads": hot_count,
        "max_hot_leads": max_hot,
        "current_warm_leads": warm_count,
        "max_warm_leads": max_warm,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "hot_capacity_percent": round((hot_count / max_hot * 100) if max_hot > 0 else 0, 2),
        "warm_capacity_percent": round((warm_count / max_warm * 100) if max_warm > 0 else 0, 2),
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    leads = list(store["leads"].values())
    tasks = list(store["tasks"].values())
    reps = list(store["sales_reps"].values())
    now = datetime.utcnow()
    today = now.date()
    
    total_leads = len(leads)
    hot_leads = sum(1 for l in leads if l.get("priority") == "Hot")
    warm_leads = sum(1 for l in leads if l.get("priority") == "Warm")
    cold_leads = sum(1 for l in leads if l.get("priority") == "Cold")
    unassigned_leads = sum(1 for l in leads if not l.get("assigned_rep_id"))
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") in ["Pending", "In Progress"])
    overdue_tasks = sum(1 for t in tasks if (
        t.get("due_at") and t["due_at"] < now and t.get("status") not in ["Completed"]
    ))
    completed_tasks_today = sum(1 for t in tasks if (
        t.get("completed_at") and t["completed_at"].date() == today
    ))
    
    active_reps = sum(1 for r in reps if r.get("is_active"))
    
    total_expected_revenue = sum(
        l.get("expected_revenue", 0) or 0 for l in leads
    )
    
    return {
        "total_leads": total_leads,
        "hot_leads": hot_leads,
        "warm_leads": warm_leads,
        "cold_leads": cold_leads,
        "unassigned_leads": unassigned_leads,
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_reps": active_reps,
        "total_expected_revenue": total_expected_revenue,
    }


def get_recent_leads(store: dict[str, Any], limit: int = 5) -> list:
    leads = list(store["leads"].values())
    leads.sort(key=lambda l: l.get("created_at") or "", reverse=True)
    return [_enrich_lead(store, l) for l in leads[:limit]]


def get_overdue_tasks(store: dict[str, Any], limit: int = 5) -> list:
    now = datetime.utcnow()
    tasks = [
        t for t in store["tasks"].values()
        if t.get("due_at") and t["due_at"] < now and t.get("status") in ["Pending", "In Progress"]
    ]
    tasks.sort(key=lambda t: t.get("due_at") or "")
    return [_enrich_task(store, t) for t in tasks[:limit]]


def seed_data() -> None:
    store = get_store()
    
    if store["sales_reps"]:
        return
    
    now = datetime.utcnow()
    
    # Create Sales Reps
    reps_data = [
        {"first_name": "Sarah", "last_name": "Johnson", "email": "sarah.johnson@company.com", 
         "phone": "+1-555-0101", "tier": "Senior", "territory": "North America", 
         "max_hot_leads": 15, "max_warm_leads": 25},
        {"first_name": "Michael", "last_name": "Chen", "email": "michael.chen@company.com",
         "phone": "+1-555-0102", "tier": "Senior", "territory": "Asia Pacific",
         "max_hot_leads": 15, "max_warm_leads": 25},
        {"first_name": "Emily", "last_name": "Rodriguez", "email": "emily.rodriguez@company.com",
         "phone": "+1-555-0103", "tier": "Standard", "territory": "North America",
         "max_hot_leads": 10, "max_warm_leads": 30},
        {"first_name": "James", "last_name": "Wilson", "email": "james.wilson@company.com",
         "phone": "+1-555-0104", "tier": "Standard", "territory": "Europe",
         "max_hot_leads": 10, "max_warm_leads": 30},
    ]
    
    rep_ids = []
    for data in reps_data:
        rep_id = str(uuid.uuid4())
        rep = {
            "id": rep_id,
            **data,
            "is_active": True,
            "created_at": now - timedelta(days=90),
            "updated_at": now - timedelta(days=90),
        }
        store["sales_reps"][rep_id] = rep
        rep_ids.append((rep_id, data["territory"], data["tier"]))
    
    # Create Leads
    leads_data = [
        {"first_name": "John", "last_name": "Smith", "email": "john.smith@acmecorp.com",
         "phone": "+1-555-1001", "company": "Acme Corporation", "job_title": "VP of Engineering",
         "territory": "North America", "lead_score": 85, "expected_revenue": 120000,
         "source": "Website", "notes": "Interested in enterprise solution"},
        {"first_name": "Lisa", "last_name": "Wang", "email": "lisa.wang@techstart.io",
         "phone": "+1-555-1002", "company": "TechStart Inc", "job_title": "CTO",
         "territory": "Asia Pacific", "lead_score": 72, "expected_revenue": 75000,
         "source": "Referral", "notes": "Previous customer at another company"},
        {"first_name": "Robert", "last_name": "Mueller", "email": "robert.mueller@globaltech.de",
         "phone": "+49-555-1003", "company": "GlobalTech GmbH", "job_title": "IT Director",
         "territory": "Europe", "lead_score": 45, "expected_revenue": 35000,
         "source": "Trade Show", "notes": "Met at CloudCon 2024"},
        {"first_name": "Amanda", "last_name": "Peters", "email": "amanda.peters@innovate.com",
         "phone": "+1-555-1004", "company": "Innovate Solutions", "job_title": "Operations Manager",
         "territory": "North America", "lead_score": 28, "expected_revenue": 8000,
         "source": "Cold Email", "notes": "Small team, budget constraints"},
        {"first_name": "David", "last_name": "Kim", "email": "david.kim@enterprise.co",
         "phone": "+1-555-1005", "company": "Enterprise Holdings", "job_title": "CEO",
         "territory": "North America", "lead_score": 92, "expected_revenue": 250000,
         "source": "Partner Referral", "notes": "Fortune 500 company, high priority"},
    ]
    
    for i, data in enumerate(leads_data):
        lead_id = str(uuid.uuid4())
        priority = _calculate_priority(data["lead_score"], data.get("expected_revenue"))
        priority_score = _calculate_priority_score(data["lead_score"], data.get("expected_revenue"))
        assignment_tier = _determine_assignment_tier(priority)
        
        # Find matching rep
        assigned_rep_id = None
        for rid, territory, tier in rep_ids:
            if territory == data["territory"]:
                if assignment_tier == "Senior" and tier == "Senior":
                    assigned_rep_id = rid
                    break
                elif assignment_tier == "Standard":
                    assigned_rep_id = rid
                    break
        
        lead = {
            "id": lead_id,
            **data,
            "expected_revenue_validated": True,
            "priority": priority,
            "priority_score": priority_score,
            "assignment_tier": assignment_tier,
            "assigned_rep_id": assigned_rep_id,
            "assignment_timestamp": now - timedelta(days=i+1) if assigned_rep_id else None,
            "priority_override": False,
            "override_reason": None,
            "created_at": now - timedelta(days=i+1),
            "updated_at": now - timedelta(days=i+1),
        }
        store["leads"][lead_id] = lead
        
        # Create tasks for each lead
        task_configs = []
        if priority == "Hot":
            task_configs = [
                ("Phone Call", "Initial phone contact", -2, "Urgent", "Completed"),
                ("Demo", "Product demonstration", 1, "High", "Pending"),
                ("Follow-up", "Post-demo follow-up", 3, "High", "Pending"),
            ]
        elif priority == "Warm":
            task_configs = [
                ("Email", "Introduction email", -1, "Normal", "Completed"),
                ("Follow-up", "Follow-up call", 2, "Normal", "Pending"),
            ]
        else:
            task_configs = [
                ("Check-in", "Quarterly check-in", 7, "Low", "Pending"),
            ]
        
        for task_type, title, day_offset, task_priority, status in task_configs:
            task_id = str(uuid.uuid4())
            due_at = now + timedelta(days=day_offset)
            completed_at = now - timedelta(hours=2) if status == "Completed" else None
            
            task = {
                "id": task_id,
                "lead_id": lead_id,
                "assigned_rep_id": assigned_rep_id,
                "task_type": task_type,
                "title": title,
                "description": f"{title} for {data['first_name']} {data['last_name']} at {data['company']}",
                "status": status,
                "priority": task_priority,
                "due_at": due_at,
                "completed_at": completed_at,
                "completion_notes": "Completed successfully" if completed_at else None,
                "escalation_count": 0,
                "last_escalated_at": None,
                "created_at": now - timedelta(days=i+1),
                "updated_at": now - timedelta(days=i+1) if not completed_at else completed_at,
            }
            store["tasks"][task_id] = task