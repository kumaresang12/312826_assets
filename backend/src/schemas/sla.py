"""SLA rule schemas."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class SLARuleCreate(BaseModel):
    categoryId: str
    priority: Literal["Low", "Medium", "High", "Critical"]
    responseTimeHours: float = Field(gt=0)
    resolutionTimeHours: float = Field(gt=0)
    escalationPolicy: str | None = None

    @model_validator(mode="after")
    def resolution_gte_response(self):
        if self.resolutionTimeHours < self.responseTimeHours:
            raise ValueError("Resolution time must be >= response time")
        return self


class SLARulePatch(BaseModel):
    categoryId: str | None = None
    priority: Literal["Low", "Medium", "High", "Critical"] | None = None
    responseTimeHours: float | None = Field(default=None, gt=0)
    resolutionTimeHours: float | None = Field(default=None, gt=0)
    escalationPolicy: str | None = None


class SLARuleOut(BaseModel):
    id: str
    categoryId: str
    categoryName: str
    priority: str
    responseTimeHours: float
    resolutionTimeHours: float
    escalationPolicy: str | None = None
    createdAt: datetime
