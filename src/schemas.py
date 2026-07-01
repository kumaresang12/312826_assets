"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Address schemas
class AddressInput(BaseModel):
    """Address input schema."""
    model_config = ConfigDict(from_attributes=True)
    
    full_name: str = Field(..., max_length=100)
    street: str = Field(..., max_length=200)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=100)
    postal_code: str = Field(..., max_length=20)
    country: str = Field(..., max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


# Product schemas
class ProductBase(BaseModel):
    """Base product schema with shared fields."""
    model_config = ConfigDict(from_attributes=True)
    
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    price: float = Field(..., gt=0)
    original_price: Optional[float] = Field(default=None, gt=0)
    category: Literal["electronics", "clothing", "home", "sports", "beauty"]
    image_url: str = Field(..., max_length=500)
    images: Optional[List[str]] = None
    sizes: Optional[List[Literal["XS", "S", "M", "L", "XL", "XXL"]]] = None
    colors: Optional[List[str]] = None
    stock_quantity: int = Field(default=0, ge=0)
    is_featured: bool = False
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    review_count: int = Field(default=0, ge=0)


class ProductCreate(ProductBase):
    """Product creation schema."""
    pass


class ProductUpdate(BaseModel):
    """Product update schema with all optional fields."""
    model_config = ConfigDict(from_attributes=True)
    
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    original_price: Optional[float] = Field(default=None, gt=0)
    category: Optional[Literal["electronics", "clothing", "home", "sports", "beauty"]] = None
    image_url: Optional[str] = Field(default=None, max_length=500)
    images: Optional[List[str]] = None
    sizes: Optional[List[Literal["XS", "S", "M", "L", "XL", "XXL"]]] = None
    colors: Optional[List[str]] = None
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    is_featured: Optional[bool] = None
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    review_count: Optional[int] = Field(default=None, ge=0)


class ProductResponse(ProductBase):
    """Product response schema with all fields."""
    id: str
    created_at: datetime
    updated_at: datetime


class ProductListResponse(BaseModel):
    """Paginated product list response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class FeaturedProductsResponse(BaseModel):
    """Featured products response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[ProductResponse]


# Banner schemas
class BannerBase(BaseModel):
    """Base banner schema."""
    model_config = ConfigDict(from_attributes=True)
    
    title: str = Field(..., max_length=100)
    subtitle: Optional[str] = Field(default=None, max_length=200)
    image_url: str = Field(..., max_length=500)
    link_url: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True
    display_order: int = Field(default=0, ge=0)


class BannerResponse(BannerBase):
    """Banner response schema."""
    id: str


class BannerListResponse(BaseModel):
    """Banner list response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[BannerResponse]


# Cart schemas
class CartItemCreateRequest(BaseModel):
    """Cart item creation request."""
    model_config = ConfigDict(from_attributes=True)
    
    session_id: str
    product_id: str
    quantity: int = Field(..., ge=1, le=99)
    selected_size: Optional[Literal["XS", "S", "M", "L", "XL", "XXL"]] = None
    selected_color: Optional[str] = Field(default=None, max_length=50)


class CartItemUpdateRequest(BaseModel):
    """Cart item update request."""
    model_config = ConfigDict(from_attributes=True)
    
    quantity: int = Field(..., ge=1, le=99)


class CartItemResponse(BaseModel):
    """Cart item response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    product_id: str
    product_name: str
    product_image: str
    unit_price: float
    quantity: int
    selected_size: Optional[str] = None
    selected_color: Optional[str] = None
    subtotal: float


class CartResponse(BaseModel):
    """Cart response with totals."""
    model_config = ConfigDict(from_attributes=True)
    
    session_id: str
    items: List[CartItemResponse]
    item_count: int
    subtotal: float
    tax: float
    shipping: float
    total: float


# Order schemas
class OrderItemResponse(BaseModel):
    """Order item response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    product_id: str
    product_name: str
    product_image: str
    unit_price: float
    quantity: int
    selected_size: Optional[str] = None
    selected_color: Optional[str] = None
    subtotal: float


class OrderCreateRequest(BaseModel):
    """Order creation request."""
    model_config = ConfigDict(from_attributes=True)
    
    user_id: str
    session_id: str
    shipping_address: AddressInput
    billing_address: AddressInput
    payment_method: Literal["credit_card", "paypal", "bank_transfer"]
    notes: Optional[str] = Field(default=None, max_length=500)


class OrderResponse(BaseModel):
    """Order response with full details."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    order_number: str
    user_id: str
    status: Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]
    items: List[OrderItemResponse]
    subtotal: float
    tax: float
    shipping: float
    total: float
    shipping_address: AddressInput
    billing_address: AddressInput
    payment_method: Literal["credit_card", "paypal", "bank_transfer"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OrderListResponse(BaseModel):
    """Paginated order list response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# User schemas
class UserBase(BaseModel):
    """Base user schema."""
    model_config = ConfigDict(from_attributes=True)
    
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    default_shipping_address: Optional[AddressInput] = None
    default_billing_address: Optional[AddressInput] = None


class UserCreate(UserBase):
    """User creation schema."""
    pass


class UserUpdateRequest(BaseModel):
    """User update request schema."""
    model_config = ConfigDict(from_attributes=True)
    
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    default_shipping_address: Optional[AddressInput] = None
    default_billing_address: Optional[AddressInput] = None


class UserResponse(UserBase):
    """User response schema."""
    id: str
    created_at: datetime
    updated_at: datetime


# Category schemas
class CategoryBase(BaseModel):
    """Base category schema."""
    model_config = ConfigDict(from_attributes=True)
    
    name: str = Field(..., max_length=100)
    slug: str = Field(..., max_length=100)
    image_url: Optional[str] = Field(default=None, max_length=500)


class CategoryResponse(CategoryBase):
    """Category response schema."""
    id: str
    product_count: int = 0


class CategoryListResponse(BaseModel):
    """Category list response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[CategoryResponse]


# Error schema
class ErrorResponse(BaseModel):
    """Error response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None