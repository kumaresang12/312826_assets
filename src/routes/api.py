from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    EmployeeRequest, EmployeeResponse, EmployeeUpdate,
    TrainingModuleRequest, TrainingModuleResponse, TrainingModuleUpdate,
    OnboardingProgressRequest, OnboardingProgressResponse, OnboardingProgressUpdate
)
from src.services import core

router = APIRouter()

# Employee endpoints
@router.get("/employees")
def get_employees(
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None), 
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(store, role=role, status=status, page=page, page_size=page_size)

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
    if not core.delete_employee(store, id):
        raise HTTPException(status_code=404, detail="Employee not found")
    return Response(status_code=204)

# Training Module endpoints
@router.get("/training-modules")
def get_training_modules(
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_training_modules(store, role=role, status=status, page=page, page_size=page_size)

@router.post("/training-modules", response_model=TrainingModuleResponse, status_code=201)
def create_training_module(body: TrainingModuleRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_training_module(store, body)

@router.get("/training-modules/{id}", response_model=TrainingModuleResponse)
def get_training_module(id: str, store: dict[str, Any] = Depends(get_store)):
    module = core.get_training_module(store, id)
    if not module:
        raise HTTPException(status_code=404, detail="Training module not found")
    return module

@router.put("/training-modules/{id}", response_model=TrainingModuleResponse)
def update_training_module(id: str, body: TrainingModuleRequest, store: dict[str, Any] = Depends(get_store)):
    module = core.update_training_module(store, id, body)
    if not module:
        raise HTTPException(status_code=404, detail="Training module not found")
    return module

@router.delete("/training-modules/{id}", status_code=204)
def delete_training_module(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_training_module(store, id):
        raise HTTPException(status_code=404, detail="Training module not found")
    return Response(status_code=204)

# Onboarding Progress endpoints
@router.get("/onboarding-progress")
def get_onboarding_progress(
    employee_id: Optional[str] = Query(None),
    milestone_day: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_onboarding_progress(store, employee_id=employee_id, milestone_day=milestone_day, page=page, page_size=page_size)

@router.post("/onboarding-progress", response_model=OnboardingProgressResponse, status_code=201)
def create_onboarding_progress(body: OnboardingProgressRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_onboarding_progress(store, body)

@router.get("/onboarding-progress/{id}", response_model=OnboardingProgressResponse)
def get_onboarding_progress_by_id(id: str, store: dict[str, Any] = Depends(get_store)):
    progress = core.get_onboarding_progress_by_id(store, id)
    if not progress:
        raise HTTPException(status_code=404, detail="Onboarding progress not found")
    return progress

@router.put("/onboarding-progress/{id}", response_model=OnboardingProgressResponse)
def update_onboarding_progress(id: str, body: OnboardingProgressRequest, store: dict[str, Any] = Depends(get_store)):
    progress = core.update_onboarding_progress(store, id, body)
    if not progress:
        raise HTTPException(status_code=404, detail="Onboarding progress not found")
    return progress