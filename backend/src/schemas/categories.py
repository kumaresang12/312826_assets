"""Category schemas."""
from datetime import datetime

from pydantic import BaseModel, Field


class SubCategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class SubCategoryPatch(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class SubCategoryOut(BaseModel):
    id: str
    categoryId: str
    name: str
    isDeleted: bool
    createdAt: datetime


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = None


class CategoryPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = None


class CategoryOut(BaseModel):
    id: str
    name: str
    description: str | None = None
    isDeleted: bool
    createdAt: datetime
    subCategories: list[SubCategoryOut]
