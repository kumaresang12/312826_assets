"""Reports routes."""
from datetime import datetime, timedelta
from typing import Optional
from collections import defaultdict

from fastapi import APIRouter, Depends, Query

from src.schemas.reports import (
    ReportSummary,
    VolumeRow,
    CategoryVolumeRow,
    ResolutionTrendRow,
    AgentPerformanceRow,
)
from src.store.store import InMemoryStore, get_store
from src.store.models import User
from src.dependencies.auth import require_roles
from src.services.sla_service import compute_sla_status

router = APIRouter(prefix="/reports", tags=["reports"])


def parse_date(date_str: str | None) -> datetime | None:
    """Parse a date string to datetime."""
    if not date_str:
        return None
    try:
        return datetime.fromisoformat(date_str.replace("Z", "+00:00"))
    except ValueError:
        return None


def get_iso_week(dt: datetime) -> str:
    """Get ISO week string (YYYY-WXX)."""
    iso_cal = dt.isocalendar()
    return f"{iso_cal[0]}-W{iso_cal[1]:02d}"


@router.get("/summary", response_model=ReportSummary)
async def get_summary(
    startDate: Optional[str] = Query(None),
    endDate: Optional[str] = Query(None),
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> ReportSummary:
    """Get KPI summary for date range."""
    start = parse_date(startDate)
    end = parse_date(endDate)
    
    requests = list(store.requests.values())
    
    # Filter by date range
    if start:
        requests = [r for r in requests if r.created_at >= start]
    if end:
        requests = [r for r in requests if r.created_at <= end]
    
    total = len(requests)
    resolved = [r for r in requests if r.status in ("Resolved", "Closed")]
    open_requests = [r for r in requests if r.status == "Open"]
    pending = [r for r in requests if r.status == "Pending"]
    
    # Calculate average resolution time
    avg_resolution_time = None
    resolution_times = []
    for r in resolved:
        if r.resolved_at and r.created_at:
            hours = (r.resolved_at - r.created_at).total_seconds() / 3600
            resolution_times.append(hours)
    
    if resolution_times:
        avg_resolution_time = sum(resolution_times) / len(resolution_times)
    
    # Calculate SLA breach rate
    breached_count = 0
    for r in requests:
        sla_status, _ = compute_sla_status(r, store.sla_rules)
        if sla_status == "Breached":
            breached_count += 1
    
    breach_rate = (breached_count / total * 100) if total > 0 else 0
    
    return ReportSummary(
        totalRequests=total,
        resolvedRequests=len(resolved),
        avgResolutionTimeHours=round(avg_resolution_time, 2) if avg_resolution_time else None,
        slaBreachRate=round(breach_rate, 2),
        openRequests=len(open_requests),
        pendingRequests=len(pending)
    )


@router.get("/volume", response_model=list[VolumeRow])
async def get_volume(
    startDate: Optional[str] = Query(None),
    endDate: Optional[str] = Query(None),
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> list[VolumeRow]:
    """Get weekly volume data for bar chart."""
    start = parse_date(startDate)
    end = parse_date(endDate)
    
    requests = list(store.requests.values())
    
    if start:
        requests = [r for r in requests if r.created_at >= start]
    if end:
        requests = [r for r in requests if r.created_at <= end]
    
    # Group by ISO week
    weekly_counts: dict[str, int] = defaultdict(int)
    for r in requests:
        week = get_iso_week(r.created_at)
        weekly_counts[week] += 1
    
    # Sort by week
    result = [VolumeRow(week=week, count=count) for week, count in sorted(weekly_counts.items())]
    return result


@router.get("/by-category", response_model=list[CategoryVolumeRow])
async def get_by_category(
    startDate: Optional[str] = Query(None),
    endDate: Optional[str] = Query(None),
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> list[CategoryVolumeRow]:
    """Get request count by category for pie chart."""
    start = parse_date(startDate)
    end = parse_date(endDate)
    
    requests = list(store.requests.values())
    
    if start:
        requests = [r for r in requests if r.created_at >= start]
    if end:
        requests = [r for r in requests if r.created_at <= end]
    
    # Group by category
    category_counts: dict[str, int] = defaultdict(int)
    for r in requests:
        category_counts[r.category_id] += 1
    
    result = []
    for cat_id, count in category_counts.items():
        category = store.categories.get(cat_id)
        cat_name = category.name if category else "[Deleted Category]"
        result.append(CategoryVolumeRow(
            categoryId=cat_id,
            categoryName=cat_name,
            count=count
        ))
    
    result.sort(key=lambda x: x.count, reverse=True)
    return result


@router.get("/resolution-trend", response_model=list[ResolutionTrendRow])
async def get_resolution_trend(
    startDate: Optional[str] = Query(None),
    endDate: Optional[str] = Query(None),
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> list[ResolutionTrendRow]:
    """Get average resolution time per week for line chart."""
    start = parse_date(startDate)
    end = parse_date(endDate)
    
    requests = [
        r for r in store.requests.values()
        if r.status in ("Resolved", "Closed") and r.resolved_at
    ]
    
    if start:
        requests = [r for r in requests if r.resolved_at >= start]
    if end:
        requests = [r for r in requests if r.resolved_at <= end]
    
    # Group by week of resolution
    weekly_times: dict[str, list[float]] = defaultdict(list)
    for r in requests:
        if r.resolved_at and r.created_at:
            week = get_iso_week(r.resolved_at)
            hours = (r.resolved_at - r.created_at).total_seconds() / 3600
            weekly_times[week].append(hours)
    
    result = []
    for week, times in sorted(weekly_times.items()):
        avg = sum(times) / len(times) if times else None
        result.append(ResolutionTrendRow(
            week=week,
            avgResolutionTimeHours=round(avg, 2) if avg else None
        ))
    
    return result


@router.get("/agent-performance", response_model=list[AgentPerformanceRow])
async def get_agent_performance(
    startDate: Optional[str] = Query(None),
    endDate: Optional[str] = Query(None),
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> list[AgentPerformanceRow]:
    """Get per-agent performance metrics."""
    start = parse_date(startDate)
    end = parse_date(endDate)
    
    requests = list(store.requests.values())
    
    if start:
        requests = [r for r in requests if r.created_at >= start]
    if end:
        requests = [r for r in requests if r.created_at <= end]
    
    # Get all agents
    agents = [u for u in store.users.values() if u.role in ("Agent", "Admin")]
    
    result = []
    for agent in agents:
        assigned = [r for r in requests if r.assignee_id == agent.id]
        resolved = [r for r in assigned if r.status in ("Resolved", "Closed")]
        
        # Calculate average resolution time
        avg_resolution = None
        resolution_times = []
        for r in resolved:
            if r.resolved_at and r.created_at:
                hours = (r.resolved_at - r.created_at).total_seconds() / 3600
                resolution_times.append(hours)
        
        if resolution_times:
            avg_resolution = sum(resolution_times) / len(resolution_times)
        
        # Count SLA breaches
        breach_count = 0
        for r in assigned:
            sla_status, _ = compute_sla_status(r, store.sla_rules)
            if sla_status == "Breached":
                breach_count += 1
        
        result.append(AgentPerformanceRow(
            agentId=agent.id,
            agentName=agent.name,
            assignedTickets=len(assigned),
            resolvedTickets=len(resolved),
            avgResolutionTimeHours=round(avg_resolution, 2) if avg_resolution else None,
            slaBreachCount=breach_count,
            satisfactionScore=0.0  # Not implemented yet
        ))
    
    result.sort(key=lambda x: x.resolvedTickets, reverse=True)
    return result
