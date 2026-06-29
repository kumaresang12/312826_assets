"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator, EmailStr


class ErrorResponse(BaseModel):
    """Error response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class CategoryBase(BaseModel):
    """Base category schema."""
    name: str = Field(..., max_length=100)
    slug: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    image_url: Optional[str] = Field(None, max_length=500)


class CategoryCreate(CategoryBase):
    """Category creation schema."""
    pass


class CategoryUpdate(BaseModel):
    """Category update schema."""
    name: Optional[str] = Field(None, max_length=100)
    slug: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    image_url: Optional[str] = Field(None, max_length=500)


class CategoryResponse(CategoryBase):
    """Category response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    product_count: int = 0
    created_at: datetime
    updated_at: datetime


class CategoryListResponse(BaseModel):
    """Category list response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[CategoryResponse]
    total: int


class ProductImageResponse(BaseModel):
    """Product image response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    image_url: str = Field(..., max_length=500)
    alt_text: Optional[str] = Field(None, max_length=200)
    display_order: int = 0
    is_primary: bool = False


class ProductVariantResponse(BaseModel):
    """Product variant response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    sku: str = Field(..., max_length=50)
    name: str = Field(..., max_length=100)
    variant_type: Literal["size", "color", "material", "style"]
    variant_value: str = Field(..., max_length=50)
    price_adjustment: float = 0
    stock_quantity: int = 0
    is_available: bool = False


class ProductListResponse(BaseModel):
    """Product list response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    sku: str = Field(..., max_length=50)
    name: str = Field(..., max_length=200)
    slug: str = Field(..., max_length=200)
    short_description: Optional[str] = Field(None, max_length=300)
    price: float
    sale_price: Optional[float] = None
    currency: str = Field(default="USD", max_length=3)
    primary_image_url: Optional[str] = Field(None, max_length=500)
    category_id: str
    category_name: str = Field(..., max_length=100)
    average_rating: Optional[float] = None
    review_count: int = 0
    stock_quantity: int = 0
    is_in_stock: bool = False
    created_at: datetime


class ProductDetailResponse(BaseModel):
    """Product detail response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    sku: str = Field(..., max_length=50)
    name: str = Field(..., max_length=200)
    slug: str = Field(..., max_length=200)
    short_description: Optional[str] = Field(None, max_length=300)
    full_description: Optional[str] = None
    price: float
    sale_price: Optional[float] = None
    currency: str = Field(default="USD", max_length=3)
    category_id: str
    category_name: str = Field(..., max_length=100)
    average_rating: Optional[float] = None
    review_count: int = 0
    stock_quantity: int = 0
    is_in_stock: bool = False
    images: List[ProductImageResponse] = []
    variants: List[ProductVariantResponse] = []
    specifications: Optional[dict[str, str]] = None
    created_at: datetime
    updated_at: datetime


class ProductPaginatedResponse(BaseModel):
    """Paginated product list response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[ProductListResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RelatedProductsResponse(BaseModel):
    """Related products response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[ProductListResponse]


class ReviewBase(BaseModel):
    """Base review schema."""
    reviewer_name: str = Field(..., min_length=1, max_length=100)
    reviewer_email: str = Field(..., max_length=200)
    rating: int = Field(..., ge=1, le=5)
    title: Optional[str] = Field(None, max_length=150)
    comment: str = Field(..., min_length=10, max_length=2000)
    
    @field_validator('reviewer_email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        if '@' not in v or '.' not in v.split('@')[-1]:
            raise ValueError('Invalid email format')
        return v


class ReviewCreateRequest(ReviewBase):
    """Review creation request schema."""
    pass


class ReviewResponse(BaseModel):
    """Review response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    product_id: str
    reviewer_name: str = Field(..., max_length=100)
    reviewer_email: str = Field(..., max_length=200)
    rating: int = Field(..., ge=1, le=5)
    title: Optional[str] = Field(None, max_length=150)
    comment: str = Field(..., max_length=2000)
    helpful_count: int = 0
    is_verified_purchase: bool = False
    created_at: datetime


class ReviewPaginatedResponse(BaseModel):
    """Paginated review list response."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[ReviewResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "healthy"