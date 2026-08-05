"""API routes for AIRE Worklist Application."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Ticket,
    TicketCreate,
    TicketUpdate,
    TicketStatus,
    TicketPriority,
    TicketWithDetails,
    Employee,
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeAvailability,
    EmployeeWithStats,
    EmployeeStats,
    Category,
    Activity,
    Note,
    NoteCreate,
    AssignTicketInput,
    StatusUpdateInput,
    DashboardSummary,
    SlaHealth,
    EmployeeWorkload,
    TicketsByStatus,
    PriorityDistribution,
    CategoryCount,
    MonthlyReport,
    VolumeTrendPoint,
    EmployeePerformance,
    SlaPriorityCompliance,
    CategoryBreakdown,
    PaginatedTickets,
    PaginatedEmployees,
)
from src.services.core import (
    create_ticket,
    get_ticket,
    get_ticket_with_details,
    list_tickets,
    update_ticket,
    assign_ticket,
    delete_ticket,
    create_employee,
    get_employee,
    get_employee_with_stats,
    list_employees,
    list_available_employees,
    update_employee,
    get_employee_stats,
    list_categories,
    get_category,
    get_ticket_activities,
    create_note,
    get_ticket_notes,
    get_dashboard_summary,
    get_sla_health,
    get_tickets_by_status,
    get_priority_distribution,
    get_category_counts,
    get_employee_workloads,
    get_breached_tickets,
    get_monthly_report,
    get_volume_trend,
    get_employee_performance_report,
    get_sla_compliance_by_priority,
    get_category_breakdown,
)

router = APIRouter()


# Health Check
@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "aire-worklist"}


# Ticket Endpoints
@router.get("/api/v1/tickets", response_model=PaginatedTickets)
async def api_list_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    category: Optional[str] = Query(None, alias="category_id"),
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    sort_by: str = Query("created", pattern="^(created|updated|sla_due|priority)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
) -> PaginatedTickets:
    """List all tickets with filtering and pagination."""
    items, total = list_tickets(
        status=status,
        priority=priority,
        category_id=category,
        assignee_id=assignee_id,
        search=search,
        page=page,
        limit=limit,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    pages = (total + limit - 1) // limit
    return PaginatedTickets(items=items, total=total, page=page, limit=limit, pages=pages)


@router.get("/api/v1/tickets/{ticket_id}", response_model=TicketWithDetails)
async def api_get_ticket(ticket_id: str) -> TicketWithDetails:
    """Get a ticket by ID."""
    ticket = get_ticket_with_details(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/api/v1/tickets", response_model=Ticket, status_code=201)
async def api_create_ticket(data: TicketCreate) -> Ticket:
    """Create a new ticket."""
    return create_ticket(data)


@router.put("/api/v1/tickets/{ticket_id}", response_model=Ticket)
async def api_update_ticket(ticket_id: str, data: TicketUpdate) -> Ticket:
    """Update a ticket."""
    ticket = update_ticket(ticket_id, data)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/v1/tickets/{ticket_id}/status", response_model=Ticket)
async def api_update_ticket_status(ticket_id: str, data: StatusUpdateInput) -> Ticket:
    """Update ticket status only."""
    update_data = TicketUpdate(status=data.status)
    ticket = update_ticket(ticket_id, update_data)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/v1/tickets/{ticket_id}/assign", response_model=Ticket)
async def api_assign_ticket(ticket_id: str, data: AssignTicketInput) -> Ticket:
    """Assign a ticket to an employee."""
    ticket = assign_ticket(
        ticket_id=ticket_id,
        assignee_id=data.assignee_id,
        actor_id="current-user",  # Would come from auth
        actor_name="Current User",
        note=data.internal_note,
    )
    if not ticket:
        raise HTTPException(
            status_code=400,
            detail="Assignment failed. Ticket not found or employee unavailable.",
        )
    return ticket


@router.delete("/api/v1/tickets/{ticket_id}")
async def api_delete_ticket(ticket_id: str) -> dict:
    """Soft delete (close) a ticket."""
    if not delete_ticket(ticket_id):
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"message": "Ticket closed"}


# Ticket Activities & Notes
@router.get("/api/v1/tickets/{ticket_id}/activities", response_model=list[Activity])
async def api_get_ticket_activities(ticket_id: str) -> list[Activity]:
    """Get activity feed for a ticket."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return get_ticket_activities(ticket_id)


@router.get("/api/v1/tickets/{ticket_id}/notes", response_model=list[Note])
async def api_get_ticket_notes(ticket_id: str) -> list[Note]:
    """Get internal notes for a ticket."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return get_ticket_notes(ticket_id)


@router.post("/api/v1/tickets/{ticket_id}/notes", response_model=Note, status_code=201)
async def api_create_note(ticket_id: str, data: NoteCreate) -> Note:
    """Add internal note to a ticket."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return create_note(
        ticket_id=ticket_id,
        author_id="current-user",  # Would come from auth
        author_name="Current User",
        content=data.content,
    )


