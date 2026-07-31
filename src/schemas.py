"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserRegisterRequest(BaseModel):
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)


class UserLoginRequest(BaseModel):
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., max_length=128)


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: Literal["customer", "admin"]
    created_at: datetime
    updated_at: datetime


class UserProfileUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    current_password: Optional[str] = Field(default=None, max_length=128)
    new_password: Optional[str] = Field(default=None, min_length=8, max_length=128)


class AuthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int = 900
    user: UserProfileResponse


# Address Schemas
class AddressCreateRequest(BaseModel):
    label: Optional[str] = Field(default=None, max_length=50)
    address_line1: str = Field(..., max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=100)
    postal_code: str = Field(..., max_length=20)
    country: str = Field(..., max_length=100)
    is_default: bool = False


class AddressUpdateRequest(BaseModel):
    label: Optional[str] = Field(default=None, max_length=50)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    is_default: Optional[bool] = None


class AddressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    label: Optional[str] = None
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    country: str
    is_default: bool
    created_at: datetime
    updated_at: datetime


# Category Schemas
class CategoryCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    slug: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    parent_id: Optional[str] = None
    image_url: Optional[str] = Field(default=None, max_length=500)


class CategoryUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    parent_id: Optional[str] = None
    image_url: Optional[str] = Field(default=None, max_length=500)


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    slug: str
    description: Optional[str] = None
    parent_id: Optional[str] = None
    image_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Product Schemas
class ProductCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    slug: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    specifications: Optional[dict[str, str]] = None
    price: float = Field(..., gt=0)
    compare_at_price: Optional[float] = Field(default=None, ge=0)
    category_id: str
    stock_quantity: int = Field(default=0, ge=0)
    sku: Optional[str] = Field(default=None, max_length=50)
    images: Optional[List[str]] = Field(default_factory=list, max_length=10)
    is_active: bool = True


class ProductUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    specifications: Optional[dict[str, str]] = None
    price: Optional[float] = Field(default=None, gt=0)
    compare_at_price: Optional[float] = Field(default=None, ge=0)
    category_id: Optional[str] = None
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    sku: Optional[str] = Field(default=None, max_length=50)
    images: Optional[List[str]] = Field(default=None, max_length=10)
    is_active: Optional[bool] = None


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    slug: str
    description: Optional[str] = None
    specifications: Optional[dict[str, str]] = None
    price: float
    compare_at_price: Optional[float] = None
    category_id: str
    category_name: str
    stock_quantity: int
    sku: Optional[str] = None
    images: List[str] = Field(default_factory=list)
    rating: float = 0
    review_count: int = 0
    is_active: bool
    seller_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ProductListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Cart Schemas
class CartItemAddRequest(BaseModel):
    product_id: str
    quantity: int = Field(..., ge=1, le=99)


class CartItemUpdateRequest(BaseModel):
    quantity: int = Field(..., ge=1, le=99)


class CartItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    product_id: str
    product_name: str
    product_image: Optional[str] = None
    unit_price: float
    quantity: int
    subtotal: float
    stock_available: int


class CartResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    items: List[CartItemResponse]
    item_count: int
    subtotal: float
    tax_estimate: float
    shipping_estimate: float
    total: float


# Checkout Schemas
class CheckoutSessionRequest(BaseModel):
    shipping_address_id: str
    billing_address_id: Optional[str] = None
    email: Optional[EmailStr] = Field(default=None, max_length=255)


class CheckoutSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    checkout_url: str
    order_id: str


# Order Schemas
class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    product_id: str
    product_name: str
    product_image: Optional[str] = None
    sku: Optional[str] = None
    unit_price: float
    quantity: int
    subtotal: float


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    user_id: Optional[str] = None
    customer_email: str
    status: Literal["pending", "paid", "shipped", "delivered", "cancelled"]
    items: List[OrderItemResponse]
    subtotal: float
    tax_amount: float
    shipping_amount: float
    total_amount: float
    shipping_address: AddressResponse
    billing_address: Optional[AddressResponse] = None
    tracking_number: Optional[str] = None
    stripe_session_id: Optional[str] = None
    paid_at: Optional[datetime] = None
    shipped_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class OrderUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "paid", "shipped", "delivered", "cancelled"]] = None
    tracking_number: Optional[str] = Field(default=None, max_length=100)


# Password Reset
class PasswordResetRequest(BaseModel):
    email: EmailStr = Field(..., max_length=255)