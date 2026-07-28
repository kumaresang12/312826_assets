"""API routes for ServiceDesk."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ActivityLog,
    AssignRequest,
    Category,
    DashboardData,
    Employee,
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeWithMetrics,
    InternalNote,
    InternalNoteCreate,
    Priority,
    ReportData,
    Request,
    RequestCreate,
    RequestListResponse,
    RequestUpdate,
    Status,
    StatusUpdateRequest,
)
from src.services.core import (
    assign_request,
    create_employee,
    create_internal_note,
    create_request,
    get_activity_logs,
    get_available_employees,
    get_dashboard_data,
    get_employee,
    get_employees,
    get_employees_with_metrics,
    get_internal_notes,
    get_report_data,
    get_request,
    get_requests,
    update_employee,
    update_request,
    update_request_status,
)

router = APIRouter()


# Health check
@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "ServiceDesk API"}


# ==================== Requests ====================


@router.get("/api/requests", response_model=RequestListResponse)
async def list_requests(
    status: Optional[Status] = None,
    priority: Optional[Priority] = None,
    category: Optional[Category] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
) -> RequestListResponse:
    """List all requests with optional filters."""
    return get_requests(
        status=status,
        priority=priority,
        category=category,
        assignee_id=assignee_id,
        search=search,
    )


@router.get("/api/requests/{request_id}", response_model=Request)
async def get_request_by_id(request_id: str) -> Request:
    """Get a single request by ID."""
    request = get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("/api/requests", response_model=Request, status_code=201)
async def create_new_request(data: RequestCreate) -> Request:
    """Create a new service request."""
    return create_request(data)


@router.patch("/api/requests/{request_id}", response_model=Request)
async def update_existing_request(request_id: str, data: RequestUpdate) -> Request:
    """Update an existing request."""
    request = update_request(request_id, data)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.patch("/api/requests/{request_id}/assign", response_model=Request)
async def assign_request_to_employee(
    request_id: str,
    data: AssignRequest,
    actor_id: str = Query(..., description="ID of user performing the assignment"),
) -> Request:
    """Assign a request to an employee."""
    request = assign_request(request_id, data, actor_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request or employee not found")
    return request


@router.patch("/api/requests/{request_id}/status", response_model=Request)
async def update_status(
    request_id: str,
    data: StatusUpdateRequest,
    actor_id: str = Query(..., description="ID of user updating the status"),
) -> Request:
    """Update request status."""
    request = update_request_status(request_id, data.status, actor_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.get("/api/requests/{request_id}/activity", response_model=list[ActivityLog])
async def get_request_activity(request_id: str) -> list[ActivityLog]:
    """Get activity log for a request."""
    request = get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_activity_logs(request_id)


@router.post("/api/requests/{request_id}/notes", response_model=InternalNote, status_code=201)
async def add_internal_note(
    request_id: str,
    data: InternalNoteCreate,
    author_id: str = Query(..., description="ID of note author"),
) -> InternalNote:
    """Add an internal note to a request."""
    note = create_internal_note(request_id, data, author_id)
    if not note:
        raise HTTPException(status_code=404, detail="Request not found")
    return note


@router.get("/api/requests/{request_id}/notes", response_model=list[InternalNote])
async def get_request_notes(request_id: str) -> list[InternalNote]:
    """Get internal notes for a request."""
    request = get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_internal_notes(request_id)


# ==================== Employees ====================


@router.get("/api/employees", response_model=list[EmployeeWithMetrics])
async def list_employees(search: Optional[str] = None) -> list[EmployeeWithMetrics]:
    """List all employees with their metrics."""
    return get_employees_with_metrics(search)


@router.get("/api/employees/available", response_model=list[EmployeeWithMetrics])
async def list_available_employees(search: Optional[str] = None) -> list[EmployeeWithMetrics]:
    """List available employees for assignment."""
    return get_available_employees(search)


@router.get("/api/employees/{employee_id}", response_model=Employee)
async def get_employee_by_id(employee_id: str) -> Employee:
    """Get a single employee by ID."""
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("/api/employees", response_model=Employee, status_code=201)
async def create_new_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    return create_employee(data)


@router.patch("/api/employees/{employee_id}", response_model=Employee)
async def update_existing_employee(employee_id: str, data: EmployeeUpdate) -> Employee:
    """Update an existing employee."""
    employee = update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


# ==================== Dashboard ====================


@router.get("/api/dashboard", response_model=DashboardData)
async def get_dashboard() -> DashboardData:
    """Get dashboard data with KPIs and metrics."""
    return get_dashboard_data()


# ==================== Reports ====================


@router.get("/api/reports", response_model=ReportData)
async def get_reports(
    month: int = Query(7, ge=1, le=12),
    year: int = Query(2026, ge=2020, le=2100),
) -> ReportData:
    """Get report data for a specific month."""
    return get_report_data(month, year)
