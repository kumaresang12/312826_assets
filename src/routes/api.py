from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, PaginatedEmployeesResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, PaginatedProjectsResponse,
    PolicyRuleCreate, PolicyRuleUpdate, PolicyRuleResponse, PaginatedPolicyRulesResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, PaginatedClaimsResponse,
    ApproveClaimRequest, RejectClaimRequest, ReimburseClaimRequest,
    AuditTrailResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Employee endpoints
@router.get("/employees", response_model=PaginatedEmployeesResponse)
def list_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(
        store,
        search=search,
        department=department,
        is_active=is_active,
        page=page,
        page_size=page_size
    )


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_employee(store, body)
    if "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
        if result["error"] == "manager_not_found":
            raise HTTPException(status_code=404, detail="Manager not found")
    return result


@router.get("/employees/{employee_id}", response_model=EmployeeResponse)
def get_employee(
    employee_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_employee(store, employee_id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: str,
    body: EmployeeUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_employee(store, employee_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    if "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=422, detail="Email already exists")
        if result["error"] == "manager_not_found":
            raise HTTPException(status_code=404, detail="Manager not found")
    return result


@router.delete("/employees/{employee_id}", status_code=204)
def delete_employee(
    employee_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_employee(store, employee_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete employee with active claims or assigned as approver")
    return None


# Project endpoints
@router.get("/projects", response_model=PaginatedProjectsResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        search=search,
        is_active=is_active,
        page=page,
        page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_project(store, body)
    if "error" in result:
        if result["error"] == "code_exists":
            raise HTTPException(status_code=400, detail="Project code already exists")
        if result["error"] == "primary_approver_not_found":
            raise HTTPException(status_code=404, detail="Primary approver not found")
        if result["error"] == "backup_approver_not_found":
            raise HTTPException(status_code=404, detail="Backup approver not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    if "error" in result:
        if result["error"] == "primary_approver_not_found":
            raise HTTPException(status_code=404, detail="Primary approver not found")
        if result["error"] == "backup_approver_not_found":
            raise HTTPException(status_code=404, detail="Backup approver not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete project with associated claims")
    return None


# Policy Rule endpoints
@router.get("/policy-rules", response_model=PaginatedPolicyRulesResponse)
def list_policy_rules(
    category: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_policy_rules(
        store,
        category=category,
        is_active=is_active,
        page=page,
        page_size=page_size
    )


@router.post("/policy-rules", response_model=PolicyRuleResponse, status_code=201)
def create_policy_rule(
    body: PolicyRuleCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_policy_rule(store, body)
    if "error" in result:
        if result["error"] == "code_exists":
            raise HTTPException(status_code=400, detail="Policy rule code already exists")
    return result


@router.get("/policy-rules/{rule_id}", response_model=PolicyRuleResponse)
def get_policy_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_policy_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Policy rule not found")
    return result


@router.put("/policy-rules/{rule_id}", response_model=PolicyRuleResponse)
def update_policy_rule(
    rule_id: str,
    body: PolicyRuleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_policy_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Policy rule not found")
    return result


@router.delete("/policy-rules/{rule_id}", status_code=204)
def delete_policy_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_policy_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Policy rule not found")
    return None


# Claim endpoints
@router.get("/claims", response_model=PaginatedClaimsResponse)
def list_claims(
    status: Optional[str] = Query(default=None),
    employee_id: Optional[str] = Query(default=None),
    project_code: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(
        store,
        status=status,
        employee_id=employee_id,
        project_code=project_code,
        category=category,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_claim(store, body)
    if "error" in result:
        if result["error"] == "employee_not_found":
            raise HTTPException(status_code=404, detail="Employee not found")
        if result["error"] == "project_not_found":
            raise HTTPException(status_code=404, detail="Project not found")
        if result["error"] == "future_date":
            raise HTTPException(status_code=400, detail="Expense date cannot be in the future")
    return result


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_claim(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(
    claim_id: str,
    body: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_claim(store, claim_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        if result["error"] == "not_draft":
            raise HTTPException(status_code=422, detail="Can only update draft claims")
        if result["error"] == "project_not_found":
            raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Can only delete draft claims")
    return None


@router.post("/claims/{claim_id}/submit", response_model=ClaimResponse)
def submit_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_claim(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        if result["error"] == "not_draft":
            raise HTTPException(status_code=422, detail="Can only submit draft claims")
    return result


@router.post("/claims/{claim_id}/approve", response_model=ClaimResponse)
def approve_claim(
    claim_id: str,
    body: Optional[ApproveClaimRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    comments = body.comments if body else None
    result = core.approve_claim(store, claim_id, comments)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        if result["error"] == "not_under_review":
            raise HTTPException(status_code=422, detail="Can only approve claims under review")
    return result


@router.post("/claims/{claim_id}/reject", response_model=ClaimResponse)
def reject_claim(
    claim_id: str,
    body: RejectClaimRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_claim(store, claim_id, body.rejection_reason)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        if result["error"] == "not_under_review":
            raise HTTPException(status_code=422, detail="Can only reject claims under review")
    return result


@router.post("/claims/{claim_id}/process", response_model=ClaimResponse)
def process_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.process_claim(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        if result["error"] == "not_approved":
            raise HTTPException(status_code=422, detail="Can only process approved claims")
    return result


@router.post("/claims/{claim_id}/reimburse", response_model=ClaimResponse)
def reimburse_claim(
    claim_id: str,
    body: ReimburseClaimRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reimburse_claim(store, claim_id, body.payment_method, body.payment_reference)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        if result["error"] == "not_processing":
            raise HTTPException(status_code=422, detail="Can only reimburse claims that are processing")
    return result


@router.get("/claims/{claim_id}/audit-trail", response_model=AuditTrailResponse)
def get_claim_audit_trail(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_claim_audit_trail(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result