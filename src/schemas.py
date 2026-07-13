from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Category Schemas
class CategoryBase(BaseModel):
    name: str = Field(..., max_length=100)
    type: Literal["income", "expense"]
    color: str = Field(..., max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")

class CategoryRequest(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    type: Optional[Literal["income", "expense"]] = None
    color: Optional[str] = Field(None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# Transaction Schemas
class TransactionBase(BaseModel):
    date: date
    amount: Decimal = Field(..., gt=0)
    description: str = Field(..., max_length=500)
    category_id: str
    type: Literal["income", "expense"]

class TransactionRequest(TransactionBase):
    pass

class TransactionUpdate(BaseModel):
    date: Optional[date] = None
    amount: Optional[Decimal] = Field(None, gt=0)
    description: Optional[str] = Field(None, max_length=500)
    category_id: Optional[str] = None
    type: Optional[Literal["income", "expense"]] = None

class TransactionResponse(TransactionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    category_name: str
    created_at: datetime
    updated_at: datetime

# Pagination and List Response Schemas
class TransactionListResponse(BaseModel):
    transactions: List[TransactionResponse]
    total_count: int
    page: int
    page_size: int
    total_pages: int

class CategoryListResponse(BaseModel):
    categories: List[CategoryResponse]

# Analytics Schemas
class MonthlySummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    month: str
    total_income: Decimal
    total_expenses: Decimal
    net_income: Decimal
    income_count: int
    expense_count: int

class MonthlyChartData(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    month: str
    income: Decimal
    expenses: Decimal

class ChartDataResponse(BaseModel):
    months: List[MonthlyChartData]

# Health Check Schema
class HealthResponse(BaseModel):
    status: str