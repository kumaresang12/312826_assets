from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Transaction Schemas
class TransactionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    invoice_number: str = Field(max_length=50)
    transaction_date: date
    customer_id: str
    transaction_type: Literal["sale", "purchase", "credit_note", "debit_note"]
    amount: Decimal = Field(ge=0)
    gst_rate: Literal[0, 5, 12, 18, 28]
    hsn_code: str = Field(max_length=20)
    description: Optional[str] = Field(None, max_length=500)
    place_of_supply: Optional[str] = Field(None, max_length=50)

class TransactionRequest(TransactionBase):
    pass

class TransactionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    invoice_number: Optional[str] = Field(None, max_length=50)
    transaction_date: Optional[date] = None
    customer_id: Optional[str] = None
    transaction_type: Optional[Literal["sale", "purchase", "credit_note", "debit_note"]] = None
    amount: Optional[Decimal] = Field(None, ge=0)
    gst_rate: Optional[Literal[0, 5, 12, 18, 28]] = None
    hsn_code: Optional[str] = Field(None, max_length=20)
    description: Optional[str] = Field(None, max_length=500)
    place_of_supply: Optional[str] = Field(None, max_length=50)

class TransactionResponse(TransactionBase):
    id: str
    customer_name: str
    gst_amount: Decimal
    total_amount: Decimal
    is_interstate: bool
    created_at: datetime
    updated_at: datetime

# Customer Schemas
class CustomerBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    customer_type: Literal["b2b", "b2c"]
    state: str = Field(max_length=50)
    gstin: Optional[str] = Field(None, max_length=15, pattern=r"^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$")
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=15)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=10)

class CustomerRequest(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    customer_type: Optional[Literal["b2b", "b2c"]] = None
    state: Optional[str] = Field(None, max_length=50)
    gstin: Optional[str] = Field(None, max_length=15, pattern=r"^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$")
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=15)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=10)

class CustomerResponse(CustomerBase):
    id: str
    total_transactions: int
    total_amount: Decimal
    created_at: datetime
    updated_at: datetime

# GST Return Schemas
class GstReturnBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    return_type: Literal["GSTR1", "GSTR3B", "GSTR9"]
    filing_period: str = Field(pattern=r"^\d{4}-\d{2}$")

class GstReturnRequest(GstReturnBase):
    pass

class GstReturnUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    return_type: Optional[Literal["GSTR1", "GSTR3B", "GSTR9"]] = None
    filing_period: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}$")

class GstReturnResponse(GstReturnBase):
    id: str
    status: Literal["draft", "filed", "overdue"]
    due_date: date
    filed_date: Optional[date] = None
    total_transactions: int
    total_tax_amount: Decimal
    is_overdue: bool
    days_until_due: int
    created_at: datetime
    updated_at: datetime

# Dashboard Schemas
class UpcomingDeadline(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    return_type: str
    due_date: date
    days_remaining: int
    status: Literal["safe", "warning", "critical"]

class ComplianceDashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    compliance_score: int = Field(ge=0, le=100)
    pending_returns: int
    overdue_returns: int
    total_tax_liability: Decimal
    upcoming_deadlines: List[UpcomingDeadline]

class MonthlyTrend(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    revenue: Decimal
    tax_amount: Decimal
    transaction_count: int

class GstRateBreakdown(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    gst_rate: float
    amount: Decimal
    percentage: Decimal

class TopCustomer(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_name: str
    total_amount: Decimal
    transaction_count: int

class AnalyticsDashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_revenue: Decimal
    total_tax_collected: Decimal
    monthly_trends: List[MonthlyTrend]
    gst_rate_breakdown: List[GstRateBreakdown]
    top_customers: List[TopCustomer]

# Pagination Schemas
class TransactionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TransactionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class GstReturnListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[GstReturnResponse]
    total: int
    page: int
    page_size: int
    total_pages: int