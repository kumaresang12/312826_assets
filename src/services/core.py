import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    EmployeeRequest, EmployeeUpdate, TrainingCourseRequest, TrainingCourseUpdate,
    AssignmentRequest, AssignmentUpdate, AssignmentRuleRequest, AssignmentRuleUpdate
)
from src.database import get_store

_EMPLOYEES = "employees"
_TRAINING_COURSES = "training_courses"
_ASSIGNMENTS = "assignments"
_ASSIGNMENT_RULES = "assignment_rules"

def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store[_EMPLOYEES])
    return f"EMP-{count + 1:06d}"

def _next_assignment_number(store: dict[str, Any]) -> str:
    count = len(store[_ASSIGNMENTS])
    return f"ASN-{count + 1:06d}"

def _compute_assignment_status(assignment: dict) -> str:
    if assignment.get("completed_at"):
        return "COMPLETED"
    
    today = date.today()
    due_date = assignment.get("due_date")
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    
    if due_date and due_date < today:
        return "OVERDUE"
    
    return "ASSIGNED"

def _compute_is_overdue(assignment: dict) -> bool:
    if assignment.get("completed_at"):
        return False
    
    today = date.today()
    due_date = assignment.get("due_date")
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    
    return due_date and due_date < today

# Employee CRUD
def create_employee(store: dict[str, Any], data: EmployeeRequest) -> dict:
    # Check email uniqueness
    for employee in store[_EMPLOYEES].values():
        if employee["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate manager_id exists if provided
    if data.manager_id and data.manager_id not in store[_EMPLOYEES]:
        raise HTTPException(status_code=404, detail="Manager not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    employee_data = data.model_dump()
    if not employee_data.get("employee_number"):
        employee_data["employee_number"] = _next_employee_number(store)
    
    record = {
        "id": record_id,
        **employee_data,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_EMPLOYEES][record_id] = record
    return record

def get_employees(store: dict[str, Any], department: str = None, role: str = None, 
                 status: str = None, search: str = None, page: int = 1, page_size: int = 25) -> dict:
    items = list(store[_EMPLOYEES].values())
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if role:
        items = [i for i in items if i.get("role") == role]
        
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("email", "")).lower() or
                search_lower in str(i.get("employee_number", "")).lower()]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    return store[_EMPLOYEES].get(employee_id)

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeRequest) -> Optional[dict]:
    record = store[_EMPLOYEES].get(employee_id)
    if not record:
        return None
    
    # Check email uniqueness excluding current record
    for emp_id, employee in store[_EMPLOYEES].items():
        if emp_id != employee_id and employee["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate manager_id exists if provided
    if data.manager_id and data.manager_id not in store[_EMPLOYEES]:
        raise HTTPException(status_code=404, detail="Manager not found")
    
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["id", "employee_number", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store[_EMPLOYEES]:
        return False
    
    # Soft delete by setting status to TERMINATED
    store[_EMPLOYEES][employee_id]["status"] = "TERMINATED"
    store[_EMPLOYEES][employee_id]["updated_at"] = datetime.utcnow()
    
    # Update assignments status for this employee
    for assignment in store[_ASSIGNMENTS].values():
        if assignment["employee_id"] == employee_id and assignment.get("status") != "COMPLETED":
            assignment["status"] = "OVERDUE"
            assignment["updated_at"] = datetime.utcnow()
    
    return True

# Training Course CRUD
def create_training_course(store: dict[str, Any], data: TrainingCourseRequest) -> dict:
    # Check name uniqueness
    for course in store[_TRAINING_COURSES].values():
        if course["name"] == data.name:
            raise HTTPException(status_code=422, detail="Course name already exists")
    
    # Check lms_course_id uniqueness if provided
    if data.lms_course_id:
        for course in store[_TRAINING_COURSES].values():
            if course.get("lms_course_id") == data.lms_course_id:
                raise HTTPException(status_code=422, detail="LMS course ID already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TRAINING_COURSES][record_id] = record
    return record

def get_training_courses(store: dict[str, Any], category: str = None, status: str = None,
                        search: str = None, page: int = 1, page_size: int = 25) -> dict:
    items = list(store[_TRAINING_COURSES].values())
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_training_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    return store[_TRAINING_COURSES].get(course_id)

def update_training_course(store: dict[str, Any], course_id: str, data: TrainingCourseRequest) -> Optional[dict]:
    record = store[_TRAINING_COURSES].get(course_id)
    if not record:
        return None
    
    # Check name uniqueness excluding current record
    for c_id, course in store[_TRAINING_COURSES].items():
        if c_id != course_id and course["name"] == data.name:
            raise HTTPException(status_code=422, detail="Course name already exists")
    
    # Check lms_course_id uniqueness if provided
    if data.lms_course_id:
        for c_id, course in store[_TRAINING_COURSES].items():
            if c_id != course_id and course.get("lms_course_id") == data.lms_course_id:
                raise HTTPException(status_code=422, detail="LMS course ID already exists")
    
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_training_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store[_TRAINING_COURSES]:
        return False
    
    # Check for active assignments
    for assignment in store[_ASSIGNMENTS].values():
        if assignment["course_id"] == course_id and assignment.get("status") != "COMPLETED":
            raise HTTPException(status_code=422, detail="Cannot delete course with active assignments")
    
    del store[_TRAINING_COURSES][course_id]
    return True

# Assignment CRUD
def create_assignment(store: dict[str, Any], data: AssignmentRequest) -> dict:
    # Validate employee_id exists
    if data.employee_id not in store[_EMPLOYEES]:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate course_id exists
    if data.course_id not in store[_TRAINING_COURSES]:
        raise HTTPException(status_code=404, detail="Training course not found")
    
    # Check for duplicate active assignment
    for assignment in store[_ASSIGNMENTS].values():
        if (assignment["employee_id"] == data.employee_id and 
            assignment["course_id"] == data.course_id and 
            assignment.get("status") != "COMPLETED"):
            raise HTTPException(status_code=422, detail="Active assignment already exists for this employee-course combination")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "assignment_number": _next_assignment_number(store),
        **data.model_dump(),
        "status": "ASSIGNED",
        "completed_at": None,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    # Compute status and is_overdue
    record["status"] = _compute_assignment_status(record)
    record["is_overdue"] = _compute_is_overdue(record)
    
    store[_ASSIGNMENTS][record_id] = record
    return record

def get_assignments(store: dict[str, Any], employee_id: str = None, course_id: str = None,
                   status: str = None, due_date_from: str = None, due_date_to: str = None,
                   page: int = 1, page_size: int = 25) -> dict:
    items = list(store[_ASSIGNMENTS].values())
    
    # Compute status and is_overdue for all assignments
    for item in items:
        item["status"] = _compute_assignment_status(item)
        item["is_overdue"] = _compute_is_overdue(item)
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if due_date_from:
        from_date = datetime.fromisoformat(due_date_from).date()
        items = [i for i in items if 
                i.get("due_date") and 
                (datetime.fromisoformat(str(i["due_date"])).date() if isinstance(i["due_date"], str) else i["due_date"]) >= from_date]
    
    if due_date_to:
        to_date = datetime.fromisoformat(due_date_to).date()
        items = [i for i in items if 
                i.get("due_date") and 
                (datetime.fromisoformat(str(i["due_date"])).date() if isinstance(i["due_date"], str) else i["due_date"]) <= to_date]
    
    # Sort by due_date ASC
    items.sort(key=lambda i: i.get("due_date") or date.min)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_assignment(store: dict[str, Any], assignment_id: str) -> Optional[dict]:
    assignment = store[_ASSIGNMENTS].get(assignment_id)
    if assignment:
        assignment["status"] = _compute_assignment_status(assignment)
        assignment["is_overdue"] = _compute_is_overdue(assignment)
    return assignment

def update_assignment(store: dict[str, Any], assignment_id: str, data: AssignmentRequest) -> Optional[dict]:
    record = store[_ASSIGNMENTS].get(assignment_id)
    if not record:
        return None
    
    # Validate employee_id exists
    if data.employee_id not in store[_EMPLOYEES]:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate course_id exists
    if data.course_id not in store[_TRAINING_COURSES]:
        raise HTTPException(status_code=404, detail="Training course not found")
    
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["id", "assignment_number", "employee_id", "course_id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recompute status
    record["status"] = _compute_assignment_status(record)
    record["is_overdue"] = _compute_is_overdue(record)
    
    return record

def delete_assignment(store: dict[str, Any], assignment_id: str) -> bool:
    if assignment_id not in store[_ASSIGNMENTS]:
        return False
    
    del store[_ASSIGNMENTS][assignment_id]
    return True

# Assignment Rule CRUD
def create_assignment_rule(store: dict[str, Any], data: AssignmentRuleRequest) -> dict:
    # Validate course_id exists
    if data.course_id not in store[_TRAINING_COURSES]:
        raise HTTPException(status_code=404, detail="Training course not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_ASSIGNMENT_RULES][record_id] = record
    return record

def get_assignment_rules(store: dict[str, Any], course_id: str = None, status: str = None,
                        page: int = 1, page_size: int = 25) -> dict:
    items = list(store[_ASSIGNMENT_RULES].values())
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by priority DESC, name ASC
    items.sort(key=lambda i: (-i.get("priority", 50), i.get("name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_assignment_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store[_ASSIGNMENT_RULES].get(rule_id)

def update_assignment_rule(store: dict[str, Any], rule_id: str, data: AssignmentRuleRequest) -> Optional[dict]:
    record = store[_ASSIGNMENT_RULES].get(rule_id)
    if not record:
        return None
    
    # Validate course_id exists
    if data.course_id not in store[_TRAINING_COURSES]:
        raise HTTPException(status_code=404, detail="Training course not found")
    
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_assignment_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store[_ASSIGNMENT_RULES]:
        return False
    
    del store[_ASSIGNMENT_RULES][rule_id]
    return True

# Dashboard
def get_dashboard_overview(store: dict[str, Any], department: str = None, date_range: str = None) -> dict:
    employees = list(store[_EMPLOYEES].values())
    assignments = list(store[_ASSIGNMENTS].values())
    courses = list(store[_TRAINING_COURSES].values())
    rules = list(store[_ASSIGNMENT_RULES].values())
    
    # Filter employees by department if provided
    if department:
        employees = [e for e in employees if e.get("department") == department]
        employee_ids = {e["id"] for e in employees}
        assignments = [a for a in assignments if a.get("employee_id") in employee_ids]
    
    # Compute assignment status for all
    for assignment in assignments:
        assignment["status"] = _compute_assignment_status(assignment)
        assignment["is_overdue"] = _compute_is_overdue(assignment)
    
    total_employees = len([e for e in employees if e.get("status") == "ACTIVE"])
    total_assignments = len(assignments)
    completed_assignments = len([a for a in assignments if a.get("status") == "COMPLETED"])
    overdue_assignments = len([a for a in assignments if a.get("is_overdue")])
    
    completion_rate = (completed_assignments / total_assignments * 100) if total_assignments > 0 else 0
    
    # On-time completion rate (completed before due date)
    on_time_completed = 0
    if completed_assignments > 0:
        for assignment in assignments:
            if (assignment.get("status") == "COMPLETED" and 
                assignment.get("completed_at") and 
                assignment.get("due_date")):
                completed_date = assignment["completed_at"]
                if isinstance(completed_date, str):
                    completed_date = datetime.fromisoformat(completed_date.replace("Z", "+00:00"))
                due_date = assignment["due_date"]
                if isinstance(due_date, str):
                    due_date = datetime.fromisoformat(due_date).date()
                
                if completed_date.date() <= due_date:
                    on_time_completed += 1
    
    on_time_completion_rate = (on_time_completed / completed_assignments * 100) if completed_assignments > 0 else 0
    
    # Average completion days
    total_completion_days = 0
    if completed_assignments > 0:
        for assignment in assignments:
            if (assignment.get("status") == "COMPLETED" and 
                assignment.get("completed_at") and 
                assignment.get("created_at")):
                completed_date = assignment["completed_at"]
                created_date = assignment["created_at"]
                if isinstance(completed_date, str):
                    completed_date = datetime.fromisoformat(completed_date.replace("Z", "+00:00"))
                if isinstance(created_date, str):
                    created_date = datetime.fromisoformat(created_date.replace("Z", "+00:00"))
                
                days = (completed_date - created_date).days
                total_completion_days += days
    
    avg_completion_days = total_completion_days / completed_assignments if completed_assignments > 0 else 0
    
    # Upcoming due in 7 days
    today = date.today()
    seven_days = today + timedelta(days=7)
    upcoming_due_7_days = 0
    for assignment in assignments:
        if (assignment.get("status") not in ["COMPLETED"] and 
            assignment.get("due_date")):
            due_date = assignment["due_date"]
            if isinstance(due_date, str):
                due_date = datetime.fromisoformat(due_date).date()
            
            if today <= due_date <= seven_days:
                upcoming_due_7_days += 1
    
    active_courses = len([c for c in courses if c.get("status") == "ACTIVE"])
    active_rules = len([r for r in rules if r.get("status") == "ACTIVE"])
    
    return {
        "total_employees": total_employees,
        "total_assignments": total_assignments,
        "completed_assignments": completed_assignments,
        "overdue_assignments": overdue_assignments,
        "completion_rate": round(completion_rate, 2),
        "on_time_completion_rate": round(on_time_completion_rate, 2),
        "avg_completion_days": round(avg_completion_days, 2),
        "upcoming_due_7_days": upcoming_due_7_days,
        "active_courses": active_courses,
        "active_rules": active_rules
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed employees
    if not store[_EMPLOYEES]:
        employees_data = [
            {
                "email": "john.smith@company.com",
                "first_name": "John",
                "last_name": "Smith",
                "department": "Engineering",
                "role": "Software Engineer",
                "location": "New York",
                "hire_date": date(2022, 3, 15),
                "data_access_level": "CONFIDENTIAL",
                "status": "ACTIVE"
            },
            {
                "email": "sarah.johnson@company.com",
                "first_name": "Sarah",
                "last_name": "Johnson", 
                "department": "Human Resources",
                "role": "HR Manager",
                "location": "Chicago",
                "hire_date": date(2021, 8, 10),
                "data_access_level": "RESTRICTED",
                "status": "ACTIVE"
            },
            {
                "email": "mike.davis@company.com",
                "first_name": "Mike",
                "last_name": "Davis",
                "department": "Finance",
                "role": "Financial Analyst", 
                "location": "Los Angeles",
                "hire_date": date(2023, 1, 20),
                "data_access_level": "PUBLIC",
                "status": "ACTIVE"
            },
            {
                "email": "emily.brown@company.com",
                "first_name": "Emily",
                "last_name": "Brown",
                "department": "Marketing",
                "role": "Marketing Specialist",
                "location": "Seattle",
                "hire_date": date(2022, 11, 5),
                "data_access_level": "PUBLIC", 
                "status": "ACTIVE"
            }
        ]
        
        for emp_data in employees_data:
            from src.schemas import EmployeeRequest
            employee_req = EmployeeRequest(**emp_data)
            create_employee(store, employee_req)
    
    # Seed training courses
    if not store[_TRAINING_COURSES]:
        courses_data = [
            {
                "name": "Information Security Fundamentals",
                "description": "Basic cybersecurity awareness training covering phishing, password security, and data protection.",
                "category": "Security",
                "duration_minutes": 60,
                "lms_course_id": "SEC-001",
                "lms_url": "https://lms.company.com/courses/security-fundamentals",
                "status": "ACTIVE"
            },
            {
                "name": "Anti-Harassment Training",
                "description": "Workplace harassment prevention and reporting procedures.",
                "category": "HR Compliance",
                "duration_minutes": 45,
                "lms_course_id": "HR-002",
                "lms_url": "https://lms.company.com/courses/anti-harassment",
                "status": "ACTIVE"
            },
            {
                "name": "Financial Compliance Essentials",
                "description": "SOX compliance, financial reporting standards, and ethics training.",
                "category": "Finance",
                "duration_minutes": 90,
                "lms_course_id": "FIN-003",
                "lms_url": "https://lms.company.com/courses/financial-compliance",
                "status": "ACTIVE"
            }
        ]
        
        for course_data in courses_data:
            from src.schemas import TrainingCourseRequest
            course_req = TrainingCourseRequest(**course_data)
            create_training_course(store, course_req)
    
    # Seed assignments
    if not store[_ASSIGNMENTS]:
        employee_ids = list(store[_EMPLOYEES].keys())
        course_ids = list(store[_TRAINING_COURSES].keys())
        
        if employee_ids and course_ids:
            assignments_data = [
                {
                    "employee_id": employee_ids[0],
                    "course_id": course_ids[0], 
                    "due_date": date.today() + timedelta(days=30),
                    "assigned_by": "System Administrator",
                    "notes": "Annual security training requirement",
                    "priority": "HIGH"
                },
                {
                    "employee_id": employee_ids[1],
                    "course_id": course_ids[1],
                    "due_date": date.today() + timedelta(days=15),
                    "assigned_by": "HR Department",
                    "notes": "New employee orientation requirement",
                    "priority": "CRITICAL"
                },
                {
                    "employee_id": employee_ids[2],
                    "course_id": course_ids[2],
                    "due_date": date.today() + timedelta(days=45),
                    "assigned_by": "Compliance Officer",
                    "notes": "Quarterly compliance training",
                    "priority": "MEDIUM"
                }
            ]
            
            for assignment_data in assignments_data:
                from src.schemas import AssignmentRequest
                assignment_req = AssignmentRequest(**assignment_data)
                create_assignment(store, assignment_req)
    
    # Seed assignment rules
    if not store[_ASSIGNMENT_RULES]:
        course_ids = list(store[_TRAINING_COURSES].keys())
        
        if course_ids:
            rules_data = [
                {
                    "name": "New Employee Security Training",
                    "description": "Automatically assign security training to all new employees",
                    "course_id": course_ids[0],
                    "conditions": {
                        "operator": "AND",
                        "conditions": [
                            {"field": "hire_date", "operator": ">=", "value": "30_days_ago"},
                            {"field": "status", "operator": "equals", "value": "ACTIVE"}
                        ]
                    },
                    "due_date_offset_days": 30,
                    "recurrence": "ONCE",
                    "priority": 90,
                    "status": "ACTIVE"
                },
                {
                    "name": "Annual HR Compliance Refresher",
                    "description": "Annual harassment training for all active employees",
                    "course_id": course_ids[1],
                    "conditions": {
                        "operator": "AND", 
                        "conditions": [
                            {"field": "status", "operator": "equals", "value": "ACTIVE"}
                        ]
                    },
                    "due_date_offset_days": 60,
                    "recurrence": "ANNUAL",
                    "priority": 70,
                    "status": "ACTIVE"
                }
            ]
            
            for rule_data in rules_data:
                from src.schemas import AssignmentRuleRequest
                rule_req = AssignmentRuleRequest(**rule_data)
                create_assignment_rule(store, rule_req)