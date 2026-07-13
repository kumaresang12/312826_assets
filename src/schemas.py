from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Pagination Response  
class PaginationResponse(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)

# User schemas
class UserBase(BaseModel):
    email: str = Field(max_length=100)
    role_id: str

class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=100)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class LoginRequest(BaseModel):
    email: str
    password: str

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

# Employee schemas
class EmployeeBase(BaseModel):
    employee_id: str = Field(max_length=20)
    first_name: str = Field(min_length=2, max_length=100)
    last_name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    department_id: str
    role_id: str
    status: Literal["ACTIVE", "INACTIVE", "ON_LEAVE"]
    employment_type: Literal["FULL_TIME", "PART_TIME", "CONTRACT"]
    user_id: Optional[str] = None

class EmployeeRequest(EmployeeBase):
    pass

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    department_name: Optional[str] = None
    role_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    created_by: str
    updated_by: str

# Department schemas
class DepartmentBase(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(max_length=500)
    manager_id: Optional[str] = None

class DepartmentRequest(DepartmentBase):
    pass

class DepartmentResponse(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    manager_name: Optional[str] = None
    employee_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime
    created_by: str
    updated_by: str

# Role schemas
class RoleBase(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(max_length=500)
    department_id: Optional[str] = None
    is_company_wide: bool
    permissions: dict[str, Any]

class RoleRequest(RoleBase):
    pass

class RoleResponse(RoleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    department_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    created_by: str
    updated_by: str

# Audit Log schema
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["employee", "department", "role"]
    entity_id: str
    action: Literal["create", "update", "delete"]
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    changed_by: str
    changed_by_name: Optional[str] = None
    changed_at: datetime