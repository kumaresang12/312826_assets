"""API routes for AIRE-Worklist."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from src.schemas import (
    AssignRequest,
    Case,
    CaseCreate,
    CaseUpdate,
    Category,
    Employee,
    EmployeeCreate,
    EmployeeUpdate,
    NoteCreate,
    Priority,
    Status,
    TaskStatus,
    WorklistTask,
    WorklistTaskUpdate,
)
from src.services.core import (
    assign_case,
    create_case,
    create_employee,
    get_all_cases,
    get_all_employees,
    get_breached_cases,
    get_case,
    get_case_sla_remaining,
    get_category_counts,
    get_category_volume,
    get_daily_volume,
    get_dashboard_metrics,
    get_employee,
    get_employee_performance,
    get_employee_workload,
    get_monthly_metrics,
    get_priority_distribution,
    get_sla_compliance,
    get_sla_health,
    get_status_distribution,
    get_unique_clients,
    get_unique_projects,
    get_weekly_resolve_time,
    get_worklist_tasks,
    update_case,
    update_employee,
    update_worklist_task_status,
)

router = APIRouter()


# Health check
@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# Cases API
class CaseListResponse(BaseModel):
    items: list[dict]
    total: int
    stats: dict


@router.get("/api/cases", response_model=CaseListResponse)
async def list_cases(
    status: Optional[Status] = None,
    priority: Optional[Priority] = None,
    category: Optional[Category] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> CaseListResponse:
    """List all cases with optional filters."""
    cases = get_all_cases(status=status, priority=priority, category=category, assignee_id=assignee_id, search=search)
    
    # Calculate stats
    all_cases = get_all_cases()
    stats = {
        "total": len(all_cases),
        "open": len([c for c in all_cases if c.status == Status.OPEN]),
        "in_progress": len([c for c in all_cases if c.status == Status.IN_PROGRESS]),
        "resolved": len([c for c in all_cases if c.status == Status.RESOLVED]),
        "critical": len([c for c in all_cases if c.priority == Priority.CRITICAL]),
        "sla_breached": len(get_breached_cases()),
    }
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = cases[start:end]
    
    # Convert to list items with SLA remaining
    items = []
    for case in paginated:
        item = case.model_dump()
        item["sla_remaining"] = get_case_sla_remaining(case)
        items.append(item)
    
    return CaseListResponse(items=items, total=len(cases), stats=stats)


@router.post("/api/cases", status_code=201)
async def create_new_case(data: CaseCreate) -> Case:
    """Create a new case."""
    return create_case(data)


@router.get("/api/cases/{case_id}")
async def get_case_detail(case_id: str) -> dict:
    """Get case details by ID."""
    # Support both with and without # prefix
    lookup_id = case_id if not case_id.startswith("#") else case_id[1:]
    case = get_case(lookup_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    result = case.model_dump()
    result["sla_remaining"] = get_case_sla_remaining(case)
    return result


@router.patch("/api/cases/{case_id}")
async def update_case_detail(case_id: str, data: CaseUpdate) -> dict:
    """Update a case."""
    lookup_id = case_id if not case_id.startswith("#") else case_id[1:]
    case = update_case(lookup_id, data)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    result = case.model_dump()
    result["sla_remaining"] = get_case_sla_remaining(case)
    return result


@router.get("/api/cases/{case_id}/activity")
async def get_case_activity(case_id: str) -> list[dict]:
    """Get activity history for a case."""
    lookup_id = case_id if not case_id.startswith("#") else case_id[1:]
    case = get_case(lookup_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return [a.model_dump() for a in case.activities]


@router.post("/api/cases/{case_id}/notes", status_code=201)
async def add_case_note(case_id: str, note: NoteCreate) -> dict:
    """Add an internal note to a case."""
    lookup_id = case_id if not case_id.startswith("#") else case_id[1:]
    case = update_case(lookup_id, CaseUpdate(internal_note=note.content), performed_by=note.performed_by)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return {"success": True}


@router.post("/api/cases/{case_id}/assign")
async def assign_case_to_employee(case_id: str, data: AssignRequest) -> dict:
    """Assign a case to an employee."""
    lookup_id = case_id if not case_id.startswith("#") else case_id[1:]
    case = assign_case(lookup_id, data.employee_id, data.sla_override)
    if not case:
        raise HTTPException(status_code=404, detail="Case or employee not found")
    
    result = case.model_dump()
    result["sla_remaining"] = get_case_sla_remaining(case)
    return result


# Employees API
class EmployeeListResponse(BaseModel):
    items: list[Employee]
    total: int
    stats: dict


@router.get("/api/employees", response_model=EmployeeListResponse)
async def list_employees(
    search: Optional[str] = None,
    availability: Optional[str] = None,
) -> EmployeeListResponse:
    """List all employees."""
    employees = get_all_employees(search=search)
    
    if availability:
        employees = [e for e in employees if e.availability.value == availability]
    
    # Calculate stats
    all_employees = get_all_employees()
    stats = {
        "total": len(all_employees),
        "available": len([e for e in all_employees if e.availability.value == "Available"]),
        "busy": len([e for e in all_employees if e.availability.value == "Busy"]),
        "on_leave": len([e for e in all_employees if e.availability.value == "On Leave"]),
        "avg_tickets_per_person": round(sum(e.active_tickets for e in all_employees) / len(all_employees), 1) if all_employees else 0,
        "team_avg_resolve": round(sum(e.avg_resolve_time for e in all_employees) / len(all_employees), 1) if all_employees else 0,
    }
    
    return EmployeeListResponse(items=employees, total=len(employees), stats=stats)


@router.post("/api/employees", status_code=201)
async def create_new_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    return create_employee(data)


@router.get("/api/employees/{employee_id}")
async def get_employee_detail(employee_id: str) -> Employee:
    """Get employee details."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.patch("/api/employees/{employee_id}")
