from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    EmployeeRequest, EmployeeResponse, EmployeeUpdate, PaginatedEmployeesResponse,
    TrainingCourseRequest, TrainingCourseResponse, TrainingCourseUpdate, PaginatedTrainingCoursesResponse,
    AssignmentRequest, AssignmentResponse, AssignmentUpdate, PaginatedAssignmentsResponse,
    AssignmentRuleRequest, AssignmentRuleResponse, AssignmentRuleUpdate, PaginatedAssignmentRulesResponse,
    DashboardOverviewResponse
)

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Employee endpoints
@router.get("/employees", response_model=PaginatedEmployeesResponse)
def get_employees(
    department: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(store, department, role, status, search, page, page_size)

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(body: EmployeeRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_employee(store, body)

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(id: str, body: EmployeeRequest, store: dict[str, Any] = Depends(get_store)):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.delete("/employees/{id}", status_code=204)
def delete_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_employee(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Employee not found")

# Training Course endpoints
@router.get("/training-courses", response_model=PaginatedTrainingCoursesResponse)
def get_training_courses(
    category: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_training_courses(store, category, status, search, page, page_size)

@router.post("/training-courses", response_model=TrainingCourseResponse, status_code=201)
def create_training_course(body: TrainingCourseRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_training_course(store, body)

@router.get("/training-courses/{id}", response_model=TrainingCourseResponse)
def get_training_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_training_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Training course not found")
    return course

@router.put("/training-courses/{id}", response_model=TrainingCourseResponse)
def update_training_course(id: str, body: TrainingCourseRequest, store: dict[str, Any] = Depends(get_store)):
    course = core.update_training_course(store, id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Training course not found")
    return course

@router.delete("/training-courses/{id}", status_code=204)
def delete_training_course(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_training_course(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Training course not found")

# Assignment endpoints
@router.get("/assignments", response_model=PaginatedAssignmentsResponse)
def get_assignments(
    employee_id: Optional[str] = None,
    course_id: Optional[str] = None,
    status: Optional[str] = None,
    due_date_from: Optional[str] = None,
    due_date_to: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_assignments(store, employee_id, course_id, status, due_date_from, due_date_to, page, page_size)

@router.post("/assignments", response_model=AssignmentResponse, status_code=201)
def create_assignment(body: AssignmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_assignment(store, body)

@router.get("/assignments/{id}", response_model=AssignmentResponse)
def get_assignment(id: str, store: dict[str, Any] = Depends(get_store)):
    assignment = core.get_assignment(store, id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment

@router.put("/assignments/{id}", response_model=AssignmentResponse)
def update_assignment(id: str, body: AssignmentRequest, store: dict[str, Any] = Depends(get_store)):
    assignment = core.update_assignment(store, id, body)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment

@router.delete("/assignments/{id}", status_code=204)
def delete_assignment(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_assignment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Assignment not found")

# Assignment Rule endpoints
@router.get("/assignment-rules", response_model=PaginatedAssignmentRulesResponse)
def get_assignment_rules(
    course_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_assignment_rules(store, course_id, status, page, page_size)

@router.post("/assignment-rules", response_model=AssignmentRuleResponse, status_code=201)
def create_assignment_rule(body: AssignmentRuleRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_assignment_rule(store, body)

@router.get("/assignment-rules/{id}", response_model=AssignmentRuleResponse)
def get_assignment_rule(id: str, store: dict[str, Any] = Depends(get_store)):
    rule = core.get_assignment_rule(store, id)
    if not rule:
        raise HTTPException(status_code=404, detail="Assignment rule not found")
    return rule

@router.put("/assignment-rules/{id}", response_model=AssignmentRuleResponse)
def update_assignment_rule(id: str, body: AssignmentRuleRequest, store: dict[str, Any] = Depends(get_store)):
    rule = core.update_assignment_rule(store, id, body)
    if not rule:
        raise HTTPException(status_code=404, detail="Assignment rule not found")
    return rule

@router.delete("/assignment-rules/{id}", status_code=204)
def delete_assignment_rule(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_assignment_rule(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Assignment rule not found")

# Dashboard endpoint
@router.get("/dashboard/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(
    department: Optional[str] = None,
    date_range: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_overview(store, department, date_range)