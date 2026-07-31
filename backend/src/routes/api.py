"""API routes for AIRE Worklist."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AssignRequest,
    Category,
    Employee,
    EmployeeCreate,
    EmployeeListResponse,
    EmployeeUpdate,
    NoteCreate,
    Priority,
    PriorityLevel,
    Request,
    RequestCreate,
    RequestListResponse,
    RequestStatus,
    RequestUpdate,
    SlaOverride,
    Status,
    StatusUpdate,
)
from src.services import core

router = APIRouter()


# === Health Check ===

@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "AIRE Worklist API"}


# === Reference Data ===

@router.get("/api/categories", response_model=list[Category])
async def list_categories():
    """Get all categories."""
    return core.get_categories()


@router.get("/api/priorities", response_model=list[Priority])
async def list_priorities():
    """Get all priorities with SLA targets."""
    return core.get_priorities()


@router.get("/api/statuses", response_model=list[Status])
async def list_statuses():
    """Get all statuses."""
    return core.get_statuses()


# === Requests ===

@router.get("/api/requests", response_model=RequestListResponse)
async def list_requests(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    assignee: Optional[str] = None,
    search: Optional[str] = None,
):
    """List all requests with pagination and filters."""
    # Parse status filter
    status_list = None
    if status:
        status_list = [RequestStatus(s) for s in status.split(",") if s]

    # Parse priority filter
    priority_list = None
    if priority:
        priority_list = [PriorityLevel(p) for p in priority.split(",") if p]

    items, total = core.get_requests(
        status=status_list,
        priority=priority_list,
        category_id=category,
        assignee_id=assignee,
        search=search,
        page=page,
        limit=limit,
    )

    # Calculate summary
    all_reqs, _ = core.get_requests(page=1, limit=1000)
    now = datetime.now()
    summary = {
        "total": len(all_reqs),
        "open": len([r for r in all_reqs if r.status == RequestStatus.OPEN]),
        "in_progress": len([r for r in all_reqs if r.status == RequestStatus.IN_PROGRESS]),
        "resolved": len([r for r in all_reqs if r.status == RequestStatus.RESOLVED]),
        "closed": len([r for r in all_reqs if r.status == RequestStatus.CLOSED]),
        "critical": len([r for r in all_reqs if r.priority == PriorityLevel.CRITICAL]),
        "sla_breached": len([r for r in all_reqs if r.sla_deadline < now and r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]]),
    }

    total_pages = (total + limit - 1) // limit
    return RequestListResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
        summary=summary,
    )


@router.get("/api/requests/{request_id}", response_model=Request)
async def get_request(request_id: str):
    """Get request details by ID."""
    req = core.get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.post("/api/requests", response_model=Request, status_code=201)
async def create_request(data: RequestCreate):
    """Create a new request."""
    req = core.create_request(
        title=data.title,
        description=data.description,
        category_id=data.category_id,
        priority=data.priority,
        reporter_name=data.reporter_name,
        reporter_email=data.reporter_email,
        reporter_department=data.reporter_department,
        affected_service=data.affected_service,
        location=data.location,
    )
    return req


@router.put("/api/requests/{request_id}", response_model=Request)
async def update_request(request_id: str, data: RequestUpdate):
    """Update a request."""
    req = core.update_request(
        request_id,
        title=data.title,
        description=data.description,
        category_id=data.category_id,
        priority=data.priority,
        status=data.status,
        affected_service=data.affected_service,
        location=data.location,
    )
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.patch("/api/requests/{request_id}/status", response_model=Request)
async def update_request_status(request_id: str, data: StatusUpdate):
    """Update request status."""
    req = core.update_request_status(request_id, data.status)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.patch("/api/requests/{request_id}/assign", response_model=Request)
async def assign_request(request_id: str, data: AssignRequest):
    """Assign employee to request."""
    req = core.assign_request(request_id, data.employee_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request or employee not found")
    return req


@router.post("/api/requests/{request_id}/notes", response_model=Request)
async def add_note(request_id: str, data: NoteCreate):
    """Add internal note to request."""
    req = core.add_note(request_id, data.content, "admin", "Admin")
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.patch("/api/requests/{request_id}/sla", response_model=Request)
async def override_sla(request_id: str, data: SlaOverride):
    """Override SLA deadline."""
    req = core.override_sla(request_id, data.new_deadline)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.get("/api/requests/{request_id}/activity")
async def get_request_activity(request_id: str):
    """Get request activity timeline."""
    req = core.get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req.activity_log


# === Employees ===

@router.get("/api/employees", response_model=EmployeeListResponse)
async def list_employees(search: Optional[str] = None):
    """List all employees."""
    employees = core.get_employees(search=search)

    # Calculate summary
    from src.schemas import EmployeeAvailability
    available = len([e for e in employees if e.availability == EmployeeAvailability.AVAILABLE])
    busy = len([e for e in employees if e.availability == EmployeeAvailability.BUSY])
    on_leave = len([e for e in employees if e.availability == EmployeeAvailability.ON_LEAVE])

    total_tickets = sum(e.stats.active_tickets for e in employees)
    active_emps = len([e for e in employees if e.availability != EmployeeAvailability.ON_LEAVE])
    avg_tickets = round(total_tickets / active_emps, 1) if active_emps > 0 else 0

    total_resolve_time = sum(e.stats.avg_resolve_time_hours for e in employees)
    avg_resolve = round(total_resolve_time / len(employees), 1) if employees else 0

    summary = {
        "total": len(employees),
        "available": available,
        "busy": busy,
        "on_leave": on_leave,
        "avg_tickets_per_person": avg_tickets,
        "team_avg_resolve_time": avg_resolve,
    }

    return EmployeeListResponse(items=employees, total=len(employees), summary=summary)


@router.get("/api/employees/{employee_id}", response_model=Employee)
async def get_employee(employee_id: str):
    """Get employee details."""
    emp = core.get_employee(employee_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp


@router.post("/api/employees", response_model=Employee, status_code=201)
async def create_employee(data: EmployeeCreate):
    """Create a new employee."""
    emp = core.create_employee(
        name=data.name,
        email=data.email,
        role=data.role,
        specialty=data.specialty,
        skills=data.skills,
        availability=data.availability,
    )
    return emp


@router.put("/api/employees/{employee_id}", response_model=Employee)
async def update_employee(employee_id: str, data: EmployeeUpdate):
    """Update an employee."""
    emp = core.update_employee(
        employee_id,
        name=data.name,
        email=data.email,
        role=data.role,
        specialty=data.specialty,
        skills=data.skills,
        availability=data.availability,
        leave_end_date=data.leave_end_date,
    )
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp


@router.get("/api/employees/{employee_id}/workload")
async def get_employee_workload(employee_id: str):
    """Get employee workload stats."""
    emp = core.get_employee(employee_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp.stats


# === Dashboard ===

@router.get("/api/dashboard/summary")
async def get_dashboard_summary():
    """Get dashboard summary metrics."""
    return core.get_dashboard_metrics()


@router.get("/api/dashboard/tickets-by-status")
async def get_tickets_by_status():
    """Get tickets grouped by status."""
    return core.get_tickets_by_status()


@router.get("/api/dashboard/sla-health")
async def get_sla_health():
    """Get SLA health metrics."""
    return core.get_sla_health()


@router.get("/api/dashboard/workload")
async def get_workload():
    """Get employee workload distribution."""
    return core.get_employee_workload()


@router.get("/api/dashboard/breached")
async def get_breached_tickets():
    """Get SLA-breached tickets."""
    return core.get_breached_tickets()


@router.get("/api/dashboard/tickets-by-priority")
async def get_tickets_by_priority():
    """Get tickets by priority distribution."""
    return core.get_tickets_by_priority()


@router.get("/api/dashboard/top-categories")
async def get_top_categories():
    """Get top categories with ticket counts."""
    return core.get_top_categories()


# === Reports ===

@router.get("/api/reports/monthly")
async def get_monthly_report(period: str = "Jul 2026"):
    """Get monthly report data."""
    return core.get_monthly_report(period)


@router.get("/api/reports/volume")
async def get_volume_report(period: str = "Jul 2026"):
    """Get ticket volume trends."""
    report = core.get_monthly_report(period)
    return {
        "period": period,
        "volume_by_day": report["volume_by_day"],
    }


@router.get("/api/reports/performance")
async def get_performance_report(period: str = "Jul 2026"):
    """Get employee performance data."""
    report = core.get_monthly_report(period)
    return {
        "period": period,
        "employee_performance": report["employee_performance"],
    }


@router.get("/api/reports/sla-compliance")
async def get_sla_compliance_report(period: str = "Jul 2026"):
    """Get SLA compliance data."""
    report = core.get_monthly_report(period)
    return {
        "period": period,
        "sla_compliance": report["sla_compliance"],
        "overall_compliance": report["overall_sla_compliance"],
    }


@router.post("/api/reports/export")
async def export_report(period: str = "Jul 2026"):
    """Export report (mock)."""
    return {"status": "success", "message": f"Report for {period} exported successfully", "download_url": "/reports/monthly-report.pdf"}


@router.post("/api/reports/schedule")
async def schedule_report(frequency: str = "weekly", email: str = "admin@desk.com"):
    """Schedule recurring report (mock)."""
    return {"status": "success", "message": f"Report scheduled {frequency} to {email}"}


# === Worklist ===

@router.get("/api/worklist/my-tasks")
async def get_my_tasks(search: Optional[str] = None):
    """Get current user's tasks grouped by client/project."""
    return core.get_my_tasks(assignee_id="user-1", search=search)


@router.patch("/api/worklist/tasks/{task_id}/complete")
async def complete_task(task_id: str):
    """Mark task as completed."""
    task = core.complete_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task
