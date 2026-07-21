"""API routes for Service Desk Application."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Activity,
    BreachedTicket,
    CategoryCount,
    CategoryDistribution,
    DailyVolume,
    DashboardSummary,
    Employee,
    EmployeeBrief,
    EmployeeCreate,
    EmployeeListResponse,
    EmployeePerformance,
    EmployeeUpdate,
    EmployeeWorkload,
    InternalNote,
    InternalNoteCreate,
    MonthlySummary,
    PriorityDistribution,
    SLACompliance,
    SLAConfig,
    SLAHealth,
    StatusDistribution,
    TeamStats,
    Ticket,
    TicketAssign,
    TicketBrief,
    TicketCategory,
    TicketCreate,
    TicketListResponse,
    TicketPriority,
    TicketStatus,
    TicketUpdate,
    User,
    WeeklyResolution,
)
from src.services.core import (
    add_internal_note,
    assign_ticket,
    create_employee,
    create_ticket,
    get_all_employees,
    get_all_tickets,
    get_all_users,
    get_breached_tickets,
    get_category_distribution,
    get_daily_volume,
    get_dashboard_summary,
    get_employee,
    get_employee_performance,
    get_employee_workload,
    get_employees_brief,
    get_monthly_summary,
    get_priority_distribution,
    get_sla_compliance,
    get_sla_config,
    get_sla_health,
    get_status_distribution,
    get_team_stats,
    get_ticket,
    get_ticket_activities,
    get_ticket_notes,
    get_ticket_summary,
    get_top_categories,
    get_weekly_resolution,
    update_employee,
    update_ticket,
)

router = APIRouter()


# ========================
# Health Check
# ========================

@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


# ========================
# Users
# ========================

@router.get("/api/users", response_model=list[User])
async def list_users() -> list[User]:
    """Get all users (for reporter selection)."""
    return get_all_users()


# ========================
# SLA Config
# ========================

@router.get("/api/sla-config/{priority}", response_model=SLAConfig)
async def get_sla_config_by_priority(priority: TicketPriority) -> SLAConfig:
    """Get SLA config for a priority level."""
    config = get_sla_config(priority)
    if not config:
        raise HTTPException(status_code=404, detail="SLA config not found")
    return config


# ========================
# Tickets
# ========================

@router.get("/api/tickets", response_model=TicketListResponse)
async def list_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    category: Optional[TicketCategory] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> TicketListResponse:
    """Get all tickets with filtering and pagination."""
    items, total = get_all_tickets(
        status=status,
        priority=priority,
        category=category,
        assignee_id=assignee_id,
        search=search,
        page=page,
        page_size=page_size,
    )
    return TicketListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/api/tickets/summary")
async def tickets_summary() -> dict:
    """Get ticket summary counts."""
    return get_ticket_summary()


@router.post("/api/tickets", response_model=Ticket, status_code=201)
async def create_new_ticket(data: TicketCreate) -> Ticket:
    """Create a new ticket."""
    return create_ticket(data)


@router.get("/api/tickets/{ticket_id}", response_model=Ticket)
async def get_ticket_detail(ticket_id: str) -> Ticket:
    """Get a ticket by ID."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/tickets/{ticket_id}", response_model=Ticket)
async def update_ticket_detail(ticket_id: str, data: TicketUpdate) -> Ticket:
    """Update a ticket."""
    ticket = update_ticket(ticket_id, data)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/api/tickets/{ticket_id}/assign", response_model=Ticket)
