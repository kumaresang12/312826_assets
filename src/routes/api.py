from fastapi import APIRouter, HTTPException, Query
from typing import Optional

from ..schemas import (
    TenantStatus, TenantCreateRequest, TenantProfileUpdateRequest,
    TenantTowersUpdateRequest, TenantConfigurationUpdateRequest,
    TenantEntitlementsUpdateRequest, TenantAuthorisationsUpdateRequest,
    TenantOwnerCreateRequest, TenantResponse, TenantListResponse,
    TenantStatisticsResponse, TenantTowersResponse, TenantOwnersListResponse,
    TenantAuthorisationsResponse, TenantOwnerResponse, ProvisioningResponse,
    ProvisioningStatusResponse, TenantSummaryResponse, ValidationResponse,
    IdentityProvidersResponse, AvailableTowersResponse, UserSearchResponse,
    IndustriesResponse, HeadcountRangesResponse, RegionsResponse, ErrorResponse
)
from ..services import core

router = APIRouter(prefix="/api/v1")


@router.get("/health")
def health_check():
    return {"status": "healthy"}


@router.get("/tenants", response_model=TenantListResponse)
def list_tenants(
    search: Optional[str] = Query(None),
    status: Optional[TenantStatus] = Query(None),
    sort_by: str = Query("created_at", enum=["tenant_name", "created_at", "status"]),
    order: str = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
):
    return core.get_tenants(search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/tenants", response_model=TenantResponse, status_code=201)
def create_tenant(data: TenantCreateRequest):
    return core.create_tenant(data)


@router.get("/tenants/statistics", response_model=TenantStatisticsResponse)
def get_tenant_statistics():
    return core.get_tenant_statistics()


@router.get("/tenants/{tenant_id}", response_model=TenantResponse)
def get_tenant(tenant_id: str):
    result = core.get_tenant(tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.delete("/tenants/{tenant_id}", status_code=204)
def delete_tenant(tenant_id: str):
    try:
        result = core.delete_tenant(tenant_id)
        if result is None:
            raise HTTPException(status_code=404, detail="Tenant not found")
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.put("/tenants/{tenant_id}/profile", response_model=TenantResponse)
def update_tenant_profile(tenant_id: str, data: TenantProfileUpdateRequest):
    result = core.update_tenant_profile(tenant_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.get("/tenants/{tenant_id}/towers", response_model=TenantTowersResponse)
def get_tenant_towers(tenant_id: str):
    result = core.get_tenant_towers(tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.put("/tenants/{tenant_id}/towers", response_model=TenantTowersResponse)
def update_tenant_towers(tenant_id: str, data: TenantTowersUpdateRequest):
    result = core.update_tenant_towers(tenant_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.put("/tenants/{tenant_id}/configuration", response_model=TenantTowersResponse)
def update_tenant_configuration(tenant_id: str, data: TenantConfigurationUpdateRequest):
    try:
        result = core.update_tenant_configuration(tenant_id, data)
        if not result:
            raise HTTPException(status_code=404, detail="Tenant not found")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.put("/tenants/{tenant_id}/entitlements", response_model=TenantTowersResponse)
def update_tenant_entitlements(tenant_id: str, data: TenantEntitlementsUpdateRequest):
    try:
        result = core.update_tenant_entitlements(tenant_id, data)
        if not result:
            raise HTTPException(status_code=404, detail="Tenant not found")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.get("/tenants/{tenant_id}/authorisations", response_model=TenantAuthorisationsResponse)
def get_tenant_authorisations(tenant_id: str):
    result = core.get_tenant_authorisations(tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.put("/tenants/{tenant_id}/authorisations", response_model=TenantAuthorisationsResponse)
def update_tenant_authorisations(tenant_id: str, data: TenantAuthorisationsUpdateRequest):
    result = core.update_tenant_authorisations(tenant_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.get("/tenants/{tenant_id}/owners", response_model=TenantOwnersListResponse)
def list_tenant_owners(tenant_id: str):
    result = core.list_tenant_owners(tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.post("/tenants/{tenant_id}/owners", response_model=TenantOwnerResponse, status_code=201)
def add_tenant_owner(tenant_id: str, data: TenantOwnerCreateRequest):
    try:
        result = core.add_tenant_owner(tenant_id, data)
        if not result:
            raise HTTPException(status_code=404, detail="Tenant not found")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.delete("/tenants/{tenant_id}/owners/{owner_id}", status_code=204)
def remove_tenant_owner(tenant_id: str, owner_id: str):
    result = core.remove_tenant_owner(tenant_id, owner_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Tenant or owner not found")


@router.post("/tenants/{tenant_id}/provision", response_model=ProvisioningResponse)
def provision_tenant(tenant_id: str):
    try:
        result = core.provision_tenant(tenant_id)
        if not result:
            raise HTTPException(status_code=404, detail="Tenant not found")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/tenants/{tenant_id}/activate", response_model=TenantResponse)
def activate_tenant(tenant_id: str):
    try:
        result = core.activate_tenant(tenant_id)
        if not result:
            raise HTTPException(status_code=404, detail="Tenant not found")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.get("/tenants/{tenant_id}/status", response_model=ProvisioningStatusResponse)
def get_tenant_provisioning_status(tenant_id: str):
    result = core.get_tenant_provisioning_status(tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.get("/tenants/{tenant_id}/summary", response_model=TenantSummaryResponse)
def get_tenant_summary(tenant_id: str):
    result = core.get_tenant_summary(tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.get("/tenants/{tenant_id}/validate", response_model=ValidationResponse)
def validate_tenant_provisioning(tenant_id: str):
    result = core.validate_tenant_provisioning(tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.get("/identity-providers", response_model=IdentityProvidersResponse)
def list_identity_providers():
    return core.list_identity_providers()


@router.get("/towers", response_model=AvailableTowersResponse)
def list_available_towers():
    return core.list_available_towers()


@router.get("/users/search", response_model=UserSearchResponse)
def search_users(query: str = Query(..., min_length=2)):
    return core.search_users(query)


@router.get("/industries", response_model=IndustriesResponse)
def list_industries():
    return core.list_industries()


@router.get("/headcount-ranges", response_model=HeadcountRangesResponse)
def list_headcount_ranges():
    return core.list_headcount_ranges()


@router.get("/regions", response_model=RegionsResponse)
def list_regions():
    return core.list_regions()
