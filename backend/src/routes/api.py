"""API routes for AIRE Worklist."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ActivityEntry,
    AddNoteRequest,
    AssignRequest,
    AvailabilityStatus,
    BreachedTicket,
    Category,
    CategoryCount,
    DashboardSummary,
    Employee,
    EmployeeCreate,
    EmployeeListResponse,
    EmployeeUpdate,
    EmployeeWorkload,
    FilterOptions,
    InternalNote,
    InternalNoteCreate,
    Priority,
    PriorityBreakdown,
    Request,
    RequestCreate,
    RequestListResponse,
    RequestStatus,
    RequestUpdate,
    RequestWithDetails,
    SLAHealth,
    StatusBreakdown,
    Task,
    TaskStatus,
    TaskUpdate,
    WorklistResponse,
)
from src.services.core import (
    assign_request,
    create_employee,
    create_internal_note,
    create_request,
    get_activity_entries_for_request,
    get_all_employees,
    get_all_tasks,
    get_breached_tickets,
    get_dashboard_summary,
    get_employee,
    get_employee_workload,
    get_filter_options,
    get_notes_for_request,
    get_request,
    get_request_list_items,
    get_request_with_details,
    get_sla_health,
    get_task,
    get_tickets_by_priority,
    get_tickets_by_status,
    get_top_categories,
    get_worklist,
    search_employees,
    update_employee,
    update_request,
    update_task,
)

router = APIRouter()


# ============================================================================
# Health Check
# ============================================================================

@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "aire-worklist"}


# ============================================================================
# Worklist Endpoints
# ============================================================================

@router.get("/api/v1/worklist", response_model=WorklistResponse)
async def get_worklist_endpoint(
    assignee_id: Optional[str] = Query(None, description="Filter by assignee"),
    q: Optional[str] = Query(None, description="Search term"),
    status: Optional[TaskStatus] = Query(None, description="Filter by status"),
):
    """Get hierarchical worklist data."""
    return get_worklist(assignee_id=assignee_id, search=q, status=status)


@router.get("/api/v1/worklist/search", response_model=WorklistResponse)
async def search_worklist_endpoint(
    q: Optional[str] = Query(None, description="Search term"),
    client_ids: Optional[str] = Query(None, description="Comma-separated client IDs"),
    status: Optional[TaskStatus] = Query(None, description="Filter by status"),
):
    """Search worklist items."""
    client_id_list = client_ids.split(",") if client_ids else None
    return get_worklist(search=q, client_ids=client_id_list, status=status)


@router.get("/api/v1/worklist/filters", response_model=FilterOptions)
async def get_worklist_filters():
    """Get available filter options."""
    return get_filter_options()


@router.patch("/api/v1/tasks/{task_id}/status", response_model=Task)
async def update_task_status(task_id: str, data: TaskUpdate):
    """Update task status."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/api/v1/tasks/{task_id}", response_model=Task)
