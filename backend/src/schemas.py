"""Pydantic schemas for the Dashboard API."""

from datetime import date
from enum import Enum
from typing import Optional

from pydantic import BaseModel


class Priority(str, Enum):
    """Task priority levels."""
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class Task(BaseModel):
    """Task model."""
    id: str
    task_key: str  # e.g., FIG-123
    title: str
    project: str
    priority: Priority
    due_date: date
    owner_id: str


class TaskCreate(BaseModel):
    """Task creation input."""
    title: str
    project: str
    priority: Priority
    due_date: date
    owner_id: str


class TaskUpdate(BaseModel):
    """Task update input."""
    title: Optional[str] = None
    project: Optional[str] = None
    priority: Optional[Priority] = None
    due_date: Optional[date] = None
    owner_id: Optional[str] = None


class Project(BaseModel):
    """Project model."""
    id: str
    name: str


class Owner(BaseModel):
    """Owner/user model."""
    id: str
    name: str
    email: str
    avatar_url: Optional[str] = None


class MetricCard(BaseModel):
    """Dashboard metric card."""
    id: str
    title: str
    value: str
    change: str  # e.g., "+20% month over month"


class SourceSession(BaseModel):
    """Source session data for dashboard."""
    id: str
    source: str
    sessions: int
    change: str  # e.g., "+84%"


class ChartDataPoint(BaseModel):
    """Single data point for charts."""
    label: str
    value: float


class BarChartData(BaseModel):
    """Bar chart data."""
    title: str
    data: list[ChartDataPoint]


class LineChartData(BaseModel):
    """Line chart data."""
    title: str
    data: list[ChartDataPoint]


class DashboardData(BaseModel):
    """Complete dashboard data."""
    metrics: list[MetricCard]
    bar_chart: BarChartData
    line_chart: LineChartData
    sources: list[SourceSession]
    people: list[Owner]
