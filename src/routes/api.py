from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    ProvisioningTaskCreate, ProvisioningTaskUpdate, ProvisioningTaskResponse, ProvisioningTaskListResponse,
    ComplianceCheckCreate, ComplianceCheckUpdate, ComplianceCheckResponse, ComplianceCheckListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Employee endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def list_employees(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_employees(
        store,
        search=search,
        status=status,
        department=department,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_employee(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_employee(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(
    id: str,
    body: EmployeeUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_employee(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/employees/{id}", status_code=204)
def delete_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_employee(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Employee not found")
    return Response(status_code=204)


# Provisioning Task endpoints
@router.get("/provisioning-tasks", response_model=ProvisioningTaskListResponse)
def list_provisioning_tasks(
    employee_id: Optional[str] = Query(default=None),
    system_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_provisioning_tasks(
        store,
        employee_id=employee_id,
        system_type=system_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/provisioning-tasks", response_model=ProvisioningTaskResponse, status_code=201)
def create_provisioning_task(
    body: ProvisioningTaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_provisioning_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/provisioning-tasks/{id}", response_model=ProvisioningTaskResponse)
def get_provisioning_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_provisioning_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Provisioning task not found")
    return result


@router.put("/provisioning-tasks/{id}", response_model=ProvisioningTaskResponse)
def update_provisioning_task(
    id: str,
    body: ProvisioningTaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_provisioning_task(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Provisioning task not found")
    return result


@router.delete("/provisioning-tasks/{id}", status_code=204)
def delete_provisioning_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_provisioning_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Provisioning task not found")
    return Response(status_code=204)


@router.post("/provisioning-tasks/{id}/retry", response_model=ProvisioningTaskResponse)
def retry_provisioning_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.retry_provisioning_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Provisioning task not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Compliance Check endpoints
@router.get("/compliance-checks", response_model=ComplianceCheckListResponse)
def list_compliance_checks(
    employee_id: Optional[str] = Query(default=None),
    check_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_compliance_checks(
        store,
        employee_id=employee_id,
        check_type=check_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/compliance-checks", response_model=ComplianceCheckResponse, status_code=201)
def create_compliance_check(
    body: ComplianceCheckCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_compliance_check(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/compliance-checks/{id}", response_model=ComplianceCheckResponse)
def get_compliance_check(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_compliance_check(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return result


@router.put("/compliance-checks/{id}", response_model=ComplianceCheckResponse)
def update_compliance_check(
    id: str,
    body: ComplianceCheckUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_compliance_check(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return result


@router.delete("/compliance-checks/{id}", status_code=204)
def delete_compliance_check(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_compliance_check(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return Response(status_code=204)


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)