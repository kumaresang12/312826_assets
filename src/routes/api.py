"""API route handlers"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from ..schemas import (
    TenantStatus,
    TenantCreateRequest,
    TenantUpdateRequest,
    TenantResponse,
    TenantListResponse,
    TenantMetricsResponse,
    HealthResponse,
    SortBy,
    SortOrder,
)
from ..services.core import (
    get_tenants,
    get_tenant,
    create_tenant,
    update_tenant,
    delete_tenant,
    get_tenant_metrics,
)

router = APIRouter(prefix="/api/v1")


@router.get("/health", response_model=HealthResponse, operation_id="health_check")
async def health_check():
    """Health check endpoint"""
    return HealthResponse(status="healthy", timestamp=datetime.utcnow())


@router.get("/tenants", response_model=TenantListResponse, operation_id="list_tenants")
async def list_tenants(
    search: Optional[str] = Query(None, description="Search by tenant name, organisation, or owner name"),
    status: Optional[TenantStatus] = Query(None, description="Filter by tenant status"),
    sort_by: SortBy = Query(SortBy.CREATED_AT, description="Field to sort by"),
    order: SortOrder = Query(SortOrder.DESC, description="Sort order"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
):
    """List all tenants with filtering and pagination"""
    return get_tenants(
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tenants/metrics", response_model=TenantMetricsResponse, operation_id="get_tenant_metrics")
async def get_metrics():
    """Get tenant summary metrics"""
    return get_tenant_metrics()


@router.post("/tenants", response_model=TenantResponse, status_code=201, operation_id="create_tenant")
async def create_new_tenant(data: TenantCreateRequest):
    """Create a new tenant"""
    return create_tenant(data)


@router.get("/tenants/{tenant_id}", response_model=TenantResponse, operation_id="get_tenant")
async def get_tenant_by_id(tenant_id: str):
    """Get tenant details"""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.put("/tenants/{tenant_id}", response_model=TenantResponse, operation_id="update_tenant")
async def update_tenant_by_id(tenant_id: str, data: TenantUpdateRequest):
    """Update tenant profile"""
    tenant = update_tenant(tenant_id, data)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.delete("/tenants/{tenant_id}", status_code=204, operation_id="delete_tenant")
async def delete_tenant_by_id(tenant_id: str):
    """Delete tenant (soft delete)"""
    success = delete_tenant(tenant_id)
    if not success:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return None