# Employee Endpoints
@router.get("/api/v1/employees", response_model=PaginatedEmployees)
async def api_list_employees(
    skill: Optional[str] = None,
    availability: Optional[EmployeeAvailability] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
) -> PaginatedEmployees:
    """List all employees with filtering and pagination."""
    items, total = list_employees(
        skill=skill,
        availability=availability,
        search=search,
        page=page,
        limit=limit,
    )
    pages = (total + limit - 1) // limit
    return PaginatedEmployees(items=items, total=total, page=page, limit=limit, pages=pages)


@router.get("/api/v1/employees/available", response_model=list[EmployeeWithStats])
async def api_list_available_employees() -> list[EmployeeWithStats]:
    """List employees available for ticket assignment."""
    return list_available_employees()


@router.get("/api/v1/employees/{employee_id}", response_model=EmployeeWithStats)
async def api_get_employee(employee_id: str) -> EmployeeWithStats:
    """Get an employee by ID."""
    employee = get_employee_with_stats(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("/api/v1/employees", response_model=Employee, status_code=201)
async def api_create_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    return create_employee(data)


@router.put("/api/v1/employees/{employee_id}", response_model=Employee)
async def api_update_employee(employee_id: str, data: EmployeeUpdate) -> Employee:
    """Update an employee."""
    employee = update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.get("/api/v1/employees/{employee_id}/stats", response_model=EmployeeStats)
async def api_get_employee_stats(employee_id: str) -> EmployeeStats:
    """Get performance stats for an employee."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return get_employee_stats(employee_id)


# Category Endpoints
@router.get("/api/v1/categories", response_model=list[Category])
async def api_list_categories() -> list[Category]:
    """List all categories."""
    return list_categories()


@router.get("/api/v1/categories/{category_id}", response_model=Category)
async def api_get_category(category_id: str) -> Category:
    """Get a category by ID."""
    category = get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


# Dashboard Endpoints
@router.get("/api/v1/dashboard/summary", response_model=DashboardSummary)
async def api_get_dashboard_summary() -> DashboardSummary:
    """Get dashboard KPI summary."""
    return get_dashboard_summary()


@router.get("/api/v1/dashboard/sla-health", response_model=SlaHealth)
async def api_get_sla_health() -> SlaHealth:
    """Get SLA health metrics."""
    return get_sla_health()


@router.get("/api/v1/dashboard/tickets-by-status", response_model=TicketsByStatus)
async def api_get_tickets_by_status() -> TicketsByStatus:
    """Get ticket counts by status."""
    return get_tickets_by_status()


@router.get("/api/v1/dashboard/priority-distribution", response_model=PriorityDistribution)
async def api_get_priority_distribution() -> PriorityDistribution:
    """Get ticket counts by priority."""
    return get_priority_distribution()


@router.get("/api/v1/dashboard/category-counts", response_model=list[CategoryCount])
async def api_get_category_counts() -> list[CategoryCount]:
    """Get ticket counts by category."""
    return get_category_counts()


@router.get("/api/v1/dashboard/workload", response_model=list[EmployeeWorkload])
async def api_get_employee_workloads() -> list[EmployeeWorkload]:
    """Get employee workload distribution."""
    return get_employee_workloads()


@router.get("/api/v1/dashboard/breached", response_model=list[TicketWithDetails])
async def api_get_breached_tickets() -> list[TicketWithDetails]:
    """Get list of SLA-breached tickets."""
    return get_breached_tickets()


# Reports Endpoints
@router.get("/api/v1/reports/monthly", response_model=MonthlyReport)
async def api_get_monthly_report(
    period: str = Query(..., pattern="^\\d{4}-\\d{2}$"),
) -> MonthlyReport:
    """Get monthly report data."""
    return get_monthly_report(period)


@router.get("/api/v1/reports/volume-trend", response_model=list[VolumeTrendPoint])
async def api_get_volume_trend(
    period: str = Query(..., pattern="^\\d{4}-\\d{2}$"),
) -> list[VolumeTrendPoint]:
    """Get ticket volume trend data."""
    return get_volume_trend(period)


@router.get("/api/v1/reports/category-breakdown", response_model=list[CategoryBreakdown])
async def api_get_category_breakdown() -> list[CategoryBreakdown]:
    """Get ticket breakdown by category."""
    return get_category_breakdown()


@router.get("/api/v1/reports/employee-performance", response_model=list[EmployeePerformance])
async def api_get_employee_performance() -> list[EmployeePerformance]:
    """Get employee performance metrics."""
    return get_employee_performance_report()


@router.get("/api/v1/reports/sla-compliance", response_model=list[SlaPriorityCompliance])
async def api_get_sla_compliance() -> list[SlaPriorityCompliance]:
    """Get SLA compliance by priority."""
    return get_sla_compliance_by_priority()
