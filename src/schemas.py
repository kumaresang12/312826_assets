from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Account Schemas
class AccountBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    account_name: str = Field(max_length=100)
    account_type: Literal["checking", "savings", "investment", "credit"]
    currency: str = Field(max_length=3, default="USD")
    owner_name: str = Field(max_length=100)
    owner_email: str = Field(max_length=255)


class AccountCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    account_name: str = Field(max_length=100)
    account_type: Literal["checking", "savings", "investment", "credit"]
    currency: str = Field(max_length=3, default="USD")
    owner_name: str = Field(max_length=100)
    owner_email: str = Field(max_length=255)


class AccountUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    account_name: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "pending", "suspended", "closed"]] = None
    owner_name: Optional[str] = Field(default=None, max_length=100)
    owner_email: Optional[str] = Field(default=None, max_length=255)


class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    account_number: str
    account_name: str
    account_type: Literal["checking", "savings", "investment", "credit"]
    status: Literal["active", "pending", "suspended", "closed"]
    balance: float
    currency: str
    owner_name: str
    owner_email: str
    created_at: datetime
    updated_at: datetime


class AccountListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AccountResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Transaction Schemas
class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    account_id: str
    transaction_type: Literal["credit", "debit"]
    amount: float
    currency: str
    description: Optional[str] = None
    reference_number: str
    balance_after: float
    created_at: datetime


class TransactionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransactionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Beneficiary Schemas
class BeneficiaryBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    beneficiary_name: str = Field(max_length=100)
    bank_name: str = Field(max_length=100)
    account_number: str = Field(max_length=34)
    routing_number: str = Field(max_length=20)
    nickname: Optional[str] = Field(default=None, max_length=50)


class BeneficiaryCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    beneficiary_name: str = Field(max_length=100)
    bank_name: str = Field(max_length=100)
    account_number: str = Field(max_length=34)
    routing_number: str = Field(max_length=20)
    nickname: Optional[str] = Field(default=None, max_length=50)


class BeneficiaryUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    beneficiary_name: Optional[str] = Field(default=None, max_length=100)
    bank_name: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "pending", "inactive"]] = None
    nickname: Optional[str] = Field(default=None, max_length=50)


class BeneficiaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    beneficiary_name: str
    bank_name: str
    account_number: str
    routing_number: str
    status: Literal["active", "pending", "inactive"]
    nickname: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BeneficiaryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BeneficiaryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Transfer Schemas
class TransferBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_account_id: str
    beneficiary_id: str
    amount: float = Field(ge=0.01)
    currency: str = Field(max_length=3, default="USD")
    scheduled_date: Optional[date] = None
    memo: Optional[str] = Field(default=None, max_length=255)
    idempotency_key: str = Field(max_length=64)


class TransferCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_account_id: str
    beneficiary_id: str
    amount: float = Field(ge=0.01)
    currency: str = Field(max_length=3, default="USD")
    scheduled_date: Optional[date] = None
    memo: Optional[str] = Field(default=None, max_length=255)
    idempotency_key: str = Field(max_length=64)


class TransferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transfer_number: str
    source_account_id: str
    beneficiary_id: str
    amount: float
    currency: str
    status: Literal["pending", "processing", "completed", "failed", "cancelled"]
    scheduled_date: Optional[date] = None
    memo: Optional[str] = None
    idempotency_key: str
    created_at: datetime
    updated_at: datetime


class TransferListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransferResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Portfolio Schemas
class AccountByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    account_type: str
    count: int
    total_balance: float


class PortfolioSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_balance: float
    total_accounts: int
    accounts_by_type: List[AccountByType]
    recent_transfers: List[TransferResponse]
    pending_transfers_count: int
    pending_transfers_amount: float