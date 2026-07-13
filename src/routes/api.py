from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import *
from src.services import core
import io

router = APIRouter()

# Auth endpoints
@router.post("/auth/register", response_model=AuthResponse, status_code=201)
def register_user(body: RegisterRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

@router.get("/auth/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    # Simplified - in real app would validate JWT token
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return users[0]  # Return first user for demo

# Employee endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def get_employees(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str = Query(default=None),
    department_id: str = Query(default=None),
    status: Literal["ACTIVE", "INACTIVE", "ON_LEAVE"] = Query(default=None),
    employment_type: Literal["FULL_TIME", "PART_TIME", "CONTRACT"] = Query(default=None),
    sort_by: Literal["first_name", "last_name", "email", "created_at"] = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(store, search, department_id, status, employment_type, sort_by, order, page, page_size)

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(body: CreateEmployeeRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_employee(store, body)

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(id: str, body: UpdateEmployeeRequest, store: dict[str, Any] = Depends(get_store)):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.delete("/employees/{id}", status_code=204)
def delete_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_employee(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Employee not found")
    return Response(status_code=204)

@router.get("/employees/export")
def export_employees(
    department_id: str = Query(default=None),
    status: Literal["ACTIVE", "INACTIVE", "ON_LEAVE"] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_employees_csv(store, department_id, status)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=employees.csv"}
    )

# Department endpoints
@router.get("/departments", response_model=List[DepartmentResponse])
def get_departments(
    search: str = Query(default=None),
    sort_by: Literal["name", "created_at"] = Query(default="name"),
    order: Literal["asc", "desc"] = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_departments(store, search, sort_by, order)

@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: CreateDepartmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_department(store, body)

@router.get("/departments/{id}", response_model=DepartmentResponse)
def get_department(id: str, store: dict[str, Any] = Depends(get_store)):
    department = core.get_department(store, id)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(id: str, body: UpdateDepartmentRequest, store: dict[str, Any] = Depends(get_store)):
    department = core.update_department(store, id, body)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

@router.delete("/departments/{id}", status_code=204)
def delete_department(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_department(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Department not found")
    return Response(status_code=204)

# Role endpoints
@router.get("/roles", response_model=List[RoleResponse])
def get_roles(
    department_id: str = Query(default=None),
    is_company_wide: bool = Query(default=None),
    sort_by: Literal["name", "created_at"] = Query(default="name"),
    order: Literal["asc", "desc"] = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_roles(store, department_id, is_company_wide, sort_by, order)

@router.post("/roles", response_model=RoleResponse, status_code=201)
def create_role(body: CreateRoleRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_role(store, body)

@router.get("/roles/{id}", response_model=RoleResponse)
def get_role(id: str, store: dict[str, Any] = Depends(get_store)):
    role = core.get_role(store, id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role

@router.put("/roles/{id}", response_model=RoleResponse)
def update_role(id: str, body: UpdateRoleRequest, store: dict[str, Any] = Depends(get_store)):
    role = core.update_role(store, id, body)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role

@router.delete("/roles/{id}", status_code=204)
def delete_role(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_role(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Role not found")
    return Response(status_code=204)

# Audit log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    entity_type: Literal["employee", "department", "role"] = Query(default=None),
    entity_id: str = Query(default=None),
    action: Literal["CREATE", "UPDATE", "DELETE"] = Query(default=None),
    changed_by: str = Query(default=None),
    date_from: str = Query(default=None),
    date_to: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(store, entity_type, entity_id, action, changed_by, date_from, date_to, page, page_size)