async def get_task_endpoint(task_id: str):
    """Get a single task."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/api/v1/tasks", response_model=list[Task])
async def list_tasks():
    """List all tasks."""
    return get_all_tasks()


# ============================================================================
# Request/Ticket Endpoints
# ============================================================================

@router.get("/api/v1/requests", response_model=RequestListResponse)
async def list_requests(
    status: Optional[RequestStatus] = Query(None),
    priority: Optional[Priority] = Query(None),
    category: Optional[Category] = Query(None),
    assignee: Optional[str] = Query(None),
    search: Optional[str] = Query(None, alias="q"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
):
    """List all requests with optional filters."""
    items, total, stats = get_request_list_items(
        status=status,
        priority=priority,
        category=category,
        assignee_id=assignee,
        search=search,
        page=page,
        limit=limit,
    )
    return RequestListResponse(items=items, total=total, page=page, limit=limit, stats=stats)


@router.get("/api/v1/requests/{request_id}", response_model=RequestWithDetails)
async def get_request_detail(request_id: str):
    """Get request details."""
    request = get_request_with_details(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("/api/v1/requests", response_model=Request, status_code=201)
async def create_request_endpoint(data: RequestCreate):
    """Create a new request."""
    return create_request(data)


@router.patch("/api/v1/requests/{request_id}", response_model=Request)
async def update_request_endpoint(
    request_id: str,
    data: RequestUpdate,
    actor_id: Optional[str] = Query(None, description="ID of user making the change"),
):
    """Update a request."""
    request = update_request(request_id, data, actor_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("/api/v1/requests/{request_id}/assign", response_model=Request)
async def assign_request_endpoint(
    request_id: str,
    data: AssignRequest,
    actor_id: str = Query(..., description="ID of user making the assignment"),
):
    """Assign request to an employee."""
    request = assign_request(request_id, data.employee_id, actor_id, data.override_due_date)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("/api/v1/requests/{request_id}/notes", response_model=InternalNote, status_code=201)
async def add_internal_note(request_id: str, data: AddNoteRequest, author_id: str = Query(...)):
    """Add internal note to a request."""
    req = get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    note = create_internal_note(InternalNoteCreate(
        request_id=request_id,
        author_id=author_id,
        content=data.content,
    ))
    return note


@router.get("/api/v1/requests/{request_id}/activity", response_model=list[ActivityEntry])
async def get_request_activity(request_id: str):
    """Get activity log for a request."""
    req = get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_activity_entries_for_request(request_id)


@router.get("/api/v1/requests/{request_id}/notes", response_model=list[InternalNote])
async def get_request_notes(request_id: str):
    """Get internal notes for a request."""
    req = get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_notes_for_request(request_id)


# ============================================================================
# Employee Endpoints
# ============================================================================

@router.get("/api/v1/employees", response_model=EmployeeListResponse)
async def list_employees(
    search: Optional[str] = Query(None, alias="q"),
    availability: Optional[AvailabilityStatus] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
):
    """List all employees."""
    employees = search_employees(search=search, availability=availability)
    total = len(employees)
    
    # Pagination
    start = (page - 1) * limit
    end = start + limit
    paginated = employees[start:end]
    
    # Stats
    all_employees = get_all_employees()
    on_leave = len([e for e in all_employees if e.availability == AvailabilityStatus.ON_LEAVE])
    total_tickets = sum(e.active_ticket_count for e in all_employees)
    avg_tickets = total_tickets / len(all_employees) if all_employees else 0
    
    resolved_times = [e.average_resolve_time for e in all_employees if e.average_resolve_time > 0]
    team_avg_resolve = sum(resolved_times) / len(resolved_times) if resolved_times else 0
    
    stats = {
        "total_employees": len(all_employees),
        "on_leave": on_leave,
        "avg_tickets_per_person": round(avg_tickets, 1),
        "team_avg_resolve_time": round(team_avg_resolve, 1),
    }
    
    return EmployeeListResponse(items=paginated, total=total, page=page, limit=limit, stats=stats)


@router.get("/api/v1/employees/available", response_model=list[Employee])
async def get_available_employees(
    skills: Optional[str] = Query(None, description="Comma-separated skills"),
    category: Optional[Category] = Query(None),
):
    """Get employees available for assignment."""
    skill_list = skills.split(",") if skills else None
    employees = search_employees(skills=skill_list)
    
    # Filter to available/busy only (not on leave or unavailable)
    available = [
        e for e in employees
        if e.availability in [AvailabilityStatus.AVAILABLE, AvailabilityStatus.BUSY]
    ]
    return available


@router.get("/api/v1/employees/{employee_id}", response_model=Employee)
async def get_employee_detail(employee_id: str):
    """Get employee details."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("/api/v1/employees", response_model=Employee, status_code=201)
async def create_employee_endpoint(data: EmployeeCreate):
    """Create a new employee."""
    return create_employee(data)


@router.patch("/api/v1/employees/{employee_id}", response_model=Employee)
async def update_employee_endpoint(employee_id: str, data: EmployeeUpdate):
    """Update an employee."""
    employee = update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


# ============================================================================
# Dashboard Endpoints
# ============================================================================

@router.get("/api/v1/dashboard/summary", response_model=DashboardSummary)
async def get_dashboard_summary_endpoint():
    """Get dashboard KPI summary."""
    return get_dashboard_summary()


@router.get("/api/v1/dashboard/tickets-by-status", response_model=list[StatusBreakdown])
async def get_tickets_by_status_endpoint():
    """Get ticket breakdown by status."""
    return get_tickets_by_status()


@router.get("/api/v1/dashboard/tickets-by-priority", response_model=list[PriorityBreakdown])
async def get_tickets_by_priority_endpoint():
    """Get ticket breakdown by priority."""
    return get_tickets_by_priority()


@router.get("/api/v1/dashboard/top-categories", response_model=list[CategoryCount])
async def get_top_categories_endpoint():
    """Get top categories by ticket count."""
    return get_top_categories()


@router.get("/api/v1/dashboard/employee-workload", response_model=list[EmployeeWorkload])
async def get_employee_workload_endpoint():
    """Get employee workload data."""
    return get_employee_workload()


@router.get("/api/v1/dashboard/sla-health", response_model=SLAHealth)
async def get_sla_health_endpoint():
    """Get SLA health metrics."""
    return get_sla_health()


@router.get("/api/v1/dashboard/breached-tickets", response_model=list[BreachedTicket])
async def get_breached_tickets_endpoint():
    """Get list of SLA breached tickets."""
    return get_breached_tickets()
