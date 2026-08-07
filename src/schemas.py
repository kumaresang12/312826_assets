"""Pydantic schemas for request/response validation."""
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


# Product Schemas
class ProductBase(BaseModel):
    sku: str = Field(max_length=50)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: float = Field(ge=0)
    stock_quantity: int = Field(ge=0)
    category: Literal["electronics", "clothing", "home", "food", "other"]
    status: Literal["active", "inactive", "discontinued"] = "active"


class ProductCreate(BaseModel):
    sku: str = Field(max_length=50)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: float = Field(ge=0)
    stock_quantity: int = Field(ge=0)
    category: Literal["electronics", "clothing", "home", "food", "other"]
    status: Literal["active", "inactive", "discontinued"] = "active"


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: Optional[float] = Field(default=None, ge=0)
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    category: Optional[Literal["electronics", "clothing", "home", "food", "other"]] = None
    status: Optional[Literal["active", "inactive", "discontinued"]] = None


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sku: str
    name: str
    description: Optional[str] = None
    price: float
    stock_quantity: int
    category: Literal["electronics", "clothing", "home", "food", "other"]
    status: Literal["active", "inactive", "discontinued"]
    created_at: datetime
    updated_at: datetime


class ProductListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Order Item Schemas
class OrderItemCreate(BaseModel):
    product_id: str
    quantity: int = Field(ge=1)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_id: str
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    line_total: float


# Order Schemas
class OrderBase(BaseModel):
    customer_name: str = Field(max_length=200)
    customer_email: str = Field(max_length=255)
    shipping_address: str = Field(max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class OrderCreate(BaseModel):
    customer_name: str = Field(max_length=200)
    customer_email: str = Field(max_length=255)
    shipping_address: str = Field(max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    items: List[OrderItemCreate] = Field(min_length=1)


class OrderUpdate(BaseModel):
    customer_name: Optional[str] = Field(default=None, max_length=200)
    customer_email: Optional[str] = Field(default=None, max_length=255)
    shipping_address: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_name: str
    customer_email: str
    shipping_address: str
    status: Literal["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]
    total_amount: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OrderWithItemsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_name: str
    customer_email: str
    shipping_address: str
    status: Literal["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]
    total_amount: float
    notes: Optional[str] = None
    items: List[OrderItemResponse]
    created_at: datetime
    updated_at: datetime


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Shipment Schemas
class ShipmentCreate(BaseModel):
    order_id: str
    carrier: Literal["fedex", "ups", "dhl", "usps"]
    estimated_delivery: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class ShipmentUpdate(BaseModel):
    carrier: Optional[Literal["fedex", "ups", "dhl", "usps"]] = None
    status: Optional[Literal["preparing", "dispatched", "in_transit", "delivered", "returned"]] = None
    shipped_at: Optional[datetime] = None
    estimated_delivery: Optional[date] = None
    delivered_at: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class ShipmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_id: str
    tracking_number: str
    carrier: Literal["fedex", "ups", "dhl", "usps"]
    status: Literal["preparing", "dispatched", "in_transit", "delivered", "returned"]
    shipped_at: Optional[datetime] = None
    estimated_delivery: Optional[date] = None
    delivered_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ShipmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ShipmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int