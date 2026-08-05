import uuid
from datetime import date, datetime, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import (
    EmployeeRequest, CourseRequest, EnrollmentRequest, EnrollmentUpdateRequest,
    EscalationUpdateRequest, DashboardMetrics, CourseMetric, DepartmentMetric,
    BatchEnrollmentResponse
)

# Collection names
EMPLOYEES = "employees"
COURSES = "courses"
ENROLLMENTS = "enrollments"
ESCALATIONS = "escalations"

# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeRequest) -> dict:
    # Check for unique employee_id
    for employee in store[EMPLOYEES].values():
        if employee["employee_id"] == data.employee_id:
            raise HTTPException(status_code=422, detail="Employee ID already exists")
    
    # Check for unique email
    for employee in store[EMPLOYEES].values():
        if employee["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate manager_email exists if provided
    if data.manager_email:
        manager_exists = any(
            emp["email"] == data.manager_email 
            for emp in store[EMPLOYEES].values()
        )
        if not manager_exists:
            raise HTTPException(status_code=422, detail="Manager email does not exist")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][record_id] = record
    return record

def get_employees(store: dict[str, Any], search: str = None, department: str = None, 
                  employment_status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EMPLOYEES].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in (i.get("first_name", "") + " " + i.get("last_name", "")).lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Department filter
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Employment status filter
    if employment_status:
        items = [i for i in items if i.get("employment_status") == employment_status]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "employees": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    return store[EMPLOYEES].get(employee_id)

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeRequest) -> Optional[dict]:
    record = store[EMPLOYEES].get(employee_id)
    if not record:
        return None
    
    # Check for unique email (excluding current record)
    for emp_id, employee in store[EMPLOYEES].items():
        if emp_id != employee_id and employee["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate manager_email exists if provided
    if data.manager_email:
        manager_exists = any(
            emp["email"] == data.manager_email 
            for emp in store[EMPLOYEES].values()
        )
        if not manager_exists:
            raise HTTPException(status_code=422, detail="Manager email does not exist")
    
    # Employee ID is immutable after creation
    update_data = data.model_dump()
    if update_data["employee_id"] != record["employee_id"]:
        raise HTTPException(status_code=422, detail="Employee ID cannot be changed")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    record = store[EMPLOYEES].get(employee_id)
    if not record:
        return False
    
    # Soft delete by setting employment_status to 'terminated'
    record["employment_status"] = "terminated"
    record["updated_at"] = datetime.utcnow()
    return True

# Course functions
def create_course(store: dict[str, Any], data: CourseRequest) -> dict:
    # Check for unique course_code
    for course in store[COURSES].values():
        if course["course_code"] == data.course_code:
            raise HTTPException(status_code=422, detail="Course code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[COURSES][record_id] = record
    return record

def get_courses(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[COURSES].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("course_code", "").lower()
        ]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "courses": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    return store[COURSES].get(course_id)

def update_course(store: dict[str, Any], course_id: str, data: CourseRequest) -> Optional[dict]:
    record = store[COURSES].get(course_id)
    if not record:
        return None
    
    # Check for unique course_code (excluding current record)
    for c_id, course in store[COURSES].items():
        if c_id != course_id and course["course_code"] == data.course_code:
            raise HTTPException(status_code=422, detail="Course code already exists")
    
    # Course code is immutable after creation
    update_data = data.model_dump()
    if update_data["course_code"] != record["course_code"]:
        raise HTTPException(status_code=422, detail="Course code cannot be changed")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Enrollment functions
def _enrich_enrollment(store: dict[str, Any], enrollment: dict) -> dict:
    """Add employee and course details to enrollment"""
    employee = store[EMPLOYEES].get(enrollment["employee_id"])
    course = store[COURSES].get(enrollment["course_id"])
    
    enriched = enrollment.copy()
    
    if employee:
        enriched["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
    else:
        enriched["employee_name"] = "Unknown Employee"
    
    if course:
        enriched["course_name"] = course["name"]
        enriched["course_code"] = course["course_code"]
    else:
        enriched["course_name"] = "Unknown Course"
        enriched["course_code"] = "Unknown"
    
    # Calculate overdue status
    today = date.today()
    due_date = enrollment.get("due_date")
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    
    is_overdue = (
        due_date and 
        due_date < today and 
        enrollment.get("completion_status") != "completed"
    )
    enriched["is_overdue"] = is_overdue
    
    if is_overdue:
        enriched["days_overdue"] = (today - due_date).days
        if enrollment.get("completion_status") != "overdue":
            enrollment["completion_status"] = "overdue"
    else:
        enriched["days_overdue"] = None
    
    return enriched

def create_enrollment(store: dict[str, Any], data: EnrollmentRequest) -> dict:
    # Validate employee exists
    if data.employee_id not in store[EMPLOYEES]:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Validate course exists
    if data.course_id not in store[COURSES]:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check for duplicate enrollment
    for enrollment in store[ENROLLMENTS].values():
        if (enrollment["employee_id"] == data.employee_id and 
            enrollment["course_id"] == data.course_id):
            raise HTTPException(status_code=422, detail="Employee already enrolled in this course")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "completion_status": "not_started",
        "completion_date": None,
        "score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ENROLLMENTS][record_id] = record
    
    return _enrich_enrollment(store, record)

def get_enrollments(store: dict[str, Any], employee_id: str = None, course_id: str = None,
                   completion_status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ENROLLMENTS].values())
    
    # Apply filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if completion_status:
        items = [i for i in items if i.get("completion_status") == completion_status]
    
    # Enrich with employee/course details and update overdue status
    enriched_items = [_enrich_enrollment(store, item) for item in items]
    
    # Sort by created_at descending
    enriched_items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "enrollments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    enrollment = store[ENROLLMENTS].get(enrollment_id)
    if not enrollment:
        return None
    
    return _enrich_enrollment(store, enrollment)

def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdateRequest) -> Optional[dict]:
    record = store[ENROLLMENTS].get(enrollment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_enrollment(store, record)

def batch_enroll(store: dict[str, Any], enrollments: List[EnrollmentRequest]) -> BatchEnrollmentResponse:
    successful = 0
    failed = 0
    errors = []
    
    for i, enrollment_data in enumerate(enrollments):
        try:
            create_enrollment(store, enrollment_data)
            successful += 1
        except Exception as e:
            failed += 1
            errors.append({
                "index": i,
                "error": str(e)
            })
    
    return BatchEnrollmentResponse(
        successful=successful,
        failed=failed,
        errors=errors
    )

# Dashboard functions
def get_dashboard_metrics(store: dict[str, Any], department: str = None, course_id: str = None) -> DashboardMetrics:
    enrollments = list(store[ENROLLMENTS].values())
    employees = store[EMPLOYEES]
    courses = store[COURSES]
    
    # Filter by department if specified
    if department:
        employee_ids_in_dept = [
            emp_id for emp_id, emp in employees.items()
            if emp.get("department") == department
        ]
        enrollments = [
            e for e in enrollments
            if e.get("employee_id") in employee_ids_in_dept
        ]
    
    # Filter by course if specified
    if course_id:
        enrollments = [e for e in enrollments if e.get("course_id") == course_id]
    
    # Update overdue status
    today = date.today()
    for enrollment in enrollments:
        due_date = enrollment.get("due_date")
        if isinstance(due_date, str):
            due_date = date.fromisoformat(due_date)
        
        if (due_date and due_date < today and 
            enrollment.get("completion_status") != "completed"):
            enrollment["completion_status"] = "overdue"
    
    total_enrollments = len(enrollments)
    completed_enrollments = len([e for e in enrollments if e.get("completion_status") == "completed"])
    overdue_enrollments = len([e for e in enrollments if e.get("completion_status") == "overdue"])
    
    overall_completion_rate = (completed_enrollments / total_enrollments * 100) if total_enrollments > 0 else 0.0
    
    # At-risk employees (employees with overdue enrollments)
    at_risk_employee_ids = set(e["employee_id"] for e in enrollments if e.get("completion_status") == "overdue")
    at_risk_employees = len(at_risk_employee_ids)
    
    # By course metrics
    course_metrics = {}
    for enrollment in enrollments:
        course_id = enrollment.get("course_id")
        if course_id not in course_metrics:
            course = courses.get(course_id, {})
            course_metrics[course_id] = {
                "course_code": course.get("course_code", "Unknown"),
                "course_name": course.get("name", "Unknown"),
                "total": 0,
                "completed": 0,
                "overdue": 0
            }
        
        course_metrics[course_id]["total"] += 1
        if enrollment.get("completion_status") == "completed":
            course_metrics[course_id]["completed"] += 1
        elif enrollment.get("completion_status") == "overdue":
            course_metrics[course_id]["overdue"] += 1
    
    by_course = []
    for metrics in course_metrics.values():
        completion_rate = (metrics["completed"] / metrics["total"] * 100) if metrics["total"] > 0 else 0.0
        by_course.append(CourseMetric(
            course_code=metrics["course_code"],
            course_name=metrics["course_name"],
            completion_rate=completion_rate,
            total=metrics["total"],
            completed=metrics["completed"],
            overdue=metrics["overdue"]
        ))
    
    # By department metrics (only if not already filtered by department)
    by_department = []
    if not department:
        dept_metrics = {}
        for enrollment in enrollments:
            employee_id = enrollment.get("employee_id")
            employee = employees.get(employee_id, {})
            dept = employee.get("department", "Unknown")
            
            if dept not in dept_metrics:
                dept_metrics[dept] = {"total": 0, "completed": 0, "overdue": 0}
            
            dept_metrics[dept]["total"] += 1
            if enrollment.get("completion_status") == "completed":
                dept_metrics[dept]["completed"] += 1
            elif enrollment.get("completion_status") == "overdue":
                dept_metrics[dept]["overdue"] += 1
        
        for dept, metrics in dept_metrics.items():
            completion_rate = (metrics["completed"] / metrics["total"] * 100) if metrics["total"] > 0 else 0.0
            by_department.append(DepartmentMetric(
                department=dept,
                completion_rate=completion_rate,
                total=metrics["total"],
                completed=metrics["completed"],
                overdue=metrics["overdue"]
            ))
    
    return DashboardMetrics(
        overall_completion_rate=overall_completion_rate,
        total_enrollments=total_enrollments,
        completed_enrollments=completed_enrollments,
        overdue_enrollments=overdue_enrollments,
        at_risk_employees=at_risk_employees,
        by_course=by_course,
        by_department=by_department
    )

# Escalation functions
def _enrich_escalation(store: dict[str, Any], escalation: dict) -> dict:
    """Add enrollment, employee and course details to escalation"""
    enrollment = store[ENROLLMENTS].get(escalation["enrollment_id"])
    enriched = escalation.copy()
    
    if enrollment:
        employee = store[EMPLOYEES].get(enrollment["employee_id"])
        course = store[COURSES].get(enrollment["course_id"])
        
        if employee:
            enriched["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
        else:
            enriched["employee_name"] = "Unknown Employee"
        
        if course:
            enriched["course_name"] = course["name"]
            enriched["course_code"] = course["course_code"]
        else:
            enriched["course_name"] = "Unknown Course"
            enriched["course_code"] = "Unknown"
        
        # Calculate days overdue
        today = date.today()
        due_date = enrollment.get("due_date")
        if isinstance(due_date, str):
            due_date = date.fromisoformat(due_date)
        
        if due_date and due_date < today:
            enriched["days_overdue"] = (today - due_date).days
        else:
            enriched["days_overdue"] = 0
    else:
        enriched["employee_name"] = "Unknown Employee"
        enriched["course_name"] = "Unknown Course"
        enriched["course_code"] = "Unknown"
        enriched["days_overdue"] = 0
    
    return enriched

def get_escalations(store: dict[str, Any], escalation_level: int = None, manager_email: str = None,
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ESCALATIONS].values())
    
    # Apply filters
    if escalation_level is not None:
        items = [i for i in items if i.get("escalation_level") == escalation_level]
    
    if manager_email:
        items = [i for i in items if i.get("manager_email") == manager_email]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Enrich with enrollment/employee/course details
    enriched_items = [_enrich_escalation(store, item) for item in items]
    
    # Sort by created_at descending
    enriched_items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "escalations": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_escalation(store: dict[str, Any], escalation_id: str) -> Optional[dict]:
    escalation = store[ESCALATIONS].get(escalation_id)
    if not escalation:
        return None
    
    return _enrich_escalation(store, escalation)

def update_escalation(store: dict[str, Any], escalation_id: str, data: EscalationUpdateRequest) -> Optional[dict]:
    record = store[ESCALATIONS].get(escalation_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_escalation(store, record)

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed employees
    if not store[EMPLOYEES]:
        employees_data = [
            {
                "employee_id": "EMP001",
                "email": "john.doe@company.com",
                "first_name": "John",
                "last_name": "Doe",
                "manager_email": None,
                "department": "Engineering",
                "job_role": "Senior Developer",
                "employment_status": "active",
                "start_date": date(2020, 1, 15),
                "end_date": None
            },
            {
                "employee_id": "EMP002", 
                "email": "jane.smith@company.com",
                "first_name": "Jane",
                "last_name": "Smith",
                "manager_email": "john.doe@company.com",
                "department": "Engineering",
                "job_role": "Junior Developer",
                "employment_status": "active",
                "start_date": date(2021, 6, 1),
                "end_date": None
            },
            {
                "employee_id": "EMP003",
                "email": "mike.johnson@company.com", 
                "first_name": "Mike",
                "last_name": "Johnson",
                "manager_email": None,
                "department": "Marketing",
                "job_role": "Marketing Manager",
                "employment_status": "active",
                "start_date": date(2019, 3, 10),
                "end_date": None
            },
            {
                "employee_id": "EMP004",
                "email": "sarah.wilson@company.com",
                "first_name": "Sarah", 
                "last_name": "Wilson",
                "manager_email": "mike.johnson@company.com",
                "department": "Marketing",
                "job_role": "Content Specialist",
                "employment_status": "active",
                "start_date": date(2022, 9, 5),
                "end_date": None
            },
            {
                "employee_id": "EMP005",
                "email": "david.brown@company.com",
                "first_name": "David",
                "last_name": "Brown", 
                "manager_email": None,
                "department": "HR",
                "job_role": "HR Director",
                "employment_status": "active",
                "start_date": date(2018, 7, 20),
                "end_date": None
            }
        ]
        
        for emp_data in employees_data:
            create_employee(store, EmployeeRequest(**emp_data))
    
    # Seed courses
    if not store[COURSES]:
        courses_data = [
            {
                "course_code": "SEC101",
                "name": "Information Security Fundamentals",
                "description": "Basic information security training covering password management, phishing awareness, and data protection.",
                "due_days_offset": 30,
                "is_mandatory": True
            },
            {
                "course_code": "COMP201",
                "name": "Compliance and Ethics Training", 
                "description": "Annual compliance training covering company policies, ethics guidelines, and regulatory requirements.",
                "due_days_offset": 45,
                "is_mandatory": True
            },
            {
                "course_code": "SAFE301",
                "name": "Workplace Safety Certification",
                "description": "Comprehensive workplace safety training including emergency procedures and hazard identification.",
                "due_days_offset": 60,
                "is_mandatory": True
            },
            {
                "course_code": "DEV401",
                "name": "Advanced Software Development",
                "description": "Advanced programming concepts and best practices for senior developers.",
                "due_days_offset": 90,
                "is_mandatory": False
            }
        ]
        
        for course_data in courses_data:
            create_course(store, CourseRequest(**course_data))
    
    # Seed enrollments
    if not store[ENROLLMENTS]:
        # Get employee and course IDs
        employee_ids = list(store[EMPLOYEES].keys())
        course_ids = list(store[COURSES].keys())
        
        if employee_ids and course_ids:
            today = date.today()
            enrollments_data = [
                # John Doe enrollments
                {
                    "employee_id": employee_ids[0],
                    "course_id": course_ids[0],  # SEC101
                    "assigned_date": today - timedelta(days=20),
                    "due_date": today + timedelta(days=10)
                },
                {
                    "employee_id": employee_ids[0],
                    "course_id": course_ids[1],  # COMP201
                    "assigned_date": today - timedelta(days=50),
                    "due_date": today - timedelta(days=5)  # Overdue
                },
                # Jane Smith enrollments
                {
                    "employee_id": employee_ids[1],
                    "course_id": course_ids[0],  # SEC101
                    "assigned_date": today - timedelta(days=35),
                    "due_date": today - timedelta(days=5)  # Overdue
                },
                {
                    "employee_id": employee_ids[1],
                    "course_id": course_ids[3],  # DEV401
                    "assigned_date": today - timedelta(days=10),
                    "due_date": today + timedelta(days=80)
                },
                # Mike Johnson enrollments
                {
                    "employee_id": employee_ids[2],
                    "course_id": course_ids[1],  # COMP201
                    "assigned_date": today - timedelta(days=15),
                    "due_date": today + timedelta(days=30)
                }
            ]
            
            for enrollment_data in enrollments_data:
                create_enrollment(store, EnrollmentRequest(**enrollment_data))
    
    # Seed escalations
    if not store[ESCALATIONS]:
        enrollment_ids = list(store[ENROLLMENTS].keys())
        
        if enrollment_ids:
            escalations_data = [
                {
                    "id": str(uuid.uuid4()),
                    "enrollment_id": enrollment_ids[1],  # John's overdue COMP201
                    "escalation_level": 1,
                    "manager_email": "david.brown@company.com",
                    "escalated_date": date.today() - timedelta(days=2),
                    "status": "pending",
                    "notes": None,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "enrollment_id": enrollment_ids[2],  # Jane's overdue SEC101
                    "escalation_level": 2,
                    "manager_email": "john.doe@company.com",
                    "escalated_date": date.today() - timedelta(days=7),
                    "status": "acknowledged",
                    "notes": "Manager contacted employee directly",
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            ]
            
            for escalation_data in escalations_data:
                store[ESCALATIONS][escalation_data["id"]] = escalation_data