import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    EmployeeCreate, EmployeeUpdate,
    TrainingProgramCreate, TrainingProgramUpdate,
    AssignmentCreate, AssignmentUpdate, AssignmentCompletion, DueDateExtensionRequest,
    EscalationCreate, EscalationUpdate, EscalationResolution
)
from src.database import get_store


# Employee Functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> Optional[dict]:
    employees = store["employees"]
    
    # Check email uniqueness
    for emp in employees.values():
        if emp["email"].lower() == data.email.lower():
            return None
        if emp["employee_number"] == data.employee_number:
            return None
    
    # Verify manager exists if provided
    if data.manager_id and data.manager_id not in employees:
        return {"error": "Manager not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["employees"][record_id] = record
    return record


def list_employees(store: dict[str, Any], search: str = None, department: str = None,
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["employees"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", "").lower(), i.get("first_name", "").lower()))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    return store["employees"].get(employee_id)


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    record = store["employees"].get(employee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email uniqueness if changing
    if "email" in update_data:
        for emp_id, emp in store["employees"].items():
            if emp_id != employee_id and emp["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    # Validate manager exists if provided
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store["employees"]:
            return {"error": "Manager not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store["employees"]:
        return False
    
    # Cascade delete assignments
    assignments_to_delete = [a_id for a_id, a in store["assignments"].items() if a["employee_id"] == employee_id]
    for a_id in assignments_to_delete:
        # Cascade delete escalations for this assignment
        escalations_to_delete = [e_id for e_id, e in store["escalations"].items() if e["assignment_id"] == a_id]
        for e_id in escalations_to_delete:
            del store["escalations"][e_id]
        del store["assignments"][a_id]
    
    del store["employees"][employee_id]
    return True


# Training Program Functions
def create_training_program(store: dict[str, Any], data: TrainingProgramCreate) -> Optional[dict]:
    programs = store["training_programs"]
    
    # Check program_code uniqueness
    for prog in programs.values():
        if prog["program_code"] == data.program_code:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["training_programs"][record_id] = record
    return record


def list_training_programs(store: dict[str, Any], search: str = None, compliance_framework: str = None,
                           is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["training_programs"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("program_code", "").lower()]
    
    if compliance_framework:
        items = [i for i in items if i.get("compliance_framework") == compliance_framework]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("name", "").lower())
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_training_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    return store["training_programs"].get(program_id)


def update_training_program(store: dict[str, Any], program_id: str, data: TrainingProgramUpdate) -> Optional[dict]:
    record = store["training_programs"].get(program_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_training_program(store: dict[str, Any], program_id: str):
    if program_id not in store["training_programs"]:
        return False
    
    # Check for active assignments
    for assignment in store["assignments"].values():
        if assignment["program_id"] == program_id and assignment["status"] != "completed":
            return {"error": "Cannot delete program with active assignments"}
    
    del store["training_programs"][program_id]
    return True


# Assignment Functions
def _enrich_assignment(store: dict[str, Any], assignment: dict) -> dict:
    """Add computed and joined fields to assignment."""
    enriched = dict(assignment)
    
    # Get employee info
    employee = store["employees"].get(assignment["employee_id"])
    if employee:
        enriched["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
    else:
        enriched["employee_name"] = None
    
    # Get program info
    program = store["training_programs"].get(assignment["program_id"])
    if program:
        enriched["program_name"] = program["name"]
        enriched["compliance_framework"] = program["compliance_framework"]
    else:
        enriched["program_name"] = None
        enriched["compliance_framework"] = None
    
    # Compute days_overdue
    today = date.today()
    due_date = assignment["due_date"]
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    
    if assignment["status"] != "completed" and due_date < today:
        enriched["days_overdue"] = (today - due_date).days
    else:
        enriched["days_overdue"] = 0
    
    return enriched


def create_assignment(store: dict[str, Any], data: AssignmentCreate) -> dict:
    # Validate employee exists
    if data.employee_id not in store["employees"]:
        return {"error": "Employee not found"}
    
    # Validate program exists
    if data.program_id not in store["training_programs"]:
        return {"error": "Training program not found"}
    
    assigned_date = data.assigned_date or date.today()
    
    # Validate due_date >= assigned_date
    if data.due_date < assigned_date:
        return {"error": "Due date must be on or after assigned date"}
    
    # Check for duplicate assignment
    for a in store["assignments"].values():
        a_assigned = a["assigned_date"]
        if isinstance(a_assigned, str):
            a_assigned = date.fromisoformat(a_assigned)
        if (a["employee_id"] == data.employee_id and 
            a["program_id"] == data.program_id and 
            a_assigned == assigned_date):
            return {"error": "Duplicate assignment exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "program_id": data.program_id,
        "assigned_date": assigned_date,
        "due_date": data.due_date,
        "status": "not_started",
        "completion_date": None,
        "score": None,
        "time_spent_minutes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["assignments"][record_id] = record
    return _enrich_assignment(store, record)


def list_assignments(store: dict[str, Any], employee_id: str = None, program_id: str = None,
                     status: str = None, compliance_framework: str = None,
                     due_date_from: str = None, due_date_to: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["assignments"].values())
    today = date.today()
    
    # Auto-update status for overdue items
    for item in items:
        due_date = item["due_date"]
        if isinstance(due_date, str):
            due_date = date.fromisoformat(due_date)
        if item["status"] not in ["completed"] and due_date < today:
            item["status"] = "overdue"
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if compliance_framework:
        items = [i for i in items if store["training_programs"].get(i["program_id"], {}).get("compliance_framework") == compliance_framework]
    
    if due_date_from:
        from_date = date.fromisoformat(due_date_from)
        items = [i for i in items if (i["due_date"] if isinstance(i["due_date"], date) else date.fromisoformat(i["due_date"])) >= from_date]
    
    if due_date_to:
        to_date = date.fromisoformat(due_date_to)
        items = [i for i in items if (i["due_date"] if isinstance(i["due_date"], date) else date.fromisoformat(i["due_date"])) <= to_date]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_assignment(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_assignment(store: dict[str, Any], assignment_id: str) -> Optional[dict]:
    assignment = store["assignments"].get(assignment_id)
    if not assignment:
        return None
    return _enrich_assignment(store, assignment)


def update_assignment(store: dict[str, Any], assignment_id: str, data: AssignmentUpdate) -> Optional[dict]:
    record = store["assignments"].get(assignment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_assignment(store, record)


def delete_assignment(store: dict[str, Any], assignment_id: str) -> bool:
    if assignment_id not in store["assignments"]:
        return False
    
    # Cascade delete escalations
    escalations_to_delete = [e_id for e_id, e in store["escalations"].items() if e["assignment_id"] == assignment_id]
    for e_id in escalations_to_delete:
        del store["escalations"][e_id]
    
    del store["assignments"][assignment_id]
    return True


def complete_assignment(store: dict[str, Any], assignment_id: str, data: AssignmentCompletion) -> Optional[dict]:
    record = store["assignments"].get(assignment_id)
    if not record:
        return None
    
    program = store["training_programs"].get(record["program_id"])
    if not program:
        return {"error": "Training program not found"}
    
    # Validate score meets passing_score
    if data.score < program["passing_score"]:
        return {"error": f"Score {data.score} does not meet passing score of {program['passing_score']}"}
    
    # Validate time spent meets duration
    if data.time_spent_minutes < program["duration_minutes"]:
        return {"error": f"Time spent {data.time_spent_minutes} does not meet required duration of {program['duration_minutes']} minutes"}
    
    record["status"] = "completed"
    record["completion_date"] = datetime.utcnow()
    record["score"] = data.score
    record["time_spent_minutes"] = data.time_spent_minutes
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_assignment(store, record)


def extend_assignment_due_date(store: dict[str, Any], assignment_id: str, data: DueDateExtensionRequest) -> Optional[dict]:
    record = store["assignments"].get(assignment_id)
    if not record:
        return None
    
    current_due = record["due_date"]
    if isinstance(current_due, str):
        current_due = date.fromisoformat(current_due)
    
    if data.new_due_date <= current_due:
        return {"error": "New due date must be after current due date"}
    
    record["due_date"] = data.new_due_date
    record["updated_at"] = datetime.utcnow()
    
    # Reset status if it was overdue
    if record["status"] == "overdue" and data.new_due_date >= date.today():
        record["status"] = "in_progress"
    
    return _enrich_assignment(store, record)


# Escalation Functions
def _enrich_escalation(store: dict[str, Any], escalation: dict) -> dict:
    """Add computed and joined fields to escalation."""
    enriched = dict(escalation)
    
    assignment = store["assignments"].get(escalation["assignment_id"])
    if assignment:
        employee = store["employees"].get(assignment["employee_id"])
        program = store["training_programs"].get(assignment["program_id"])
        
        if employee:
            enriched["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
        else:
            enriched["employee_name"] = None
        
        if program:
            enriched["program_name"] = program["name"]
        else:
            enriched["program_name"] = None
        
        # Compute days_overdue
        today = date.today()
        due_date = assignment["due_date"]
        if isinstance(due_date, str):
            due_date = date.fromisoformat(due_date)
        
        if assignment["status"] != "completed" and due_date < today:
            enriched["days_overdue"] = (today - due_date).days
        else:
            enriched["days_overdue"] = 0
    else:
        enriched["employee_name"] = None
        enriched["program_name"] = None
        enriched["days_overdue"] = 0
    
    return enriched


def create_escalation(store: dict[str, Any], data: EscalationCreate) -> dict:
    # Validate assignment exists
    assignment = store["assignments"].get(data.assignment_id)
    if not assignment:
        return {"error": "Assignment not found"}
    
    # Calculate SLA deadline based on tier
    now = datetime.utcnow()
    if data.tier == 1:
        sla_deadline = now + timedelta(days=2)
    elif data.tier == 2:
        sla_deadline = now + timedelta(days=2)
    else:  # tier 3
        sla_deadline = now + timedelta(days=1)
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "assignment_id": data.assignment_id,
        "tier": data.tier,
        "status": "pending",
        "escalated_to": data.escalated_to,
        "escalation_reason": data.escalation_reason,
        "sla_deadline": sla_deadline,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["escalations"][record_id] = record
    return _enrich_escalation(store, record)


def list_escalations(store: dict[str, Any], assignment_id: str = None, tier: int = None,
                     status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["escalations"].values())
    
    if assignment_id:
        items = [i for i in items if i.get("assignment_id") == assignment_id]
    
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_escalation(store, e) for e in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_escalation(store: dict[str, Any], escalation_id: str) -> Optional[dict]:
    escalation = store["escalations"].get(escalation_id)
    if not escalation:
        return None
    return _enrich_escalation(store, escalation)


def update_escalation(store: dict[str, Any], escalation_id: str, data: EscalationUpdate) -> Optional[dict]:
    record = store["escalations"].get(escalation_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_escalation(store, record)


def resolve_escalation(store: dict[str, Any], escalation_id: str, data: EscalationResolution) -> Optional[dict]:
    record = store["escalations"].get(escalation_id)
    if not record:
        return None
    
    if record["status"] == "resolved":
        return {"error": "Escalation is already resolved"}
    
    record["status"] = "resolved"
    record["resolved_at"] = datetime.utcnow()
    record["resolution_notes"] = data.resolution_notes
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_escalation(store, record)


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    today = date.today()
    week_end = today + timedelta(days=7)
    
    # Count active employees
    employees = [e for e in store["employees"].values() if e["status"] == "active"]
    total_employees = len(employees)
    
    # Process assignments
    assignments = list(store["assignments"].values())
    total_assignments = len(assignments)
    
    completed = 0
    overdue = 0
    in_progress = 0
    not_started = 0
    on_time_completed = 0
    due_this_week = 0
    
    for a in assignments:
        due_date = a["due_date"]
        if isinstance(due_date, str):
            due_date = date.fromisoformat(due_date)
        
        status = a["status"]
        
        # Auto-detect overdue
        if status not in ["completed"] and due_date < today:
            status = "overdue"
        
        if status == "completed":
            completed += 1
            # Check if completed on time
            if a.get("completion_date"):
                completion = a["completion_date"]
                if isinstance(completion, str):
                    completion = datetime.fromisoformat(completion.replace("Z", "+00:00"))
                if completion.date() <= due_date:
                    on_time_completed += 1
        elif status == "overdue":
            overdue += 1
        elif status == "in_progress":
            in_progress += 1
        else:
            not_started += 1
        
        # Due this week
        if today <= due_date <= week_end and status != "completed":
            due_this_week += 1
    
    # Completion rates
    overall_completion_rate = (completed / total_assignments * 100) if total_assignments > 0 else 0.0
    on_time_completion_rate = (on_time_completed / completed * 100) if completed > 0 else 0.0
    
    # Pending escalations
    pending_escalations = sum(1 for e in store["escalations"].values() if e["status"] == "pending")
    
    return {
        "total_employees": total_employees,
        "total_assignments": total_assignments,
        "completed_assignments": completed,
        "overdue_assignments": overdue,
        "in_progress_assignments": in_progress,
        "overall_completion_rate": round(overall_completion_rate, 2),
        "on_time_completion_rate": round(on_time_completion_rate, 2),
        "pending_escalations": pending_escalations,
        "assignments_due_this_week": due_this_week
    }


def get_compliance_by_framework(store: dict[str, Any]) -> dict:
    today = date.today()
    frameworks = ["SOX", "HIPAA", "GDPR", "ISO_27001", "OSHA"]
    
    result = []
    
    for framework in frameworks:
        # Get programs for this framework
        program_ids = [p["id"] for p in store["training_programs"].values() 
                       if p["compliance_framework"] == framework]
        
        # Get assignments for these programs
        assignments = [a for a in store["assignments"].values() 
                       if a["program_id"] in program_ids]
        
        total = len(assignments)
        completed = 0
        overdue = 0
        
        for a in assignments:
            due_date = a["due_date"]
            if isinstance(due_date, str):
                due_date = date.fromisoformat(due_date)
            
            if a["status"] == "completed":
                completed += 1
            elif a["status"] != "completed" and due_date < today:
                overdue += 1
        
        compliance_rate = (completed / total * 100) if total > 0 else 0.0
        
        result.append({
            "framework": framework,
            "total_assignments": total,
            "completed": completed,
            "overdue": overdue,
            "compliance_rate": round(compliance_rate, 2)
        })
    
    return {"items": result}


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["employees"]:
        return
    
    # Create employees
    emp1_id = str(uuid.uuid4())
    emp2_id = str(uuid.uuid4())
    emp3_id = str(uuid.uuid4())
    emp4_id = str(uuid.uuid4())
    emp5_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    today = date.today()
    
    store["employees"][emp1_id] = {
        "id": emp1_id,
        "employee_number": "EMP001",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.johnson@company.com",
        "department": "Finance",
        "job_title": "Senior Financial Analyst",
        "manager_id": None,
        "hire_date": today - timedelta(days=730),
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][emp2_id] = {
        "id": emp2_id,
        "employee_number": "EMP002",
        "first_name": "Michael",
        "last_name": "Chen",
        "email": "michael.chen@company.com",
        "department": "IT",
        "job_title": "Security Engineer",
        "manager_id": emp1_id,
        "hire_date": today - timedelta(days=365),
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][emp3_id] = {
        "id": emp3_id,
        "employee_number": "EMP003",
        "first_name": "Emily",
        "last_name": "Rodriguez",
        "email": "emily.rodriguez@company.com",
        "department": "Healthcare Operations",
        "job_title": "Compliance Officer",
        "manager_id": emp1_id,
        "hire_date": today - timedelta(days=540),
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][emp4_id] = {
        "id": emp4_id,
        "employee_number": "EMP004",
        "first_name": "David",
        "last_name": "Williams",
        "email": "david.williams@company.com",
        "department": "Operations",
        "job_title": "Safety Manager",
        "manager_id": None,
        "hire_date": today - timedelta(days=1095),
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["employees"][emp5_id] = {
        "id": emp5_id,
        "employee_number": "EMP005",
        "first_name": "Jennifer",
        "last_name": "Martinez",
        "email": "jennifer.martinez@company.com",
        "department": "Legal",
        "job_title": "Privacy Counsel",
        "manager_id": emp1_id,
        "hire_date": today - timedelta(days=180),
        "status": "on_leave",
        "created_at": now,
        "updated_at": now
    }
    
    # Create training programs
    prog1_id = str(uuid.uuid4())
    prog2_id = str(uuid.uuid4())
    prog3_id = str(uuid.uuid4())
    prog4_id = str(uuid.uuid4())
    prog5_id = str(uuid.uuid4())
    
    store["training_programs"][prog1_id] = {
        "id": prog1_id,
        "program_code": "SOX-101",
        "name": "SOX Compliance Fundamentals",
        "description": "Introduction to Sarbanes-Oxley compliance requirements for financial reporting",
        "compliance_framework": "SOX",
        "duration_minutes": 60,
        "passing_score": 80,
        "validity_months": 12,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["training_programs"][prog2_id] = {
        "id": prog2_id,
        "program_code": "HIPAA-201",
        "name": "HIPAA Privacy and Security",
        "description": "Comprehensive training on HIPAA privacy rules and security standards",
        "compliance_framework": "HIPAA",
        "duration_minutes": 90,
        "passing_score": 85,
        "validity_months": 12,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["training_programs"][prog3_id] = {
        "id": prog3_id,
        "program_code": "GDPR-301",
        "name": "GDPR Data Protection Training",
        "description": "EU General Data Protection Regulation compliance training",
        "compliance_framework": "GDPR",
        "duration_minutes": 75,
        "passing_score": 80,
        "validity_months": 24,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["training_programs"][prog4_id] = {
        "id": prog4_id,
        "program_code": "ISO-401",
        "name": "ISO 27001 Information Security",
        "description": "Information security management system awareness training",
        "compliance_framework": "ISO_27001",
        "duration_minutes": 120,
        "passing_score": 75,
        "validity_months": 12,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["training_programs"][prog5_id] = {
        "id": prog5_id,
        "program_code": "OSHA-501",
        "name": "OSHA Workplace Safety",
        "description": "Occupational safety and health administration compliance training",
        "compliance_framework": "OSHA",
        "duration_minutes": 45,
        "passing_score": 70,
        "validity_months": 12,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    # Create assignments
    assign1_id = str(uuid.uuid4())
    assign2_id = str(uuid.uuid4())
    assign3_id = str(uuid.uuid4())
    assign4_id = str(uuid.uuid4())
    assign5_id = str(uuid.uuid4())
    
    store["assignments"][assign1_id] = {
        "id": assign1_id,
        "employee_id": emp1_id,
        "program_id": prog1_id,
        "assigned_date": today - timedelta(days=30),
        "due_date": today + timedelta(days=15),
        "status": "in_progress",
        "completion_date": None,
        "score": None,
        "time_spent_minutes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store["assignments"][assign2_id] = {
        "id": assign2_id,
        "employee_id": emp2_id,
        "program_id": prog4_id,
        "assigned_date": today - timedelta(days=45),
        "due_date": today - timedelta(days=5),
        "status": "overdue",
        "completion_date": None,
        "score": None,
        "time_spent_minutes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store["assignments"][assign3_id] = {
        "id": assign3_id,
        "employee_id": emp3_id,
        "program_id": prog2_id,
        "assigned_date": today - timedelta(days=60),
        "due_date": today - timedelta(days=10),
        "status": "completed",
        "completion_date": now - timedelta(days=15),
        "score": 92,
        "time_spent_minutes": 95,
        "created_at": now,
        "updated_at": now
    }
    
    store["assignments"][assign4_id] = {
        "id": assign4_id,
        "employee_id": emp4_id,
        "program_id": prog5_id,
        "assigned_date": today - timedelta(days=7),
        "due_date": today + timedelta(days=23),
        "status": "not_started",
        "completion_date": None,
        "score": None,
        "time_spent_minutes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store["assignments"][assign5_id] = {
        "id": assign5_id,
        "employee_id": emp5_id,
        "program_id": prog3_id,
        "assigned_date": today - timedelta(days=14),
        "due_date": today + timedelta(days=5),
        "status": "in_progress",
        "completion_date": None,
        "score": None,
        "time_spent_minutes": None,
        "created_at": now,
        "updated_at": now
    }
    
    # Create escalations
    esc1_id = str(uuid.uuid4())
    
    store["escalations"][esc1_id] = {
        "id": esc1_id,
        "assignment_id": assign2_id,
        "tier": 1,
        "status": "pending",
        "escalated_to": "IT Department Manager",
        "escalation_reason": "Employee has not started required ISO 27001 training despite multiple reminders",
        "sla_deadline": now + timedelta(days=2),
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now
    }