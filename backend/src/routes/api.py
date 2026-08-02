"""API routes for AIRE Worklist."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Activity,
    BreachedTicket,
    Category,
    DashboardSummary,
    Employee,
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeWithStats,
    EmployeeWorkload,
    MonthlyReport,
    NoteCreate,
    Priority,
    PriorityLevel,
    SLAHealth,
    Ticket,
    TicketCreate,
    TicketStatus,
    TicketUpdate,
    TicketWithDetails,
)
from src.services.core import (
    add_note,
    create_activity,
    create_employee,
    create_ticket,
    get_activities,
    get_breached_tickets,
    get_categories,
    get_category,
    get_dashboard_summary,
    get_employee,
    get_employee_workload,
    get_employees,
    get_employees_with_stats,
    get_monthly_report,
    get_priorities,
    get_sla_health,
    get_ticket,
    get_tickets,
    update_employee,
    update_ticket,
)
from src.schemas import ActivityCreate, ActivityType

router = APIRouter()


# Health check
@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "aire-worklist"}


# Categories
@router.get("/api/categories", response_model=list[Category])
async def list_categories():
    return get_categories()


# Priorities
@router.get("/api/priorities", response_model=list[Priority])
async def list_priorities():
    return get_priorities()


# Tickets
@router.get("/api/tickets", response_model=list[TicketWithDetails])
async def list_tickets(
    status: Optional[TicketStatus] = Query(None),
    priority: Optional[PriorityLevel] = Query(None),
    category_id: Optional[str] = Query(None),
    assignee_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    return get_tickets(
        status=status,
        priority=priority,
        category_id=category_id,
        assignee_id=assignee_id,
        search=search,
    )


@router.get("/api/tickets/{ticket_id}", response_model=TicketWithDetails)
async def get_ticket_by_id(ticket_id: str):
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/api/tickets", response_model=Ticket, status_code=201)
async def create_new_ticket(data: TicketCreate):
    return create_ticket(data)


@router.patch("/api/tickets/{ticket_id}", response_model=Ticket)
async def update_existing_ticket(ticket_id: str, data: TicketUpdate):
    # Get old ticket for activity logging
    old_ticket = get_ticket(ticket_id)
    if not old_ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    ticket = update_ticket(ticket_id, data)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    # Log status change activity
    if data.status and data.status != old_ticket.status:
        create_activity(ActivityCreate(
            ticket_id=ticket_id,
            type=ActivityType.STATUS_CHANGE,
            description=f"Status changed to {data.status.value}",
            actor_name="Admin",
        ))

    # Log assignment change activity
    if data.assignee_id and data.assignee_id != old_ticket.assignee_id:
        assignee = get_employee(data.assignee_id)
        assignee_name = assignee.name if assignee else "Unknown"
        create_activity(ActivityCreate(
            ticket_id=ticket_id,
            type=ActivityType.ASSIGNMENT,
            description=f"Ticket assigned to {assignee_name}",
            actor_name="Admin",
        ))

    return ticket


# Ticket activities
@router.get("/api/tickets/{ticket_id}/activity", response_model=list[Activity])
async def get_ticket_activity(ticket_id: str):
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return get_activities(ticket_id)


@router.post("/api/tickets/{ticket_id}/notes", response_model=Activity, status_code=201)
async def add_ticket_note(ticket_id: str, data: NoteCreate):
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return add_note(ticket_id, data)


# Employees
@router.get("/api/employees", response_model=list[EmployeeWithStats])
async def list_employees(search: Optional[str] = Query(None)):
    return get_employees_with_stats()


@router.get("/api/employees/{employee_id}", response_model=Employee)
async def get_employee_by_id(employee_id: str):
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("/api/employees", response_model=Employee, status_code=201)
async def create_new_employee(data: EmployeeCreate):
    return create_employee(data)


@router.patch("/api/employees/{employee_id}", response_model=Employee)
async def update_existing_employee(employee_id: str, data: EmployeeUpdate):
    employee = update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.get("/api/employees/{employee_id}/workload", response_model=EmployeeWorkload)
async def get_employee_workload_stats(employee_id: str):
    workload = get_employee_workload(employee_id)
    if not workload:
        raise HTTPException(status_code=404, detail="Employee not found")
    return workload


# Dashboard
@router.get("/api/dashboard/summary", response_model=DashboardSummary)
async def get_dashboard():
    return get_dashboard_summary()


@router.get("/api/dashboard/sla-health", response_model=SLAHealth)
async def get_sla_health_stats():
    return get_sla_health()


@router.get("/api/dashboard/breached", response_model=list[BreachedTicket])
async def get_breached_tickets_list():
    return get_breached_tickets()


# Reports
@router.get("/api/reports/monthly", response_model=MonthlyReport)
async def get_monthly_report_data(month: str = Query("Jul 2026")):
    return get_monthly_report(month)