async def assign_ticket_to_employee(ticket_id: str, data: TicketAssign) -> Ticket:
    """Assign a ticket to an employee."""
    # In a real app, actor_id would come from auth
    actor_id = "system"
    users = get_all_users()
    admin = next((u for u in users if "admin" in u.email.lower()), None)
    if admin:
        actor_id = admin.id
    
    ticket = assign_ticket(ticket_id, data, actor_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket or employee not found")
    return ticket


@router.get("/api/tickets/{ticket_id}/activity", response_model=list[Activity])
async def get_ticket_activity(ticket_id: str) -> list[Activity]:
    """Get activity log for a ticket."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return get_ticket_activities(ticket_id)


@router.post("/api/tickets/{ticket_id}/notes", response_model=InternalNote, status_code=201)
async def add_ticket_note(ticket_id: str, data: InternalNoteCreate) -> InternalNote:
    """Add an internal note to a ticket."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # In a real app, author_id would come from auth
    users = get_all_users()
    admin = next((u for u in users if "admin" in u.email.lower()), None)
    author_id = admin.id if admin else "system"
    
    return add_internal_note(ticket_id, author_id, data.content)


@router.get("/api/tickets/{ticket_id}/notes", response_model=list[InternalNote])
async def get_ticket_internal_notes(ticket_id: str) -> list[InternalNote]:
    """Get internal notes for a ticket."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return get_ticket_notes(ticket_id)


# ========================
# Employees
# ========================

@router.get("/api/employees", response_model=EmployeeListResponse)
async def list_employees(search: Optional[str] = None) -> EmployeeListResponse:
    """Get all employees."""
    employees = get_all_employees(search)
    return EmployeeListResponse(items=employees, total=len(employees))


@router.get("/api/employees/brief", response_model=list[EmployeeBrief])
async def list_employees_brief(search: Optional[str] = None) -> list[EmployeeBrief]:
    """Get brief employee info for assignment UI."""
    return get_employees_brief(search)


@router.get("/api/employees/stats", response_model=TeamStats)
async def get_employees_stats() -> TeamStats:
    """Get team statistics."""
    return get_team_stats()


@router.post("/api/employees", response_model=Employee, status_code=201)
async def create_new_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    return create_employee(data)


@router.get("/api/employees/{employee_id}", response_model=Employee)
async def get_employee_detail(employee_id: str) -> Employee:
    """Get an employee by ID."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.patch("/api/employees/{employee_id}", response_model=Employee)
async def update_employee_detail(employee_id: str, data: EmployeeUpdate) -> Employee:
    """Update an employee."""
    employee = update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


# ========================
# Dashboard
# ========================

@router.get("/api/dashboard/summary", response_model=DashboardSummary)
async def dashboard_summary() -> DashboardSummary:
    """Get dashboard KPI summary."""
    return get_dashboard_summary()


@router.get("/api/dashboard/tickets-by-status", response_model=list[StatusDistribution])
async def dashboard_tickets_by_status() -> list[StatusDistribution]:
    """Get ticket distribution by status."""
    return get_status_distribution()


@router.get("/api/dashboard/tickets-by-priority", response_model=list[PriorityDistribution])
async def dashboard_tickets_by_priority() -> list[PriorityDistribution]:
    """Get ticket distribution by priority."""
    return get_priority_distribution()


@router.get("/api/dashboard/top-categories", response_model=list[CategoryCount])
async def dashboard_top_categories() -> list[CategoryCount]:
    """Get top categories by ticket count."""
    return get_top_categories()


@router.get("/api/dashboard/workload", response_model=list[EmployeeWorkload])
async def dashboard_workload() -> list[EmployeeWorkload]:
    """Get employee workload summary."""
    return get_employee_workload()


@router.get("/api/dashboard/sla-health", response_model=SLAHealth)
async def dashboard_sla_health() -> SLAHealth:
    """Get SLA health metrics."""
    return get_sla_health()


@router.get("/api/dashboard/breached", response_model=list[BreachedTicket])
async def dashboard_breached() -> list[BreachedTicket]:
    """Get breached tickets list."""
    return get_breached_tickets()


# ========================
# Reports
# ========================

@router.get("/api/reports/monthly", response_model=MonthlySummary)
async def reports_monthly(period: str = "Jul 2026") -> MonthlySummary:
    """Get monthly summary."""
    return get_monthly_summary(period)


@router.get("/api/reports/volume", response_model=list[DailyVolume])
async def reports_volume(period: str = "Jul 2026") -> list[DailyVolume]:
    """Get daily ticket volume."""
    return get_daily_volume(period)


@router.get("/api/reports/categories", response_model=list[CategoryDistribution])
async def reports_categories() -> list[CategoryDistribution]:
    """Get ticket distribution by category."""
    return get_category_distribution()


@router.get("/api/reports/performance", response_model=list[EmployeePerformance])
async def reports_performance() -> list[EmployeePerformance]:
    """Get employee performance data."""
    return get_employee_performance()


@router.get("/api/reports/resolution-trend", response_model=list[WeeklyResolution])
async def reports_resolution_trend() -> list[WeeklyResolution]:
    """Get weekly resolution time trend."""
    return get_weekly_resolution()


@router.get("/api/reports/sla-compliance", response_model=list[SLACompliance])
async def reports_sla_compliance() -> list[SLACompliance]:
    """Get SLA compliance by priority."""
    return get_sla_compliance()
