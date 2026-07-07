from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Account schemas
class AccountBase(BaseModel):
    account_type: Literal['savings', 'checking', 'credit', 'loan']
    balance: Decimal = Field(ge=0)
    available_balance: Optional[Decimal] = Field(default=None, ge=0)
    currency: str = Field(default="USD", max_length=3)
    status: Literal['active', 'inactive', 'closed']
    nickname: Optional[str] = Field(default=None, max_length=50)

class CreateAccountRequest(BaseModel):
    account_type: Literal['savings', 'checking', 'credit', 'loan']
    nickname: Optional[str] = Field(default=None, max_length=50)

class UpdateAccountRequest(BaseModel):
    nickname: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal['active', 'inactive', 'closed']] = None

class Account(AccountBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    account_number: str = Field(max_length=20)
    created_at: datetime
    updated_at: datetime

# Transaction schemas
class TransactionBase(BaseModel):
    account_id: str
    transaction_type: Literal['debit', 'credit', 'transfer']
    amount: Decimal
    status: Literal['pending', 'completed', 'failed', 'cancelled']
    description: str = Field(max_length=255)
    reference_number: Optional[str] = Field(default=None, max_length=50)

class Transaction(TransactionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime

# Payment schemas
class PaymentBase(BaseModel):
    from_account_id: str
    to_account: str = Field(max_length=50)
    amount: Decimal = Field(gt=0)
    currency: str = Field(default="USD", max_length=3)
    status: Literal['pending', 'confirmed', 'completed', 'failed', 'cancelled']
    description: Optional[str] = Field(default=None, max_length=255)
    reference_number: Optional[str] = Field(default=None, max_length=50)

class CreatePaymentRequest(BaseModel):
    from_account_id: str
    to_account: str = Field(max_length=50)
    amount: Decimal = Field(gt=0)
    description: Optional[str] = Field(default=None, max_length=255)

class ConfirmPaymentRequest(BaseModel):
    otp: str = Field(min_length=6, max_length=6)

class Payment(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# User Profile schemas
class UserProfileBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    phone: str = Field(max_length=20)
    address: Optional[str] = Field(default=None, max_length=255)
    date_of_birth: Optional[date] = None

class UpdateProfileRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=255)
    date_of_birth: Optional[date] = None

class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=8)
    new_password: str = Field(min_length=8, max_length=128)

class UserProfile(UserProfileBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# Admin User schemas
class AdminUserBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    role: Literal['customer', 'admin', 'manager']
    status: Literal['active', 'inactive', 'locked']
    last_login: Optional[datetime] = None

class UpdateAdminUserRequest(BaseModel):
    role: Optional[Literal['customer', 'admin', 'manager']] = None
    status: Optional[Literal['active', 'inactive', 'locked']] = None

class AdminUser(AdminUserBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# Dashboard schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    total_accounts: int = Field(ge=0)
    total_balance: Decimal
    recent_transactions_count: int = Field(ge=0)
    pending_payments_count: int = Field(ge=0)
    recent_transactions: List[Transaction] = Field(max_length=5)

# Response wrappers
class AccountsResponse(BaseModel):
    accounts: List[Account]
    total: int
    page: int
    page_size: int

class TransactionsResponse(BaseModel):
    transactions: List[Transaction]
    total: int
    page: int
    page_size: int

class AdminUsersResponse(BaseModel):
    users: List[AdminUser]
    total: int
    page: int
    page_size: int