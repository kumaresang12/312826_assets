import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    EmployeeCreate, EmployeeUpdate,
    TaskCreate, TaskUpdate,
    DocumentCreate, DocumentUpdate
)
from src.database import get_store


def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store["employees"])
    return f"EMP-{count + 1:04d}"


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store["tasks"])
    return f"TSK-{count + 1:04d}"


def _compute_days_until_start(start_date: date) -> int:
    today = date.today()
    return (start_date - today).days


def _compute_completion_percentage(store: dict[str, Any], employee_id: str) -> int:
    tasks = [t for t in store["tasks"].values() if t.get("employee_id") == employee_id]
    documents = [d for d in store["documents"].values() if d.get("employee_id") == employee_id]
    
    total_tasks = len(tasks)
    completed_tasks = len([t for t in tasks if t.get("status") == "completed"])
    
    total_documents = len(documents)
    verified_documents = len([d for d in documents if d.get("status") == "verified"])
    
    task_percentage = (completed_tasks / total_tasks * 50) if total_tasks > 0 else 25
    document_percentage = (verified_documents / total_documents * 50) if total_documents > 0 else 25
    
    return int(task_percentage + document_percentage)


def _get_employee_name(store: dict[str, Any], employee_id: str) -> str:
    employee = store["employees"].get(employee_id)
    if employee:
        return f"{employee.get('first_name', '')} {employee.get('last_name', '')}"
    return ""


def _is_task_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if due_date:
        if isinstance(due_date, str):
            due_date = datetime.fromisoformat(due_date.replace("Z", "")).date()
        elif isinstance(due_date, datetime):
            due_date = due_date.date()
        return due_date < date.today()
    return False


def _enrich_employee(store: dict[str, Any], employee: dict) -> dict:
    start_date = employee.get("start_date")
    if isinstance(start_date, str):
        start_date = datetime.fromisoformat(start_date).date()
    elif isinstance(start_date, datetime):
        start_date = start_date.date()
    
    enriched = dict(employee)
    enriched["days_until_start"] = _compute_days_until_start(start_date)
    enriched["completion_percentage"] = _compute_completion_percentage(store, employee["id"])
    return enriched


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    enriched["employee_name"] = _get_employee_name(store, task.get("employee_id", ""))
    enriched["is_overdue"] = _is_task_overdue(task)
    return enriched


def _enrich_document(store: dict[str, Any], document: dict) -> dict:
    enriched = dict(document)
    enriched["employee_name"] = _get_employee_name(store, document.get("employee_id", ""))
    return enriched


# Employee Functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    # Check for duplicate email
    for emp in store["employees"].values():
        if emp.get("email", "").lower() == data.email.lower():
            return {"error": True, "status_code": 422, "message": "Employee with this email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "employee_number": _next_employee_number(store),
        **data.model_dump(),
        "onboarding_status": "pending",
        "gate1_cleared": False,
        "gate1_cleared_at": None,
        "gate2_cleared": False,
        "gate2_cleared_at": None,
        "gate3_cleared": False,
        "gate3_cleared_at": None,
        "gate4_cleared": False,
        "gate4_cleared_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["employees"][record_id] = record
    return _enrich_employee(store, record)


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    record = store["employees"].get(employee_id)
    if record:
        return _enrich_employee(store, record)
    return None


def get_employees(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    department: str = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["employees"].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("onboarding_status") == status]
    
    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        return str(val)
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched_items = [_enrich_employee(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    record = store["employees"].get(employee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate if changing to completed status, all gates must be cleared
    if update_data.get("onboarding_status") == "completed":
        if not all([record.get("gate1_cleared"), record.get("gate2_cleared"), 
                    record.get("gate3_cleared"), record.get("gate4_cleared")]):
            return {"error": True, "status_code": 422, "message": "Cannot complete onboarding - all gates must be cleared"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_employee(store, record)


def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store["employees"]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [tid for tid, t in store["tasks"].items() if t.get("employee_id") == employee_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    
    # Cascade delete documents
    docs_to_delete = [did for did, d in store["documents"].items() if d.get("employee_id") == employee_id]
    for did in docs_to_delete:
        del store["documents"][did]
    
    del store["employees"][employee_id]
    return True


def approve_gate(store: dict[str, Any], employee_id: str, gate_number: int, notes: Optional[str]) -> Optional[dict]:
    record = store["employees"].get(employee_id)
    if not record:
        return None
    
    if gate_number < 1 or gate_number > 4:
        return {"error": True, "status_code": 422, "message": "Gate number must be between 1 and 4"}
    
    # Check gate ordering
    for i in range(1, gate_number):
        if not record.get(f"gate{i}_cleared"):
            return {"error": True, "status_code": 422, "message": f"Gate {i} must be approved before Gate {gate_number}"}
    
    now = datetime.utcnow()
    record[f"gate{gate_number}_cleared"] = True
    record[f"gate{gate_number}_cleared_at"] = now
    record["updated_at"] = now
    
    # Update onboarding status
    if gate_number == 1:
        record["onboarding_status"] = "in_progress"
    elif gate_number == 4:
        record["onboarding_status"] = "completed"
    
    return _enrich_employee(store, record)


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    # Validate employee exists
    if data.employee_id not in store["employees"]:
        return {"error": True, "status_code": 404, "message": "Employee not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **data.model_dump(),
        "status": "pending",
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tasks"][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if record:
        return _enrich_task(store, record)
    return None


def get_tasks(
    store: dict[str, Any],
    employee_id: str = None,
    status: str = None,
    category: str = None,
    assigned_to: str = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by employee_id
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if assigned_to.lower() in (i.get("assigned_to") or "").lower()]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        if sort_by == "priority":
            priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
            return priority_order.get(item.get("priority"), 4)
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        return str(val)
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched_items = [_enrich_task(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If status changes to completed, set completed_at
    if update_data.get("status") == "completed" and record.get("status") != "completed":
        update_data["completed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


def complete_task(store: dict[str, Any], task_id: str, completion_notes: Optional[str]) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    if record.get("status") == "completed":
        return {"error": True, "status_code": 422, "message": "Task is already completed"}
    
    now = datetime.utcnow()
    record["status"] = "completed"
    record["completed_at"] = now
    record["updated_at"] = now
    
    if completion_notes:
        record["completion_notes"] = completion_notes
    
    return _enrich_task(store, record)


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Validate employee exists
    if data.employee_id not in store["employees"]:
        return {"error": True, "status_code": 404, "message": "Employee not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "rejection_reason": None,
        "verified_by": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["documents"][record_id] = record
    return _enrich_document(store, record)


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if record:
        return _enrich_document(store, record)
    return None


def get_documents(
    store: dict[str, Any],
    employee_id: str = None,
    document_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["documents"].values())
    
    # Filter by employee_id
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        return str(val)
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched_items = [_enrich_document(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Status cannot go back from verified to pending
    if record.get("status") == "verified" and update_data.get("status") == "pending":
        return {"error": True, "status_code": 422, "message": "Cannot change verified document status back to pending"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_document(store, record)


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


def verify_document(store: dict[str, Any], document_id: str, action: str, rejection_reason: Optional[str]) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    if record.get("status") != "submitted":
        return {"error": True, "status_code": 422, "message": "Document must be in 'submitted' status to verify or reject"}
    
    now = datetime.utcnow()
    
    if action == "verify":
        record["status"] = "verified"
        record["verified_at"] = now
        record["verified_by"] = "System"
    elif action == "reject":
        if not rejection_reason:
            return {"error": True, "status_code": 422, "message": "Rejection reason is required"}
        record["status"] = "rejected"
        record["rejection_reason"] = rejection_reason
    
    record["updated_at"] = now
    return _enrich_document(store, record)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    employees = list(store["employees"].values())
    tasks = list(store["tasks"].values())
    documents = list(store["documents"].values())
    
    today = date.today()
    week_from_now = today + timedelta(days=7)
    
    # Active onboardings (not completed)
    active_employees = [e for e in employees if e.get("onboarding_status") != "completed"]
    total_active = len(active_employees)
    
    # Starting this week
    starting_this_week = 0
    for e in employees:
        start_date = e.get("start_date")
        if start_date:
            if isinstance(start_date, str):
                start_date = datetime.fromisoformat(start_date).date()
            elif isinstance(start_date, datetime):
                start_date = start_date.date()
            if today <= start_date <= week_from_now:
                starting_this_week += 1
    
    # Gate pending counts
    gate1_pending = len([e for e in active_employees if not e.get("gate1_cleared")])
    gate2_pending = len([e for e in active_employees if e.get("gate1_cleared") and not e.get("gate2_cleared")])
    
    # Blocked employees
    blocked_employees = len([e for e in employees if e.get("onboarding_status") == "blocked"])
    
    # Overdue tasks
    overdue_tasks = len([t for t in tasks if _is_task_overdue(t)])
    
    # Documents pending review (submitted status)
    documents_pending_review = len([d for d in documents if d.get("status") == "submitted"])
    
    # Completion rate
    total_employees = len(employees)
    completed_employees = len([e for e in employees if e.get("onboarding_status") == "completed"])
    completion_rate = (completed_employees / total_employees * 100) if total_employees > 0 else 0.0
    
    return {
        "total_active_onboardings": total_active,
        "starting_this_week": starting_this_week,
        "gate1_pending": gate1_pending,
        "gate2_pending": gate2_pending,
        "blocked_employees": blocked_employees,
        "overdue_tasks": overdue_tasks,
        "documents_pending_review": documents_pending_review,
        "completion_rate": round(completion_rate, 2),
    }


def get_at_risk_employees(store: dict[str, Any], page: int = 1, page_size: int = 10) -> dict:
    employees = list(store["employees"].values())
    tasks = list(store["tasks"].values())
    
    today = date.today()
    at_risk = []
    
    for emp in employees:
        if emp.get("onboarding_status") == "completed":
            continue
        
        start_date = emp.get("start_date")
        if start_date:
            if isinstance(start_date, str):
                start_date = datetime.fromisoformat(start_date).date()
            elif isinstance(start_date, datetime):
                start_date = start_date.date()
        
        days_until_start = (start_date - today).days if start_date else 999
        
        # Get current gate
        current_gate = 0
        if emp.get("gate4_cleared"):
            current_gate = 4
        elif emp.get("gate3_cleared"):
            current_gate = 3
        elif emp.get("gate2_cleared"):
            current_gate = 2
        elif emp.get("gate1_cleared"):
            current_gate = 1
        
        # Count blocked tasks
        emp_tasks = [t for t in tasks if t.get("employee_id") == emp["id"]]
        blocked_tasks = [t for t in emp_tasks if t.get("status") == "blocked"]
        blocked_count = len(blocked_tasks)
        
        risk_reason = None
        
        # Check risk conditions
        if days_until_start <= 7 and not emp.get("gate1_cleared"):
            risk_reason = "Starting within 7 days but Gate 1 not cleared"
        elif blocked_count > 0:
            risk_reason = f"Has {blocked_count} blocked task(s)"
        elif days_until_start <= 2 and not emp.get("gate2_cleared"):
            risk_reason = "Starting within 2 days but Gate 2 not cleared"
        
        if risk_reason:
            at_risk.append({
                "id": emp["id"],
                "employee_number": emp.get("employee_number", ""),
                "full_name": f"{emp.get('first_name', '')} {emp.get('last_name', '')}",
                "department": emp.get("department", ""),
                "start_date": start_date,
                "days_until_start": days_until_start,
                "risk_reason": risk_reason,
                "current_gate": current_gate,
                "blocked_tasks_count": blocked_count,
            })
    
    # Sort by days_until_start ascending (most urgent first)
    at_risk.sort(key=lambda x: x.get("days_until_start", 999))
    
    # Paginate
    total = len(at_risk)
    start_idx = (page - 1) * page_size
    paginated = at_risk[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["employees"]:
        return
    
    today = date.today()
    
    # Create sample employees
    emp1_data = EmployeeCreate(
        first_name="Sarah",
        last_name="Johnson",
        email="sarah.johnson@company.com",
        phone="555-0101",
        department="engineering",
        job_title="Senior Software Engineer",
        job_level="ic",
        start_date=today + timedelta(days=14),
        manager_name="Michael Chen",
        manager_email="michael.chen@company.com",
        work_location="hybrid"
    )
    emp1 = create_employee(store, emp1_data)
    
    emp2_data = EmployeeCreate(
        first_name="James",
        last_name="Wilson",
        email="james.wilson@company.com",
        phone="555-0102",
        department="sales",
        job_title="Account Executive",
        job_level="ic",
        start_date=today + timedelta(days=5),
        manager_name="Lisa Park",
        manager_email="lisa.park@company.com",
        work_location="remote"
    )
    emp2 = create_employee(store, emp2_data)
    
    emp3_data = EmployeeCreate(
        first_name="Emily",
        last_name="Davis",
        email="emily.davis@company.com",
        phone="555-0103",
        department="hr",
        job_title="HR Business Partner",
        job_level="manager",
        start_date=today + timedelta(days=21),
        manager_name="Robert Taylor",
        manager_email="robert.taylor@company.com",
        work_location="office"
    )
    emp3 = create_employee(store, emp3_data)
    
    emp4_data = EmployeeCreate(
        first_name="David",
        last_name="Martinez",
        email="david.martinez@company.com",
        phone="555-0104",
        department="finance",
        job_title="Financial Analyst",
        job_level="ic",
        start_date=today + timedelta(days=3),
        manager_name="Jennifer Brown",
        manager_email="jennifer.brown@company.com",
        work_location="hybrid"
    )
    emp4 = create_employee(store, emp4_data)
    
    # Approve Gate 1 for emp2 (James)
    if not isinstance(emp2, dict) or not emp2.get("error"):
        approve_gate(store, emp2["id"], 1, "Initial paperwork completed")
    
    # Create sample tasks
    task1_data = TaskCreate(
        employee_id=emp1["id"] if not isinstance(emp1, dict) or not emp1.get("error") else "",
        title="Complete I-9 Section 1",
        description="Employee must complete Section 1 of Form I-9 before start date",
        category="document",
        priority="high",
        due_date=today + timedelta(days=10),
        assigned_to="HR Operations Team",
        assigned_role="hr_operations"
    )
    if emp1 and (not isinstance(emp1, dict) or not emp1.get("error")):
        create_task(store, task1_data)
    
    task2_data = TaskCreate(
        employee_id=emp1["id"] if not isinstance(emp1, dict) or not emp1.get("error") else "",
        title="Set up workstation",
        description="Provision laptop, monitors, and peripherals",
        category="equipment",
        priority="medium",
        due_date=today + timedelta(days=12),
        assigned_to="IT Support",
        assigned_role="it_operations"
    )
    if emp1 and (not isinstance(emp1, dict) or not emp1.get("error")):
        create_task(store, task2_data)
    
    task3_data = TaskCreate(
        employee_id=emp2["id"] if not isinstance(emp2, dict) or not emp2.get("error") else "",
        title="Create user accounts",
        description="Set up email, Slack, and system access",
        category="provisioning",
        priority="critical",
        due_date=today + timedelta(days=3),
        assigned_to="IT Security",
        assigned_role="it_security"
    )
    if emp2 and (not isinstance(emp2, dict) or not emp2.get("error")):
        create_task(store, task3_data)
    
    task4_data = TaskCreate(
        employee_id=emp4["id"] if not isinstance(emp4, dict) or not emp4.get("error") else "",
        title="Schedule orientation meeting",
        description="Coordinate with hiring manager for first day orientation",
        category="orientation",
        priority="high",
        due_date=today + timedelta(days=1),
        assigned_to="HR Coordinator",
        assigned_role="hr_operations"
    )
    if emp4 and (not isinstance(emp4, dict) or not emp4.get("error")):
        task4 = create_task(store, task4_data)
        # Mark as blocked to show in at-risk
        if task4 and (not isinstance(task4, dict) or not task4.get("error")):
            update_task(store, task4["id"], TaskUpdate(status="blocked"))
    
    # Create sample documents
    doc1_data = DocumentCreate(
        employee_id=emp1["id"] if not isinstance(emp1, dict) or not emp1.get("error") else "",
        document_type="i9_section1",
        file_name="i9_section1_sarah_johnson.pdf",
        file_url="/documents/i9_section1_sarah_johnson.pdf",
        notes="Awaiting employee completion"
    )
    if emp1 and (not isinstance(emp1, dict) or not emp1.get("error")):
        create_document(store, doc1_data)
    
    doc2_data = DocumentCreate(
        employee_id=emp2["id"] if not isinstance(emp2, dict) or not emp2.get("error") else "",
        document_type="w4",
        file_name="w4_james_wilson.pdf",
        file_url="/documents/w4_james_wilson.pdf",
        notes="Tax withholding form"
    )
    if emp2 and (not isinstance(emp2, dict) or not emp2.get("error")):
        doc2 = create_document(store, doc2_data)
        # Update to submitted status
        if doc2 and (not isinstance(doc2, dict) or not doc2.get("error")):
            update_document(store, doc2["id"], DocumentUpdate(status="submitted"))
    
    doc3_data = DocumentCreate(
        employee_id=emp2["id"] if not isinstance(emp2, dict) or not emp2.get("error") else "",
        document_type="direct_deposit",
        file_name="direct_deposit_james_wilson.pdf",
        file_url="/documents/direct_deposit_james_wilson.pdf",
        notes="Bank account information"
    )
    if emp2 and (not isinstance(emp2, dict) or not emp2.get("error")):
        doc3 = create_document(store, doc3_data)
        if doc3 and (not isinstance(doc3, dict) or not doc3.get("error")):
            update_document(store, doc3["id"], DocumentUpdate(status="submitted"))
    
    doc4_data = DocumentCreate(
        employee_id=emp3["id"] if not isinstance(emp3, dict) or not emp3.get("error") else "",
        document_type="background_check",
        file_name="background_check_emily_davis.pdf",
        file_url="/documents/background_check_emily_davis.pdf",
        notes="Background check authorization form"
    )
    if emp3 and (not isinstance(emp3, dict) or not emp3.get("error")):
        create_document(store, doc4_data)