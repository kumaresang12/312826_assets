from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any, Dict
from datetime import datetime
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[Dict[str, Any]] = None

class Address(BaseModel):
    street: str = Field(max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)
    postal_code: str = Field(max_length=20)
    country: str = Field(max_length=100)

class OrderItem(BaseModel):
    product_id: str
    quantity: int = Field(ge=1)

class OrderItemResponse(BaseModel):
    product_id: str
    product_name: str
    quantity: int = Field(ge=1)
    unit_price: Decimal
    total_price: Decimal

class CreateOrderRequest(BaseModel):
    customer_email: str = Field(max_length=255)
    customer_phone: str = Field(max_length=20)
    shipping_address: Address
    billing_address: Optional[Address] = None
    items: List[OrderItem] = Field(min_length=1)
    notes: Optional[str] = Field(max_length=1000, default=None)

class UpdateOrderRequest(BaseModel):
    status: Optional[Literal['CANCELLED']] = None
    notes: Optional[str] = Field(max_length=1000, default=None)

class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    status: Literal['PENDING_PAYMENT', 'PAYMENT_AUTHORIZED', 'CONFIRMED', 'PARTIALLY_SHIPPED', 'SHIPPED', 'COMPLETED', 'PAYMENT_FAILED', 'CANCELLED']
    customer_email: str
    customer_phone: str
    shipping_address: Address
    billing_address: Optional[Address] = None
    items: List[OrderItemResponse]
    total_amount: Decimal
    payment_id: Optional[str] = None
    tracking_number: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class OrderListResponse(BaseModel):
    data: List[OrderResponse]
    total: int
    page: int
    page_size: int

class OrderEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_id: str
    event_type: Literal['ORDER_CREATED', 'PAYMENT_AUTHORIZED', 'INVENTORY_RESERVED', 'PAYMENT_CAPTURED', 'INVENTORY_ALLOCATED', 'ORDER_CONFIRMED', 'SHIPMENT_DISPATCHED', 'ORDER_DELIVERED', 'PAYMENT_FAILED', 'ORDER_CANCELLED']
    status: Literal['SUCCESS', 'FAILED', 'PENDING']
    details: Optional[Dict[str, Any]] = None
    created_at: datetime

class OrderEventListResponse(BaseModel):
    data: List[OrderEventResponse]

class CreateProductRequest(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(max_length=1000, default=None)
    price: Decimal = Field(ge=0)
    category: str = Field(max_length=100)
    stock_quantity: int = Field(ge=0)
    sku: Optional[str] = Field(max_length=50, default=None)

class UpdateProductRequest(BaseModel):
    name: Optional[str] = Field(max_length=255, default=None)
    description: Optional[str] = Field(max_length=1000, default=None)
    price: Optional[Decimal] = Field(ge=0, default=None)
    category: Optional[str] = Field(max_length=100, default=None)
    stock_quantity: Optional[int] = Field(ge=0, default=None)

class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    price: Decimal
    category: str
    stock_quantity: int
    sku: str
    created_at: datetime
    updated_at: datetime

class ProductListResponse(BaseModel):
    data: List[ProductResponse]
    total: int
    page: int
    page_size: int

class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_id: str
    type: Literal['EMAIL', 'SMS', 'PUSH']
    recipient: str
    subject: str
    message: Optional[str] = None
    status: Literal['PENDING', 'SENT', 'DELIVERED', 'FAILED']
    sent_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class NotificationListResponse(BaseModel):
    data: List[NotificationResponse]
    total: int
    page: int
    page_size: int