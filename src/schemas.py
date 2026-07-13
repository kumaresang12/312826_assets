from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Guest schemas
class GuestBase(BaseModel):
    email: str
    phone: Optional[str] = None
    first_name: str
    last_name: str
    date_of_birth: Optional[date] = None
    nationality: Optional[str] = None
    id_type: Optional[Literal["passport", "drivers_license", "national_id"]] = None
    id_number: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

class GuestCreateRequest(GuestBase):
    pass

class GuestUpdateRequest(BaseModel):
    email: Optional[str] = None
    phone: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    nationality: Optional[str] = None
    id_type: Optional[Literal["passport", "drivers_license", "national_id"]] = None
    id_number: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

class Guest(GuestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Reservation schemas
class ReservationBase(BaseModel):
    guest_id: str
    check_in_date: date
    check_out_date: date
    room_type_id: str
    room_id: Optional[str] = None
    base_rate: Decimal
    total_reserved_amount: Decimal
    status: Literal["reserved", "checked_in", "checked_out", "cancelled"]
    notes: Optional[str] = None

class ReservationCreateRequest(BaseModel):
    guest_id: str
    check_in_date: date
    check_out_date: date
    room_type_id: str
    base_rate: Decimal
    total_reserved_amount: Decimal
    notes: Optional[str] = None

class CheckInRequest(BaseModel):
    room_id: str
    notes: Optional[str] = None

class CheckOutRequest(BaseModel):
    notes: Optional[str] = None

class Reservation(ReservationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    confirmation_number: str
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class CheckOutResponse(BaseModel):
    reservation: Reservation
    final_charges: List["Charge"]
    total_amount: Decimal
    invoice_id: Optional[str] = None

# BillingAccount schemas
class BillingAccountBase(BaseModel):
    guest_id: str
    account_type: Literal["individual", "corporate"] = "individual"
    credit_limit: Optional[Decimal] = None
    payment_terms: Literal["immediate", "net_15", "net_30"] = "immediate"
    status: Literal["active", "closed", "suspended"] = "active"

class BillingAccount(BillingAccountBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    current_balance: Decimal
    created_at: datetime
    updated_at: datetime

# Charge schemas
class ChargeBase(BaseModel):
    billing_account_id: str
    charge_type: Literal["room", "tax", "service", "incidental", "fee"]
    amount: Decimal
    description: str
    reference: Optional[str] = None
    applied_date: date
    created_by: Optional[str] = None

class ChargeCreateRequest(BaseModel):
    charge_type: Literal["room", "tax", "service", "incidental", "fee"]
    amount: Decimal
    description: str
    reference: Optional[str] = None
    applied_date: date

class Charge(ChargeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Invoice schemas
class InvoiceBase(BaseModel):
    billing_account_id: str
    invoice_date: date
    due_date: Optional[date] = None
    total_amount: Decimal
    status: Literal["draft", "sent", "paid", "overdue", "cancelled"] = "draft"
    charge_ids: List[str]

class InvoiceCreateRequest(BaseModel):
    billing_account_id: str
    invoice_date: date
    due_date: Optional[date] = None
    charge_ids: List[str]

class SendInvoiceRequest(BaseModel):
    delivery_method: Literal["email", "sms", "both"]
    email: Optional[str] = None
    phone: Optional[str] = None

class Invoice(InvoiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    paid_amount: Decimal
    created_at: datetime
    updated_at: datetime

# Payment schemas
class PaymentBase(BaseModel):
    billing_account_id: str
    invoice_ids: Optional[List[str]] = None
    amount: Decimal
    payment_method: Literal["card", "cash", "check", "digital_wallet", "corporate"]
    payment_gateway: Optional[Literal["stripe", "manual"]] = None
    transaction_id: Optional[str] = None
    status: Literal["pending", "completed", "failed", "refunded"]
    failure_reason: Optional[str] = None

class PaymentCreateRequest(BaseModel):
    billing_account_id: str
    invoice_ids: Optional[List[str]] = None
    amount: Decimal
    payment_method: Literal["card", "cash", "check", "digital_wallet", "corporate"]
    payment_gateway: Optional[Literal["stripe", "manual"]] = None
    card_token: Optional[str] = None

class Payment(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Forward reference resolution
CheckOutResponse.model_rebuild()