from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime
from decimal import Decimal

# Base schemas
class RestaurantBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    cuisine_type: Literal["indian", "chinese", "italian", "mexican", "thai", "american"]
    address: str = Field(..., max_length=500)
    neighborhood: Optional[str] = Field(None, max_length=100)
    phone: str = Field(..., max_length=20)
    email: str = Field(..., format="email")
    website: Optional[str] = Field(None, format="uri")
    price_range: Literal["$", "$$", "$$$"]
    delivery_available: bool = True
    pickup_available: bool = True
    delivery_fee: Optional[Decimal] = Field(None, ge=0)
    minimum_order: Optional[Decimal] = Field(None, ge=0)
    average_delivery_time: Optional[int] = Field(None, ge=10, le=120)
    commission_rate: Optional[Decimal] = Field(None, ge=0.18, le=0.22)

class RestaurantRequest(RestaurantBase):
    pass

class RestaurantResponse(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rating: Decimal
    review_count: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

class OfferBase(BaseModel):
    restaurant_id: str = Field(..., format="uuid")
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    offer_type: Literal["percentage", "fixed_amount", "free_delivery", "buy_one_get_one"]
    discount_value: Optional[Decimal] = Field(None, ge=0)
    minimum_order_value: Optional[Decimal] = Field(None, ge=0)
    maximum_discount: Optional[Decimal] = Field(None, ge=0)
    valid_from: datetime
    valid_until: datetime
    usage_limit: Optional[int] = Field(None, ge=1)
    terms_conditions: Optional[str] = Field(None, max_length=1000)

class OfferRequest(OfferBase):
    pass

class OfferResponse(OfferBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    restaurant_name: str
    usage_count: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

class OrderBase(BaseModel):
    restaurant_id: str = Field(..., format="uuid")
    customer_email: str = Field(..., format="email")
    customer_name: Optional[str] = Field(None, max_length=100)
    customer_phone: str = Field(..., max_length=20)
    delivery_type: Literal["pickup", "delivery"]
    delivery_address: Optional[str] = Field(None, max_length=500)
    special_instructions: Optional[str] = Field(None, max_length=500)
    items: str = Field(..., description="JSON string of order items")
    offer_id: Optional[str] = Field(None, format="uuid")
    loyalty_points_used: int = Field(0, ge=0)

class OrderRequest(OrderBase):
    pass

class OrderUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]] = None
    estimated_delivery_time: Optional[datetime] = None
    tracking_url: Optional[str] = Field(None, format="uri")
    cancellation_reason: Optional[str] = Field(None, max_length=500)

class OrderResponse(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    restaurant_name: str
    status: Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]
    subtotal: Decimal
    delivery_fee: Decimal
    tax_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    loyalty_points_earned: int
    estimated_delivery_time: Optional[datetime] = None
    tracking_url: Optional[str] = None
    cancellation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class LoyaltyTransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_email: str = Field(..., format="email")
    transaction_type: Literal["earned", "redeemed", "expired"]
    points: int
    order_id: Optional[str] = Field(None, format="uuid")
    description: Optional[str] = Field(None, max_length=200)
    created_at: datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Pagination response wrappers
class RestaurantListResponse(BaseModel):
    items: List[RestaurantResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class OfferListResponse(BaseModel):
    items: List[OfferResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class OrderListResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class LoyaltyPointsResponse(BaseModel):
    balance: int = Field(..., ge=0)
    tier: Literal["bronze", "silver", "gold", "platinum"]
    transactions: dict

class RedeemPointsRequest(BaseModel):
    customer_email: str = Field(..., format="email")
    points_to_redeem: int = Field(..., ge=1)
    order_id: str = Field(..., format="uuid")