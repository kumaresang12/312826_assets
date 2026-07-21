"""API route handlers for Service Desk."""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Ticket, TicketCreate, TicketUpdate, TicketStatus, TicketPriority, TicketCategory,
    TicketWithDetails, RequestsListResponse,
    Employee, EmployeeCreate, EmployeeUpdate, EmployeeWithStats, EmployeeListResponse,
    EmployeeAvailability,
    Activity, ActivityCreate,
    Note, NoteCreate,
    DashboardSummary, TicketsByStatus, TicketsByPriority, EmployeeWorkload, SLAHealth,
    BreachedTicket, CategoryCount,
    MonthlyReport, DailyTicketVolume, CategoryBreakdown, EmployeePerformance,
    WeeklyResolutionTime, SLAComplianceByPriority
)
from src.services import core


router = APIRouter()


# --- Health Check ---
@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# --- Tickets API ---
@router.get("/api/tickets", response_model=RequestsListResponse)
async def list_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    category: Optional[TicketCategory] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None
):
    """List all tickets with optional filters."""
    tickets = core.list_tickets(status, priority, category, assignee_id, search)
    
    # Calculate summary stats
    all_tickets = core.list_tickets()
    open_count = len([t for t in all_tickets if t.status == TicketStatus.OPEN])
    in_progress_count = len([t for t in all_tickets if t.status == TicketStatus.IN_PROGRESS])
    resolved_count = len([t for t in all_tickets if t.status == TicketStatus.RESOLVED])
    critical_count = len([t for t in all_tickets if t.priority == TicketPriority.CRITICAL])
    sla_breached_count = len([t for t in all_tickets if t.sla_status == "Breached"])
    
    return RequestsListResponse(
        tickets=tickets,
        total=len(all_tickets),
        open_count=open_count,
        in_progress_count=in_progress_count,
        resolved_count=resolved_count,
        critical_count=critical_count,
        sla_breached_count=sla_breached_count
    )


@router.post("/api/tickets", response_model=Ticket, status_code=201)
async def create_ticket(data: TicketCreate):
    """Create a new ticket."""
    return core.create_ticket(data)


