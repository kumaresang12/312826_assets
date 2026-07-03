from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    EmployeeRequest, EmployeeResponse, EmployeeUpdate,
    OnboardingTaskRequest, OnboardingTaskResponse, OnboardingTaskUpdate,
    TaskCompletionRequest,
    WorkflowRequest, WorkflowResponse, WorkflowUpdate
)
from src.services import core

router = APIRouter()

# Employee endpoints
@router.get("/employees")
def get_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="first_name"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(
        store, search=search, department=department, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_employee(store, body)

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(
    id: str,
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.delete("/employees/{id}", status_code=204)
def delete_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_employee(store, id):
        raise HTTPException(status_code=404, detail="Employee not found")

# Onboarding task endpoints
@router.get("/onboarding-tasks")
def get_onboarding_tasks(
    employee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="due_date"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_onboarding_tasks(
        store, employee_id=employee_id, status=status, category=category,
        assignee_id=assignee_id, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )

@router.post("/onboarding-tasks", response_model=OnboardingTaskResponse, status_code=201)
def create_onboarding_task(
    body: OnboardingTaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_onboarding_task(store, body)

@router.get("/onboarding-tasks/{id}", response_model=OnboardingTaskResponse)
def get_onboarding_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_onboarding_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/onboarding-tasks/{id}", response_model=OnboardingTaskResponse)
def update_onboarding_task(
    id: str,
    body: OnboardingTaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_onboarding_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.delete("/onboarding-tasks/{id}", status_code=204)
def delete_onboarding_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_onboarding_task(store, id):
        raise HTTPException(status_code=404, detail="Task not found")

@router.patch("/onboarding-tasks/{id}/complete", response_model=OnboardingTaskResponse)
def complete_onboarding_task(
    id: str,
    body: TaskCompletionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.complete_onboarding_task(store, id, body.completion_notes)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

# Workflow endpoints
@router.get("/workflows")
def get_workflows(
    department: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    active: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="name"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_workflows(
        store, department=department, role=role, active=active,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(
    body: WorkflowRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_workflow(store, body)

@router.get("/workflows/{id}", response_model=WorkflowResponse)
def get_workflow(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    workflow = core.get_workflow(store, id)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow

@router.put("/workflows/{id}", response_model=WorkflowResponse)
def update_workflow(
    id: str,
    body: WorkflowRequest,
    store: dict[str, Any] = Depends(get_store)
):
    workflow = core.update_workflow(store, id, body)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow

@router.delete("/workflows/{id}", status_code=204)
def delete_workflow(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_workflow(store, id):
        raise HTTPException(status_code=404, detail="Workflow not found")

# Dashboard endpoint
@router.get("/dashboard/stats")
def get_dashboard_stats(
    period: Optional[str] = Query(default="month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, period)