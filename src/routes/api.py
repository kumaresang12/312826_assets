from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import *
from src.services import core
import io

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body.email, body.password)

@router.get("/auth/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, return the first admin user
    return core.get_current_user(store, "admin")

# Employee endpoints
@router.get("/employees")
def get_employees(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=100),
    department_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    employment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="first_name"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_employees(
        store, search=search, department_id=department_id, 
        status=status, employment_type=employment_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return {"data": result["employees"], "pagination": result["pagination"]}

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(body: EmployeeRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_employee(store, body, created_by="admin")

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(id: str, body: EmployeeRequest, store: dict[str, Any] = Depends(get_store)):
    employee = core.update_employee(store, id, body, updated_by="admin")
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.delete("/employees/{id}", status_code=204)
def delete_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_employee(store, id, deleted_by="admin")
    if not success:
        raise HTTPException(status_code=404, detail="Employee not found")
    return Response(status_code=204)

@router.get("/employees/export")
def export_employees(
    department_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_employees_csv(store, department_id=department_id, status=status)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=employees.csv"}
    )

# Department endpoints
@router.get("/departments", response_model=List[DepartmentResponse])
def get_departments(store: dict[str, Any] = Depends(get_store)):
    return core.get_departments(store)

@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: DepartmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_department(store, body, created_by="admin")

@router.get("/departments/{id}", response_model=DepartmentResponse)
def get_department(id: str, store: dict[str, Any] = Depends(get_store)):
    department = core.get_department(store, id)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(id: str, body: DepartmentRequest, store: dict[str, Any] = Depends(get_store)):
    department = core.update_department(store, id, body, updated_by="admin")
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

@router.delete("/departments/{id}", status_code=204)
def delete_department(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_department(store, id, deleted_by="admin")
    if not success:
        raise HTTPException(status_code=404, detail="Department not found")
    return Response(status_code=204)

# Role endpoints
@router.get("/roles", response_model=List[RoleResponse])
def get_roles(
    department_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_roles(store, department_id=department_id)

@router.post("/roles", response_model=RoleResponse, status_code=201)
def create_role(body: RoleRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_role(store, body, created_by="admin")

@router.get("/roles/{id}", response_model=RoleResponse)
def get_role(id: str, store: dict[str, Any] = Depends(get_store)):
    role = core.get_role(store, id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role

@router.put("/roles/{id}", response_model=RoleResponse)
def update_role(id: str, body: RoleRequest, store: dict[str, Any] = Depends(get_store)):
    role = core.update_role(store, id, body, updated_by="admin")
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role

@router.delete("/roles/{id}", status_code=204)
def delete_role(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_role(store, id, deleted_by="admin")
    if not success:
        raise HTTPException(status_code=404, detail="Role not found")
    return Response(status_code=204)

# Audit log endpoints
@router.get("/audit-logs")
def get_audit_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_audit_logs(
        store, entity_type=entity_type, entity_id=entity_id,
        action=action, page=page, page_size=page_size
    )
    return {"data": result["audit_logs"], "pagination": result["pagination"]}