@router.get("/api/tickets/{ticket_id}", response_model=TicketWithDetails)
async def get_ticket(ticket_id: str):
    """Get a ticket by ID."""
    ticket = core.get_ticket_with_details(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/tickets/{ticket_id}", response_model=Ticket)
async def update_ticket(ticket_id: str, data: TicketUpdate):
    """Update a ticket."""
    ticket = core.update_ticket(ticket_id, data)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/tickets/{ticket_id}/status", response_model=Ticket)
async def update_ticket_status(ticket_id: str, status: TicketStatus):
    """Update ticket status."""
    ticket = core.update_ticket(ticket_id, TicketUpdate(status=status))
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/tickets/{ticket_id}/assign", response_model=Ticket)
async def assign_ticket(ticket_id: str, employee_id: str):
    """Assign a ticket to an employee."""
    employee = core.get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    if employee.availability == EmployeeAvailability.ON_LEAVE:
        raise HTTPException(status_code=400, detail="Employee is on leave")
    
    ticket = core.assign_ticket(ticket_id, employee_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/api/tickets/{ticket_id}/notes", response_model=Note)
async def add_note(ticket_id: str, data: NoteCreate):
    """Add an internal note to a ticket."""
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return core.create_note(ticket_id, data)


@router.get("/api/tickets/{ticket_id}/activity", response_model=list[Activity])
async def get_ticket_activity(ticket_id: str):
    """Get activity log for a ticket."""
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return core.list_activities(ticket_id)


# --- Employees API ---
@router.get("/api/employees", response_model=EmployeeListResponse)
async def list_employees(search: Optional[str] = None):
    """List all employees with stats."""
    employees = core.list_employees(search)
    
    total = len(employees)
    available = len([e for e in employees if e.availability == EmployeeAvailability.AVAILABLE])
    busy = len([e for e in employees if e.availability == EmployeeAvailability.BUSY])
    on_leave = len([e for e in employees if e.availability == EmployeeAvailability.ON_LEAVE])
    
    total_active = sum(e.active_tickets for e in employees)
    avg_tickets = total_active / total if total else 0
    
    resolve_times = [e.avg_resolve_time for e in employees if e.avg_resolve_time > 0]
    team_avg = sum(resolve_times) / len(resolve_times) if resolve_times else 0
    
    return EmployeeListResponse(
        employees=employees,
        total=total,
        available_count=available,
        busy_count=busy,
        on_leave_count=on_leave,
        avg_tickets_per_person=round(avg_tickets, 1),
        team_avg_resolve_time=round(team_avg, 1)
    )


@router.post("/api/employees", response_model=Employee, status_code=201)
async def create_employee(data: EmployeeCreate):
    """Create a new employee."""
    return core.create_employee(data)


@router.get("/api/employees/{employee_id}", response_model=EmployeeWithStats)
async def get_employee(employee_id: str):
    """Get an employee by ID with stats."""
    employee = core.get_employee_with_stats(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.patch("/api/employees/{employee_id}", response_model=Employee)
async def update_employee(employee_id: str, data: EmployeeUpdate):
    """Update an employee."""
    employee = core.update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.patch("/api/employees/{employee_id}/status", response_model=Employee)
async def update_employee_status(employee_id: str, status: EmployeeAvailability):
    """Update employee availability status."""
    employee = core.update_employee(employee_id, EmployeeUpdate(availability=status))
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.get("/api/employees/available", response_model=list[EmployeeWithStats])
async def list_available_employees():
    """List employees available for assignment."""
    employees = core.list_employees()
    return [e for e in employees if e.availability != EmployeeAvailability.ON_LEAVE]


# --- Dashboard API ---
@router.get("/api/dashboard/summary", response_model=DashboardSummary)
async def get_dashboard_summary():
    """Get dashboard summary statistics."""
    return core.get_dashboard_summary()


@router.get("/api/dashboard/tickets-by-status")
async def get_tickets_by_status():
    """Get tickets grouped by status."""
    return core.get_tickets_by_status()


@router.get("/api/dashboard/tickets-by-priority", response_model=TicketsByPriority)
async def get_tickets_by_priority():
    """Get ticket counts by priority."""
    return core.get_tickets_by_priority()


@router.get("/api/dashboard/workload", response_model=list[EmployeeWorkload])
async def get_employee_workload():
    """Get employee workload distribution."""
    return core.get_employee_workload()


@router.get("/api/dashboard/sla-health", response_model=SLAHealth)
async def get_sla_health():
    """Get SLA health metrics."""
    return core.get_sla_health()


@router.get("/api/dashboard/breached-tickets", response_model=list[BreachedTicket])
async def get_breached_tickets():
    """Get list of SLA-breached tickets."""
    return core.get_breached_tickets()


@router.get("/api/dashboard/categories", response_model=list[CategoryCount])
async def get_category_stats():
    """Get ticket counts by category."""
    return core.get_category_stats()


# --- Reports API ---
@router.get("/api/reports/monthly", response_model=MonthlyReport)
async def get_monthly_report(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2020, le=2030)
):
    """Get monthly report data."""
    return core.get_monthly_report(month, year)


@router.get("/api/reports/ticket-volume", response_model=list[DailyTicketVolume])
async def get_ticket_volume(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2020, le=2030)
):
    """Get daily ticket volume for a month."""
    return core.get_ticket_volume(month, year)


@router.get("/api/reports/category-breakdown", response_model=list[CategoryBreakdown])
async def get_category_breakdown():
    """Get ticket distribution by category."""
    stats = core.get_category_stats()
    return [{"category": s["category"], "count": s["count"]} for s in stats]


@router.get("/api/reports/employee-performance", response_model=list[EmployeePerformance])
async def get_employee_performance():
    """Get employee performance rankings."""
    return core.get_employee_performance()


@router.get("/api/reports/sla-compliance", response_model=list[SLAComplianceByPriority])
async def get_sla_compliance():
    """Get SLA compliance by priority."""
    return core.get_sla_compliance()


@router.get("/api/reports/resolution-time")
async def get_resolution_time_trend():
    """Get weekly resolution time trend."""
    # Mock data for the weekly trend
    return [
        {"week": "W1", "avg_time": 4.1},
        {"week": "W2", "avg_time": 3.8},
        {"week": "W3", "avg_time": 3.5},
        {"week": "W4", "avg_time": 3.2},
    ]
