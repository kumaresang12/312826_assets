from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# User Schemas
class UserBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["admin", "manager", "developer", "viewer"]
    status: Literal["active", "inactive"] = "active"
    avatar_url: Optional[str] = None

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255) 
    role: Optional[Literal["admin", "manager", "developer", "viewer"]] = None
    status: Optional[Literal["active", "inactive"]] = None
    avatar_url: Optional[str] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=100)
    description: str = Field(max_length=500)
    owner_id: str
    status: Literal["active", "completed", "archived"] = "active"
    deadline: Optional[date] = None
    budget: Optional[Decimal] = Field(None, ge=0)

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    owner_id: Optional[str] = None
    status: Optional[Literal["active", "completed", "archived"]] = None
    deadline: Optional[date] = None
    budget: Optional[Decimal] = Field(None, ge=0)

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    owner_name: str
    created_at: datetime
    updated_at: datetime

# Deployment Schemas
class DeploymentBase(BaseModel):
    project_id: str
    environment: Literal["development", "staging", "production"]
    version: str = Field(max_length=50)
    notes: Optional[str] = Field(None, max_length=500)

class DeploymentCreate(DeploymentBase):
    pass

class DeploymentUpdate(BaseModel):
    project_id: Optional[str] = None
    environment: Optional[Literal["development", "staging", "production"]] = None
    version: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = Field(None, max_length=500)

class DeploymentResponse(DeploymentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    project_name: str
    status: Literal["pending", "running", "success", "failed"]
    duration_seconds: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    total_projects: int
    active_projects: int
    total_users: int
    recent_deployments: int
    success_rate: float

# Pagination Response Schema
class PaginatedProjectsResponse(BaseModel):
    items: list[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedUsersResponse(BaseModel):
    items: list[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedDeploymentsResponse(BaseModel):
    items: list[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int