async def update_employee_detail(employee_id: str, data: EmployeeUpdate) -> Employee:
    """Update an employee."""
    employee = update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.get("/api/employees/{employee_id}/workload")
async def get_employee_workload_detail(employee_id: str) -> dict:
    """Get employee workload details."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    cases = get_all_cases(assignee_id=employee_id)
    return {
        "employee": employee,
        "open_count": len([c for c in cases if c.status == Status.OPEN]),
        "in_progress_count": len([c for c in cases if c.status == Status.IN_PROGRESS]),
        "resolved_count": len([c for c in cases if c.status == Status.RESOLVED]),
        "cases": [c.model_dump() for c in cases],
    }


@router.get("/api/assignments/available")
async def get_available_employees() -> list[Employee]:
    """Get employees available for assignment."""
    employees = get_all_employees()
    return [e for e in employees if e.availability in ["Available", "Busy"]]


# Dashboard API
@router.get("/api/dashboard/metrics")
async def get_metrics() -> dict:
    """Get dashboard KPI metrics."""
    return get_dashboard_metrics()


@router.get("/api/dashboard/status-board")
async def get_status_board() -> dict:
    """Get status distribution for Kanban board."""
    distribution = get_status_distribution()
    
    # Get cases grouped by status
    all_cases = get_all_cases()
    open_cases = [c.model_dump() for c in all_cases if c.status == Status.OPEN][:3]
    in_progress_cases = [c.model_dump() for c in all_cases if c.status == Status.IN_PROGRESS][:3]
    resolved_cases = [c.model_dump() for c in all_cases if c.status == Status.RESOLVED][:2]
    
    return {
        "distribution": distribution,
        "open_cases": open_cases,
        "in_progress_cases": in_progress_cases,
        "resolved_cases": resolved_cases,
    }


@router.get("/api/dashboard/priority-distribution")
async def get_priority_dist() -> dict:
    """Get priority distribution."""
    return get_priority_distribution()


@router.get("/api/dashboard/category-counts")
async def get_categories() -> list[dict]:
    """Get category counts."""
    return get_category_counts()


@router.get("/api/dashboard/workload")
async def get_workload() -> list[dict]:
    """Get employee workload."""
    return get_employee_workload()


@router.get("/api/dashboard/sla-health")
async def get_sla() -> dict:
    """Get SLA health metrics."""
    health = get_sla_health()
    breached = get_breached_cases()
    return {**health, "breached_cases": breached}


# Reports API
@router.get("/api/reports/monthly")
async def get_monthly_report(month: Optional[str] = None) -> dict:
    """Get monthly report data."""
    metrics = get_monthly_metrics()
    daily = get_daily_volume()
    categories = get_category_volume()
    employees = get_employee_performance()
    sla = get_sla_compliance()
    weekly = get_weekly_resolve_time()
    
    return {
        "month": month or "Jul 2026",
        "metrics": metrics,
        "daily_volume": daily,
        "category_volume": categories,
        "employee_performance": employees,
        "sla_compliance": sla,
        "weekly_resolve_time": weekly,
    }


@router.get("/api/reports/trends")
async def get_trends() -> dict:
    """Get trend data."""
    return {
        "daily_volume": get_daily_volume(),
        "weekly_resolve_time": get_weekly_resolve_time(),
    }


class ExportRequest(BaseModel):
    format: str = "pdf"
    month: Optional[str] = None


@router.post("/api/reports/export")
async def export_report(request: ExportRequest) -> dict:
    """Export report (mock)."""
    return {
        "success": True,
        "message": f"Report exported as {request.format}",
        "download_url": f"/exports/report-{request.month or 'current'}.{request.format}",
    }


class ScheduleRequest(BaseModel):
    frequency: str = "weekly"
    recipients: list[str] = []
    format: str = "pdf"


@router.post("/api/reports/schedule")
async def schedule_report(request: ScheduleRequest) -> dict:
    """Schedule automatic report delivery (mock)."""
    return {
        "success": True,
        "message": f"Report scheduled {request.frequency}",
        "recipients": request.recipients,
    }


# Worklist API
class WorklistResponse(BaseModel):
    items: list[WorklistTask]
    total: int
    clients: list[str]
    projects: list[str]


@router.get("/api/worklist", response_model=WorklistResponse)
async def get_worklist(
    client: Optional[str] = None,
    project: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
) -> WorklistResponse:
    """Get user's worklist."""
    tasks = get_worklist_tasks(
        assigned_to="current_user",
        client=client,
        project=project,
        status=status,
        search=search,
    )
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = tasks[start:end]
    
    return WorklistResponse(
        items=paginated,
        total=len(tasks),
        clients=get_unique_clients(),
        projects=get_unique_projects(),
    )


@router.patch("/api/worklist/{task_id}/status")
async def update_task_status(task_id: str, data: WorklistTaskUpdate) -> WorklistTask:
    """Update worklist task status."""
    task = update_worklist_task_status(task_id, data.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Filter options API
@router.get("/api/filters/clients")
async def get_client_options() -> list[str]:
    """Get unique client names for filtering."""
    return get_unique_clients()


@router.get("/api/filters/projects")
async def get_project_options() -> list[str]:
    """Get unique project names for filtering."""
    return get_unique_projects()
