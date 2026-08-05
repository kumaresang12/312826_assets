"""API routes for AIRE Worklist Dashboard."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Category, Priority, TicketStatus,
    Ticket, TicketCreate, TicketUpdate, TicketAssign, InternalNote,
    Employee, EmployeeCreate, EmployeeUpdate,
    Activity, ActivityCreate, ActivityType,
    User,
    Attachment, AttachmentCreate,
    DashboardMetrics, EmployeeWorkload, SLAHealth, BreachedTicket,
    MonthlyReport, TicketVolume, TicketsByCategory, EmployeePerformance, SLACompliance,
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# Categories
@router.get("/api/categories", response_model=list[Category])
async def get_categories():
    return core.list_categories()


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category(category_id: str):
    category = core.get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


# Priorities
@router.get("/api/priorities", response_model=list[Priority])
async def get_priorities():
    return core.list_priorities()


@router.get("/api/priorities/{priority_id}", response_model=Priority)
async def get_priority(priority_id: str):
    priority = core.get_priority(priority_id)
    if not priority:
        raise HTTPException(status_code=404, detail="Priority not found")
    return priority


# Users
@router.get("/api/users", response_model=list[User])
async def get_users():
    return core.list_users()


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Tickets
@router.get("/api/tickets", response_model=list[Ticket])
async def get_tickets(
    status: Optional[TicketStatus] = Query(None),
    priority_id: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    assignee_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    return core.list_tickets(
        status=status,
        priority_id=priority_id,
        category_id=category_id,
        assignee_id=assignee_id,
        search=search,
    )


@router.get("/api/tickets/{ticket_id}", response_model=Ticket)
async def get_ticket(ticket_id: str):
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/api/tickets", response_model=Ticket, status_code=201)
async def create_ticket(data: TicketCreate):
    try:
        return core.create_ticket(data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.patch("/api/tickets/{ticket_id}", response_model=Ticket)
async def update_ticket(
    ticket_id: str,
    data: TicketUpdate,
    actor_id: Optional[str] = Query(None),
    actor_name: Optional[str] = Query(None),
):
    ticket = core.update_ticket(ticket_id, data, actor_id, actor_name)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.delete("/api/tickets/{ticket_id}")
async def delete_ticket(ticket_id: str):
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    # Soft delete - set status to closed
    core.update_ticket(ticket_id, TicketUpdate(status=TicketStatus.CLOSED))
    return {"message": "Ticket deleted"}


@router.post("/api/tickets/{ticket_id}/assign", response_model=Ticket)
async def assign_ticket(
    ticket_id: str,
    data: TicketAssign,
    actor_id: str = Query(...),
    actor_name: str = Query(...),
):
    ticket = core.assign_ticket(
        ticket_id,
        data.employee_id,
        actor_id,
        actor_name,
        data.sla_override_at
    )
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket or employee not found")
    return ticket


@router.post("/api/tickets/{ticket_id}/notes", response_model=Activity)
async def add_internal_note(
    ticket_id: str,
    data: InternalNote,
    actor_id: str = Query(...),
    actor_name: str = Query(...),
):
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return core.create_activity(
        ticket_id,
        ActivityCreate(
            type=ActivityType.NOTE,
            content=data.content,
            is_internal=True,
        ),
        actor_id,
        actor_name,
    )


@router.get("/api/tickets/{ticket_id}/activity", response_model=list[Activity])
async def get_ticket_activity(ticket_id: str):
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return core.list_activities(ticket_id)


@router.post("/api/tickets/{ticket_id}/attachments", response_model=Attachment)
async def add_attachment(
    ticket_id: str,
    data: AttachmentCreate,
    uploaded_by: str = Query(...),
):
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return core.create_attachment(ticket_id, data, uploaded_by)


@router.get("/api/tickets/{ticket_id}/attachments", response_model=list[Attachment])
async def get_attachments(ticket_id: str):
    ticket = core.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return core.list_attachments(ticket_id)


# Employees
@router.get("/api/employees", response_model=list[Employee])
async def get_employees(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    employees = core.list_employees()
    
    if search:
        search_lower = search.lower()
        employees = [
            e for e in employees
            if search_lower in e.name.lower()
            or search_lower in e.email.lower()
            or any(search_lower in s.lower() for s in e.skills)
        ]
    
    if status:
        employees = [e for e in employees if e.status.value == status]
    
    return employees


@router.get("/api/employees/available", response_model=list[Employee])
async def get_available_employees():
    employees = core.list_employees()
    return [e for e in employees if e.status.value in ("Available", "Busy")]


@router.get("/api/employees/{employee_id}", response_model=Employee)
async def get_employee(employee_id: str):
    employee = core.get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("/api/employees", response_model=Employee, status_code=201)
async def create_employee(data: EmployeeCreate):
    return core.create_employee(data)


@router.patch("/api/employees/{employee_id}", response_model=Employee)
async def update_employee(employee_id: str, data: EmployeeUpdate):
    employee = core.update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.get("/api/employees/{employee_id}/workload")
async def get_employee_workload(employee_id: str):
    employee = core.get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return core.get_employee_stats(employee_id)


# Dashboard
@router.get("/api/dashboard/metrics", response_model=DashboardMetrics)
async def get_dashboard_metrics():
    return core.get_dashboard_metrics()


@router.get("/api/dashboard/tickets-by-status")
async def get_tickets_by_status():
    return core.get_tickets_by_status()


@router.get("/api/dashboard/tickets-by-priority")
async def get_tickets_by_priority():
    return core.get_tickets_by_priority()


@router.get("/api/dashboard/top-categories")
async def get_top_categories(limit: int = Query(5)):
    return core.get_top_categories(limit)


@router.get("/api/dashboard/workload")
async def get_workload():
    return core.get_employee_workload()


@router.get("/api/dashboard/sla-health", response_model=SLAHealth)
async def get_sla_health():
    return core.get_sla_health()


@router.get("/api/dashboard/breached")
async def get_breached_tickets():
    return core.get_breached_tickets()


# Reports
@router.get("/api/reports/monthly")
async def get_monthly_report(
    year: int = Query(...),
    month: int = Query(...),
):
    return core.get_monthly_report(year, month)


@router.get("/api/reports/ticket-volume")
async def get_ticket_volume(
    year: int = Query(...),
    month: int = Query(...),
):
    return core.get_ticket_volume(year, month)


@router.get("/api/reports/tickets-by-category")
async def get_tickets_by_category():
    categories = core.list_categories()
    tickets = core.list_tickets()
    
    result = []
    for cat in categories:
        count = sum(1 for t in tickets if t.category_id == cat.id)
        result.append({
            "category_name": cat.name,
            "count": count,
            "icon": cat.icon,
        })
    
    return sorted(result, key=lambda r: r["count"], reverse=True)


@router.get("/api/reports/employee-performance")
async def get_employee_performance(
    year: int = Query(...),
    month: int = Query(...),
):
    return core.get_employee_performance(year, month)


@router.get("/api/reports/sla-compliance")
async def get_sla_compliance():
    return core.get_sla_compliance()


@router.post("/api/reports/export")
async def export_report(
    report_type: str = Query(...),
    year: int = Query(...),
    month: int = Query(...),
):
    # Mock export - in production would generate file
    return {
        "status": "queued",
        "download_url": f"/api/reports/download/{report_type}_{year}_{month}.csv",
    }


@router.post("/api/reports/schedule")
async def schedule_report(
    report_type: str = Query(...),
    frequency: str = Query(...),
    recipients: str = Query(...),
):
    # Mock schedule - in production would create scheduled job
    return {
        "status": "scheduled",
        "report_type": report_type,
        "frequency": frequency,
        "recipients": recipients.split(","),
    }


# Statuses lookup
@router.get("/api/statuses")
async def get_statuses():
    return [
        {"value": s.value, "label": s.value}
        for s in TicketStatus
    ]
