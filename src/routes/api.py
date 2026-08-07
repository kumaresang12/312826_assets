from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    TrainingProgramCreate, TrainingProgramUpdate, TrainingProgramResponse, TrainingProgramListResponse,
    AssignmentCreate, AssignmentUpdate, AssignmentResponse, AssignmentListResponse,
    AssignmentCompletion, DueDateExtensionRequest,
    EscalationCreate, EscalationUpdate, EscalationResponse, EscalationListResponse,
    EscalationResolution,
    DashboardSummary, ComplianceByFrameworkResponse
)
from src.services import core

router = APIRouter()


# Employee Routes
@router.get("/employees", response_model=EmployeeListResponse)
def list_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_employees(store, search=search, department=department, status=status, page=page, page_size=page_size)


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_employee(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Employee number or email already exists")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/employees/{employee_id}", response_model=EmployeeResponse)
def get_employee(
    employee_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_employee(store, employee_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: str,
    body: EmployeeUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_employee(store, employee_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/employees/{employee_id}", status_code=204)
def delete_employee(
    employee_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_employee(store, employee_id):
        raise HTTPException(status_code=404, detail="Employee not found")
    return None


# Training Program Routes
@router.get("/training-programs", response_model=TrainingProgramListResponse)
def list_training_programs(
    search: Optional[str] = Query(default=None),
    compliance_framework: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_training_programs(store, search=search, compliance_framework=compliance_framework, is_active=is_active, page=page, page_size=page_size)


@router.post("/training-programs", response_model=TrainingProgramResponse, status_code=201)
def create_training_program(
    body: TrainingProgramCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_training_program(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Program code already exists")
    return result


@router.get("/training-programs/{program_id}", response_model=TrainingProgramResponse)
def get_training_program(
    program_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_training_program(store, program_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Training program not found")
    return result


@router.put("/training-programs/{program_id}", response_model=TrainingProgramResponse)
def update_training_program(
    program_id: str,
    body: TrainingProgramUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_training_program(store, program_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Training program not found")
    return result


@router.delete("/training-programs/{program_id}", status_code=204)
def delete_training_program(
    program_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_training_program(store, program_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Training program not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Assignment Routes
@router.get("/assignments", response_model=AssignmentListResponse)
def list_assignments(
    employee_id: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    compliance_framework: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_assignments(
        store,
        employee_id=employee_id,
        program_id=program_id,
        status=status,
        compliance_framework=compliance_framework,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        page=page,
        page_size=page_size
    )


@router.post("/assignments", response_model=AssignmentResponse, status_code=201)
def create_assignment(
    body: AssignmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_assignment(store, body)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/assignments/{assignment_id}", response_model=AssignmentResponse)
def get_assignment(
    assignment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_assignment(store, assignment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return result


@router.put("/assignments/{assignment_id}", response_model=AssignmentResponse)
def update_assignment(
    assignment_id: str,
    body: AssignmentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_assignment(store, assignment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return result


@router.delete("/assignments/{assignment_id}", status_code=204)
def delete_assignment(
    assignment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_assignment(store, assignment_id):
        raise HTTPException(status_code=404, detail="Assignment not found")
    return None


@router.post("/assignments/{assignment_id}/complete", response_model=AssignmentResponse)
def complete_assignment(
    assignment_id: str,
    body: AssignmentCompletion,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.complete_assignment(store, assignment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/assignments/{assignment_id}/extend", response_model=AssignmentResponse)
def extend_assignment_due_date(
    assignment_id: str,
    body: DueDateExtensionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.extend_assignment_due_date(store, assignment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Escalation Routes
@router.get("/escalations", response_model=EscalationListResponse)
def list_escalations(
    assignment_id: Optional[str] = Query(default=None),
    tier: Optional[int] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_escalations(store, assignment_id=assignment_id, tier=tier, status=status, page=page, page_size=page_size)


@router.post("/escalations", response_model=EscalationResponse, status_code=201)
def create_escalation(
    body: EscalationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_escalation(store, body)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/escalations/{escalation_id}", response_model=EscalationResponse)
def get_escalation(
    escalation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_escalation(store, escalation_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Escalation not found")
    return result


@router.put("/escalations/{escalation_id}", response_model=EscalationResponse)
def update_escalation(
    escalation_id: str,
    body: EscalationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_escalation(store, escalation_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Escalation not found")
    return result


@router.post("/escalations/{escalation_id}/resolve", response_model=EscalationResponse)
def resolve_escalation(
    escalation_id: str,
    body: EscalationResolution,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.resolve_escalation(store, escalation_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Escalation not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)


@router.get("/dashboard/compliance-by-framework", response_model=ComplianceByFrameworkResponse)
def get_compliance_by_framework(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_compliance_by_framework(store)