from pydantic import BaseModel, ConfigDict
from typing import Optional, Literal
from datetime import datetime
from decimal import Decimal

# Account schemas
class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    account_number: str
    account_type: Literal['SAVINGS', 'CHECKING', 'CREDIT']
    balance: float
    currency: str
    status: Literal['ACTIVE', 'INACTIVE', 'FROZEN']
    nickname: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class AccountUpdateRequest(BaseModel):
    nickname: Optional[str] = None
    status: Optional[Literal['ACTIVE', 'INACTIVE', 'FROZEN']] = None

# Transaction schemas
class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    account_id: str
    amount: float
    transaction_type: Literal['DEBIT', 'CREDIT']
    category: Literal['TRANSFER', 'PAYMENT', 'DEPOSIT', 'WITHDRAWAL', 'FEE']
    status: Literal['PENDING', 'COMPLETED', 'FAILED']
    description: str
    reference_number: Optional[str] = None
    balance_after: Optional[float] = None
    created_at: datetime

# Transfer schemas
class TransferCreateRequest(BaseModel):
    from_account_id: str
    to_account_id: str
    amount: float
    currency: str
    description: Optional[str] = None

class TransferUpdateRequest(BaseModel):
    status: Optional[Literal['CANCELLED']] = None
    description: Optional[str] = None

class TransferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transfer_number: str
    from_account_id: str
    to_account_id: str
    amount: float
    currency: str
    status: Literal['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED']
    description: Optional[str] = None
    fee_amount: Optional[float] = None
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    priority: Literal['LOW', 'MEDIUM', 'HIGH']
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime

# List response schemas
class AccountListResponse(BaseModel):
    accounts: list[AccountResponse]
    total: int
    page: int
    page_size: int

class TransactionListResponse(BaseModel):
    transactions: list[TransactionResponse]
    total: int
    page: int
    page_size: int

class TransferListResponse(BaseModel):
    transfers: list[TransferResponse]
    total: int
    page: int
    page_size: int

class NotificationListResponse(BaseModel):
    notifications: list[NotificationResponse]
    total: int
    page: int
    page_size: int

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None