from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Customer Schemas
class CustomerBase(BaseModel):
    name: str = Field(max_length=255)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['ACTIVE', 'INACTIVE', 'SUSPENDED']] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['ACTIVE', 'INACTIVE', 'SUSPENDED']
    total_orders: int
    total_spent: Decimal
    created_at: datetime
    updated_at: datetime

# Order Item Schema
class OrderItem(BaseModel):
    product_name: str = Field(max_length=255)
    quantity: int = Field(ge=1)
    unit_price: Decimal = Field(ge=0)

class OrderItemResponse(OrderItem):
    total_price: Decimal

# Order Schemas
class OrderBase(BaseModel):
    customer_id: str
    items: List[OrderItem]
    notes: Optional[str] = Field(default=None, max_length=1000)

class OrderRequest(OrderBase):
    pass

class OrderUpdateRequest(BaseModel):
    items: Optional[List[OrderItem]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

class OrderStatusUpdate(BaseModel):
    status: Literal['DRAFT', 'PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']

class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_id: str
    customer_name: str
    status: Literal['DRAFT', 'PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']
    items: List[OrderItemResponse]
    subtotal: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

# Payment Schemas
class PaymentRequest(BaseModel):
    order_id: str
    amount: Decimal = Field(gt=0)
    payment_method: Literal['CREDIT_CARD', 'DEBIT_CARD', 'PAYPAL', 'BANK_TRANSFER']
    payment_details: Optional[dict] = None

class PaymentRefundRequest(BaseModel):
    amount: Decimal = Field(gt=0)
    reason: Optional[str] = Field(default=None, max_length=500)

class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transaction_id: str
    order_id: str
    order_number: str
    amount: Decimal
    payment_method: Literal['CREDIT_CARD', 'DEBIT_CARD', 'PAYPAL', 'BANK_TRANSFER']
    status: Literal['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED']
    gateway_response: Optional[dict]
    processed_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class OrderListResponse(BaseModel):
    orders: List[OrderResponse]
    total: int
    page: int
    page_size: int

class CustomerListResponse(BaseModel):
    customers: List[CustomerResponse]
    total: int
    page: int
    page_size: int

class PaymentListResponse(BaseModel):
    payments: List[PaymentResponse]
    total: int
    page: int
    page_size: int