"""API routes for Worklist UI."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    DashboardData,
    Employee,
    EmployeeUpdate,
    HealthCheck,
    MonthlyReport,
    ReportSchedule,
    Task,
    TaskStatus,
    TaskUpdate,
    Ticket,
    TicketAssignment,
    TicketPriority,
    TicketStatus,
    TicketUpdate,
    WorklistResponse,
    Client,
    Project,
    Category,
)
from src.services.core import (
    assign_ticket,
    get_breached_tickets,
    get_categories,
    get_clients,
    get_dashboard_metrics,
    get_employee,
    get_employees,
    get_monthly_report,
    get_projects,
    get_task,
    get_tasks,
    get_ticket,
    get_tickets,
    update_task,
    update_ticket,
)

router = APIRouter()


# Health Check
@router.get("/api/health", response_model=HealthCheck)
async def health_check() -> HealthCheck:
    """Health check endpoint."""
    return HealthCheck(
        status="healthy",
        timestamp=datetime.now().isoformat(),
    )


# Tickets
@router.get("/api/tickets", response_model=list[Ticket])
async def list_tickets(
    status: Optional[TicketStatus] = Query(None),
    priority: Optional[TicketPriority] = Query(None),
    assignee_id: Optional[str] = Query(None),
) -> list[Ticket]:
    """Get all tickets with optional filters."""
    return get_tickets(status=status, priority=priority, assignee_id=assignee_id)


@router.get("/api/tickets/sla-breached", response_model=list[Ticket])
async def list_breached_tickets() -> list[Ticket]:
    """Get SLA-breached tickets."""
    return get_breached_tickets()


@router.get("/api/tickets/{ticket_id}", response_model=Ticket)
async def get_ticket_by_id(ticket_id: str) -> Ticket:
    """Get a single ticket by ID."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/api/tickets/{ticket_id}", response_model=Ticket)
async def update_ticket_endpoint(ticket_id: str, updates: TicketUpdate) -> Ticket:
    """Update a ticket."""
    update_dict = updates.model_dump(exclude_unset=True)
    ticket = update_ticket(ticket_id, update_dict)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/api/tickets/{ticket_id}/assign", response_model=Ticket)
async def assign_ticket_endpoint(ticket_id: str, assignment: TicketAssignment) -> Ticket:
    """Assign a ticket to an employee."""
    ticket = assign_ticket(
        ticket_id,
        assignment.employee_id,
        assignment.due_date_override,
        assignment.internal_note,
    )
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket or employee not found")
    return ticket


# Employees
@router.get("/api/employees", response_model=list[Employee])
async def list_employees(
    search: Optional[str] = Query(None, alias="q"),
) -> list[Employee]:
    """Get all employees with optional search."""
    return get_employees(search=search)


@router.get("/api/employees/{employee_id}", response_model=Employee)
async def get_employee_by_id(employee_id: str) -> Employee:
    """Get a single employee by ID."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.get("/api/employees/{employee_id}/workload", response_model=Employee)
async def get_employee_workload(employee_id: str) -> Employee:
    """Get employee workload metrics."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


# Categories
@router.get("/api/categories", response_model=list[Category])
async def list_categories() -> list[Category]:
    """Get all categories."""
    return get_categories()


# Dashboard
@router.get("/api/dashboard/metrics", response_model=DashboardData)
async def get_dashboard() -> DashboardData:
    """Get dashboard metrics and data."""
    data = get_dashboard_metrics()
    return DashboardData(**data)


# Reports
@router.get("/api/reports/monthly", response_model=MonthlyReport)
async def get_report(month: str = Query("2026-07")) -> MonthlyReport:
    """Generate monthly report."""
    data = get_monthly_report(month)
    return MonthlyReport(**data)


@router.get("/api/reports/export")
async def export_report(
    month: str = Query("2026-07"),
    format: str = Query("csv"),
) -> dict:
    """Export report data."""
    return {
        "status": "success",
        "message": f"Report for {month} exported as {format}",
        "download_url": f"/downloads/report-{month}.{format}",
    }


@router.post("/api/reports/schedule")
async def schedule_report(schedule: ReportSchedule) -> dict:
    """Schedule automated report generation."""
    return {
        "status": "success",
        "message": f"Report scheduled {schedule.frequency} for {len(schedule.recipients)} recipients",
        "schedule_id": "sched-001",
    }


# Worklist (Tasks)
@router.get("/api/worklist", response_model=WorklistResponse)
async def get_worklist(
    user_id: str = Query("user-1", alias="userId"),
    client_id: Optional[str] = Query(None, alias="clientId"),
    project_id: Optional[str] = Query(None, alias="projectId"),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=50, alias="perPage"),
) -> WorklistResponse:
    """Get tasks for current user's worklist."""
    tasks, total = get_tasks(
        assignee_id=user_id,
        client_id=client_id,
        project_id=project_id,
        search=search,
        page=page,
        per_page=per_page,
    )
    return WorklistResponse(
        tasks=tasks,
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/api/tasks/{task_id}", response_model=Task)
async def get_task_by_id(task_id: str) -> Task:
    """Get a single task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/api/tasks/{task_id}/status", response_model=Task)
async def update_task_status(task_id: str, updates: TaskUpdate) -> Task:
    """Update task status."""
    if not updates.status:
        raise HTTPException(status_code=400, detail="Status is required")
    task = update_task(task_id, updates.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Clients and Projects
@router.get("/api/clients", response_model=list[Client])
async def list_clients() -> list[Client]:
    """Get all clients."""
    return get_clients()


@router.get("/api/projects", response_model=list[Project])
async def list_projects(
    client_id: Optional[str] = Query(None, alias="clientId"),
) -> list[Project]:
    """Get all projects, optionally filtered by client."""
    return get_projects(client_id=client_id)
