"""API routes for Service Desk Application."""
from typing import Optional
from datetime import datetime

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Ticket, TicketCreate, TicketUpdate, TicketStatus, TicketWithDetails,
    TicketStatusUpdate, TicketAssignment,
    Employee, EmployeeCreate, EmployeeUpdate, EmployeeWithStats,
    Category,
    ActivityLog, ActivityLogCreate,
    Priority,
    DashboardSummary, TicketsByStatus, TicketsByPriority, CategoryTicketCount,
    EmployeeWorkload, SLAHealth, BreachedTicket,
    ReportData, SLAConfig
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "service-desk-api"}


# Categories
@router.get("/api/categories", response_model=list[Category])
def list_categories():
    """Get all ticket categories."""
    return core.get_categories()


# Employees
@router.get("/api/employees", response_model=list[EmployeeWithStats])
def list_employees(
    search: Optional[str] = Query(None, description="Search by name or skill"),
    available_only: bool = Query(False, description="Filter to available employees only")
):
    """Get all employees with their stats."""
    return core.get_employees(search=search, available_only=available_only)


@router.get("/api/employees/{employee_id}", response_model=EmployeeWithStats)
def get_employee(employee_id: str):
    """Get a specific employee by ID."""
    employees = core.get_employees()
    for emp in employees:
        if emp.id == employee_id:
            return emp
    raise HTTPException(status_code=404, detail="Employee not found")


@router.post("/api/employees", response_model=Employee, status_code=201)
def create_employee(data: EmployeeCreate):
    """Create a new employee."""
    return core.create_employee(data)


@router.patch("/api/employees/{employee_id}", response_model=Employee)
def update_employee(employee_id: str, data: EmployeeUpdate):
    """Update an employee."""
    employee = core.update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


# Tickets
@router.get("/api/tickets", response_model=list[TicketWithDetails])
def list_tickets(
    status: Optional[TicketStatus] = Query(None, description="Filter by status"),
    priority: Optional[Priority] = Query(None, description="Filter by priority"),
    category_id: Optional[str] = Query(None, description="Filter by category"),
    assignee_id: Optional[str] = Query(None, description="Filter by assignee (use 'unassigned' for unassigned tickets)"),
    search: Optional[str] = Query(None, description="Search by ticket ID, title, or reporter")
):
    """Get all tickets with optional filters."""
    return core.get_tickets(
        status=status,
        priority=priority,
        category_id=category_id,
        assignee_id=assignee_id,
        search=search
    )


@router.get("/api/tickets/{ticket_id}", response_model=TicketWithDetails)
def get_ticket(ticket_id: str):
    """Get a specific ticket by ID."""
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/api/tickets", response_model=Ticket, status_code=201)
def create_ticket(data: TicketCreate):
    """Create a new ticket."""
    # Validate category exists
    category = core.get_category(data.category_id)
    if not category:
        raise HTTPException(status_code=400, detail="Invalid category")
    return core.create_ticket(data)


@router.patch("/api/tickets/{ticket_id}", response_model=Ticket)
def update_ticket(ticket_id: str, data: TicketUpdate):
    """Update a ticket."""
    ticket = core.update_ticket(ticket_id, data)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/tickets/{ticket_id}/status", response_model=Ticket)
def update_ticket_status(ticket_id: str, data: TicketStatusUpdate):
    """Update ticket status."""
    ticket = core.update_ticket_status(ticket_id, data.status)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/tickets/{ticket_id}/assignee", response_model=Ticket)
def assign_ticket(ticket_id: str, data: TicketAssignment):
    """Assign or reassign a ticket."""
    # Validate assignee if provided
    if data.assignee_id:
        employee = core.get_employee(data.assignee_id)
        if not employee:
            raise HTTPException(status_code=400, detail="Invalid assignee")
    
    ticket = core.assign_ticket(ticket_id, data.assignee_id, data.sla_override_date)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.get("/api/tickets/{ticket_id}/activity", response_model=list[ActivityLog])
def get_ticket_activity(ticket_id: str):
    """Get activity log for a ticket."""
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return core.get_ticket_activity(ticket_id)


@router.post("/api/tickets/{ticket_id}/notes", response_model=ActivityLog, status_code=201)
def add_ticket_note(ticket_id: str, data: ActivityLogCreate):
    """Add an internal note to a ticket."""
    log = core.add_ticket_note(ticket_id, data)
    if not log:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return log


# Dashboard
@router.get("/api/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary():
    """Get dashboard summary metrics."""
    return core.get_dashboard_summary()


@router.get("/api/dashboard/tickets-by-status", response_model=TicketsByStatus)
def get_tickets_by_status():
    """Get ticket count by status."""
    return core.get_tickets_by_status()


@router.get("/api/dashboard/tickets-by-priority", response_model=TicketsByPriority)
def get_tickets_by_priority():
    """Get ticket count by priority."""
    return core.get_tickets_by_priority()


@router.get("/api/dashboard/tickets-by-category", response_model=list[CategoryTicketCount])
def get_tickets_by_category():
    """Get ticket count by category."""
    return core.get_tickets_by_category()


@router.get("/api/dashboard/workload", response_model=list[EmployeeWorkload])
def get_employee_workload():
    """Get employee workload data."""
    return core.get_employee_workload()


@router.get("/api/dashboard/sla-health", response_model=SLAHealth)
def get_sla_health():
    """Get SLA health metrics."""
    return core.get_sla_health()


@router.get("/api/dashboard/breached-tickets", response_model=list[BreachedTicket])
def get_breached_tickets():
    """Get list of SLA-breached tickets."""
    return core.get_breached_tickets()


# Reports
@router.get("/api/reports/monthly", response_model=ReportData)
def get_monthly_report(month: str = Query(..., description="Month in YYYY-MM format")):
    """Get monthly report data."""
    return core.get_monthly_report(month)
