from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest, TaskAssignRequest, TaskStatusUpdateRequest,
    TaskResponse, TaskListResponse,
    PatientCreateRequest, PatientUpdateRequest, PatientResponse, PatientListResponse,
    MedicationCreateRequest, MedicationUpdateRequest, MedicationReviewRequest,
    MedicationResponse, MedicationListResponse,
    UserResponse, UserListResponse, WorkloadSummaryResponse, DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    assigned_user_id: Optional[str] = Query(default=None),
    due_date_from: Optional[date] = Query(default=None),
    due_date_to: Optional[date] = Query(default=None),
    my_tasks: Optional[bool] = Query(default=None),
    overdue_only: Optional[bool] = Query(default=None),
    urgent_only: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tasks(
        store,
        search=search,
        status=status,
        priority=priority,
        task_type=task_type,
        assigned_user_id=assigned_user_id,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        my_tasks=my_tasks,
        overdue_only=overdue_only,
        urgent_only=urgent_only,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_task(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/{task_id}/assign", response_model=TaskResponse)
def assign_task(
    task_id: str,
    body: TaskAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_task(store, task_id, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, task_id, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Patient Routes
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_patients(store, search=search, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_patient(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: str,
    body: PatientUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_patient(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/patients/{patient_id}/medications", response_model=MedicationListResponse)
def list_patient_medications(
    patient_id: str,
    active_only: bool = Query(default=True),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_patient_medications(store, patient_id, active_only=active_only)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/patients/{patient_id}/medications", response_model=MedicationResponse, status_code=201)
def add_patient_medication(
    patient_id: str,
    body: MedicationCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_patient_medication(store, patient_id, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# Medication Routes
@router.get("/medications/{medication_id}", response_model=MedicationResponse)
def get_medication(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_medication(store, medication_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.put("/medications/{medication_id}", response_model=MedicationResponse)
def update_medication(
    medication_id: str,
    body: MedicationUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_medication(store, medication_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.delete("/medications/{medication_id}", status_code=204)
def delete_medication(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_medication(store, medication_id)
    if not success:
        raise HTTPException(status_code=404, detail="Medication not found")
    return None


@router.post("/medications/{medication_id}/review", response_model=MedicationResponse)
def submit_medication_review(
    medication_id: str,
    body: MedicationReviewRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_medication_review(store, medication_id, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# User Routes
@router.get("/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    available_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_users(store, role=role, available_only=available_only, page=page, page_size=page_size)


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/users/{user_id}/workload", response_model=WorkloadSummaryResponse)
def get_user_workload(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user_workload(store, user_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)