from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime
from decimal import Decimal

class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., max_length=100)

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=128)

class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    email: Optional[str] = Field(None, max_length=100)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class CalculationBase(BaseModel):
    operand1: Decimal
    operator: Literal['+', '-', '*', '/']
    operand2: Decimal
    result: Decimal

class CalculationCreate(BaseModel):
    operand1: Decimal
    operator: Literal['+', '-', '*', '/']
    operand2: Decimal

class Calculation(CalculationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    created_at: datetime

class MemoryBase(BaseModel):
    value: Decimal

class Memory(MemoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime

class AuditLogBase(BaseModel):
    action: str = Field(..., max_length=100)
    entity_type: str = Field(..., max_length=50)
    entity_id: Optional[str] = None

class AuditLog(AuditLogBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    created_at: datetime

class LoginRequest(BaseModel):
    username: str
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class CalculateRequest(BaseModel):
    operand1: Decimal
    operator: Literal['+', '-', '*', '/']
    operand2: Decimal

class MemoryValueRequest(BaseModel):
    value: Decimal

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)

class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int = 900
    user: UserResponse

class CalculationResponse(BaseModel):
    result: Decimal
    calculation: Calculation

class CalculatorState(BaseModel):
    display: str = "0"
    memory_value: Decimal
    has_memory: bool

class MemoryResponse(BaseModel):
    value: Decimal
    has_memory: bool

class CalculationHistoryResponse(BaseModel):
    calculations: List[Calculation]
    total: int
    page: int
    page_size: int
    total_pages: int

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None