from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Auth schemas
class RegisterRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["admin", "employee"]

class LoginRequest(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    role_id: str
    created_at: datetime
    updated_at: datetime

class AuthResponse(BaseModel):
    token: str
    user: UserResponse
    expires_at: datetime

# Employee schemas
class CreateEmployeeRequest(BaseModel):
    employee_id: Optional[str] = Field(None, max_length=50)
    first_name: str = Field(..., min_length=2, max_length=100)
    last_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    department_id: str
    role_id: str
    status: Literal["ACTIVE", "INACTIVE", "ON_LEAVE"] = "ACTIVE"
    employment_type: Literal["FULL_TIME", "PART_TIME", "CONTRACT"]
    user_id: Optional[str] = None

class UpdateEmployeeRequest(BaseModel):
    first_name: Optional[str] = Field(None, min_length=2, max_length=100)
    last_name: Optional[str] = Field(None, min_length=2, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    department_id: Optional[str] = None
    role_id: Optional[str] = None
    status: Optional[Literal["ACTIVE", "INACTIVE", "ON_LEAVE"]] = None
    employment_type: Optional[Literal["FULL_TIME", "PART_TIME", "CONTRACT"]] = None

class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    manager_id: Optional[str] = None
    employee_count: int
    manager: Optional["EmployeeResponse"] = None
    created_at: datetime
    updated_at: datetime
    created_by: str
    updated_by: str

class RoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    department_id: Optional[str] = None
    is_company_wide: bool
    permissions: dict[str, Any] = {}
    department: Optional[DepartmentResponse] = None
    created_at: datetime
    updated_at: datetime
    created_by: str
    updated_by: str

class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    department_id: str
    role_id: str
    status: Literal["ACTIVE", "INACTIVE", "ON_LEAVE"]
    employment_type: Literal["FULL_TIME", "PART_TIME", "CONTRACT"]
    user_id: Optional[str] = None
    department: Optional[DepartmentResponse] = None
    role: Optional[RoleResponse] = None
    created_at: datetime
    updated_at: datetime
    created_by: str
    updated_by: str

class PaginationResponse(BaseModel):
    page: int
    page_size: int
    total_count: int
    total_pages: int

class EmployeeListResponse(BaseModel):
    data: List[EmployeeResponse]
    pagination: PaginationResponse

# Department schemas
class CreateDepartmentRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    manager_id: Optional[str] = None

class UpdateDepartmentRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    manager_id: Optional[str] = None

# Role schemas
class CreateRoleRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    department_id: Optional[str] = None
    is_company_wide: bool
    permissions: dict[str, Any] = {}

class UpdateRoleRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    department_id: Optional[str] = None
    is_company_wide: Optional[bool] = None
    permissions: Optional[dict[str, Any]] = None

# Audit log schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["employee", "department", "role"]
    entity_id: str
    action: Literal["CREATE", "UPDATE", "DELETE"]
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    changed_by: str
    changed_at: datetime
    changed_by_user: Optional[UserResponse] = None

class AuditLogListResponse(BaseModel):
    data: List[AuditLogResponse]
    pagination: PaginationResponse