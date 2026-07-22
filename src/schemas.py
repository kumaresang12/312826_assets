from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str
    first_name: str
    last_name: str
    timezone: Optional[str] = None
    currency: str = "USD"

class CreateUserRequest(UserBase):
    password: str

class UpdateUserRequest(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    timezone: Optional[str] = None
    currency: Optional[str] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_verified: bool
    created_at: datetime
    updated_at: datetime

# Category Schemas
class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    color: Optional[str] = None

class CreateCategoryRequest(CategoryBase):
    parent_id: Optional[str] = None

class UpdateCategoryRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    parent_id: Optional[str] = None
    is_custom: bool
    created_at: datetime
    updated_at: datetime

# Group Schemas
class GroupBase(BaseModel):
    name: str
    description: Optional[str] = None
    default_split_type: Literal["equal", "percentage", "custom"] = "equal"

class CreateGroupRequest(GroupBase):
    pass

class UpdateGroupRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    default_split_type: Optional[Literal["equal", "percentage", "custom"]] = None

class GroupResponse(GroupBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_count: int
    created_at: datetime
    updated_at: datetime

# Group Member Schemas
class AddGroupMemberRequest(BaseModel):
    user_email: str
    role: Literal["admin", "contributor", "viewer"] = "contributor"

class GroupMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user: UserResponse
    role: Literal["admin", "contributor", "viewer"]
    joined_at: datetime

# Expense Schemas
class ExpenseBase(BaseModel):
    amount: Decimal
    description: str
    expense_date: date
    merchant: Optional[str] = None
    payment_method: Literal["cash", "credit_card", "debit_card", "bank_transfer", "digital_wallet"] = "cash"
    tags: List[str] = []
    notes: Optional[str] = None

class CreateExpenseRequest(ExpenseBase):
    category_id: str
    group_id: Optional[str] = None

class UpdateExpenseRequest(BaseModel):
    amount: Optional[Decimal] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    expense_date: Optional[date] = None
    merchant: Optional[str] = None
    payment_method: Optional[Literal["cash", "credit_card", "debit_card", "bank_transfer", "digital_wallet"]] = None
    tags: Optional[List[str]] = None
    notes: Optional[str] = None

class ExpenseResponse(ExpenseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    category: CategoryResponse
    group: Optional[GroupResponse] = None
    user_id: str
    created_at: datetime
    updated_at: datetime

class ExpenseListResponse(BaseModel):
    data: List[ExpenseResponse]
    total: int
    page: int
    page_size: int

# Settlement Schemas
class CreateSettlementRequest(BaseModel):
    payer_id: str
    payee_id: str
    amount: Decimal
    group_id: str
    description: Optional[str] = None

class SettlementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payer: UserResponse
    payee: UserResponse
    amount: Decimal
    status: Literal["pending", "approved", "rejected"]
    group: GroupResponse
    description: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime