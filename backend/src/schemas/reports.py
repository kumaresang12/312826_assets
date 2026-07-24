"""Report schemas."""
from pydantic import BaseModel


class ReportSummary(BaseModel):
    totalRequests: int
    resolvedRequests: int
    avgResolutionTimeHours: float | None = None
    slaBreachRate: float
    openRequests: int
    pendingRequests: int


class VolumeRow(BaseModel):
    week: str
    count: int


class CategoryVolumeRow(BaseModel):
    categoryId: str
    categoryName: str
    count: int


class ResolutionTrendRow(BaseModel):
    week: str
    avgResolutionTimeHours: float | None = None


class AgentPerformanceRow(BaseModel):
    agentId: str
    agentName: str
    assignedTickets: int
    resolvedTickets: int
    avgResolutionTimeHours: float | None = None
    slaBreachCount: int
    satisfactionScore: float = 0.0
