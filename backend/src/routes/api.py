"""API routes for Tenant Management System."""
from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    TenantStatus, TenantMetrics, TenantListResponse, Tenant,
    TenantCreate, TenantProfileUpdate, TenantTowersUpdate,
    TenantConfigurationUpdate, TenantEntitlementsUpdate,
    TenantAuthorisationUpdate, TenantPoliciesUpdate,
    TenantBrandingUpdate, TenantBillingUpdate,
    Tower, TowerDetail, PolicyCatalogItem,
    IdentityProvider, AvailableOwner, ConfigSummary
)
from src.services.core import (
    get_tenant_metrics, list_tenants, get_tenant, create_tenant,
    update_tenant_profile, update_tenant_towers, update_tenant_configuration,
    update_tenant_entitlements, update_tenant_authorisation, update_tenant_policies,
    update_tenant_branding, update_tenant_billing, detect_branding,
    get_config_summary, provision_tenant, activate_tenant,
    simulate_provisioning, rerun_tower_provisioning,
    list_towers, get_tower,
    list_policy_catalog, get_policy,
    list_identity_providers, list_available_owners
)

router = APIRouter()


# ============ Health Check ============

@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "tenant-management"}


# ============ Tenant Endpoints ============

@router.get("/api/v1/tenants/metrics", response_model=TenantMetrics)
def api_get_tenant_metrics():
    """Get tenant aggregate metrics."""
    return get_tenant_metrics()


@router.get("/api/v1/tenants", response_model=TenantListResponse)
def api_list_tenants(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = None,
    status: Optional[TenantStatus] = None
):
    """List tenants with pagination and filtering."""
    return list_tenants(page=page, page_size=page_size, search=search, status=status)


@router.post("/api/v1/tenants", response_model=Tenant)
def api_create_tenant(data: TenantCreate):
    """Create a new tenant."""
    return create_tenant(
        tenant_name=data.tenant_name,
        organization_name=data.organization_name
    )


@router.get("/api/v1/tenants/{tenant_id}", response_model=Tenant)
def api_get_tenant(tenant_id: str):
    """Get tenant by ID."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.put("/api/v1/tenants/{tenant_id}/profile", response_model=Tenant)
def api_update_tenant_profile(tenant_id: str, data: TenantProfileUpdate):
    """Update tenant profile."""
    tenant = update_tenant_profile(tenant_id, data.model_dump(exclude_none=True))
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/towers")
def api_get_tenant_towers(tenant_id: str):
    """Get tenant tower configuration."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return {"towers": tenant.towers}


@router.put("/api/v1/tenants/{tenant_id}/towers", response_model=Tenant)
def api_update_tenant_towers(tenant_id: str, data: TenantTowersUpdate):
    """Update tenant tower selections."""
    tower_updates = [{"tower_id": t.tower_id, "enabled": t.enabled} for t in data.towers]
    tenant = update_tenant_towers(tenant_id, tower_updates)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/configuration")
def api_get_tenant_configuration(tenant_id: str):
    """Get tenant tower configurations."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return {
        "configurations": [
            {"tower_id": t.tower_id, "tower_name": t.tower_name, "configuration": t.configuration}
            for t in tenant.towers if t.enabled
        ]
    }


@router.put("/api/v1/tenants/{tenant_id}/configuration", response_model=Tenant)
def api_update_tenant_configuration(tenant_id: str, data: TenantConfigurationUpdate):
    """Update tenant tower configurations."""
    configurations = [{"tower_id": c.tower_id, "configuration": c.configuration} for c in data.configurations]
    tenant = update_tenant_configuration(tenant_id, configurations)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/entitlements")
def api_get_tenant_entitlements(tenant_id: str):
    """Get tenant entitlements."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return {
        "entitlements": [
            {"tower_id": t.tower_id, "tower_name": t.tower_name, "entitlements": t.entitlements}
            for t in tenant.towers if t.enabled
        ]
    }


@router.put("/api/v1/tenants/{tenant_id}/entitlements", response_model=Tenant)
def api_update_tenant_entitlements(tenant_id: str, data: TenantEntitlementsUpdate):
    """Update tenant entitlements."""
    entitlements = [{"tower_id": e.tower_id, "entitlements": e.entitlements} for e in data.entitlements]
    tenant = update_tenant_entitlements(tenant_id, entitlements)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/authorisations")
def api_get_tenant_authorisations(tenant_id: str):
    """Get tenant authorisation settings."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant.authorisation


@router.put("/api/v1/tenants/{tenant_id}/authorisations", response_model=Tenant)
def api_update_tenant_authorisations(tenant_id: str, data: TenantAuthorisationUpdate):
    """Update tenant authorisation settings."""
    tenant = update_tenant_authorisation(
        tenant_id,
        identity_provider_id=data.identity_provider_id,
        owner_ids=data.owner_ids
    )
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/policies")
def api_get_tenant_policies(tenant_id: str):
    """Get tenant policies."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return {"policies": tenant.policies}


@router.put("/api/v1/tenants/{tenant_id}/policies", response_model=Tenant)
def api_update_tenant_policies(tenant_id: str, data: TenantPoliciesUpdate):
    """Update tenant policies."""
    tenant = update_tenant_policies(tenant_id, data.policies)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/branding")
def api_get_tenant_branding(tenant_id: str):
    """Get tenant branding configuration."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant.branding


@router.put("/api/v1/tenants/{tenant_id}/branding", response_model=Tenant)
def api_update_tenant_branding(tenant_id: str, data: TenantBrandingUpdate):
    """Update tenant branding configuration."""
    tenant = update_tenant_branding(tenant_id, data.model_dump(exclude_none=True))
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.post("/api/v1/tenants/{tenant_id}/branding/detect")
def api_detect_branding(tenant_id: str, url: str = Query(...)):
    """Detect branding from URL."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return detect_branding(url)


@router.get("/api/v1/tenants/{tenant_id}/billing")
def api_get_tenant_billing(tenant_id: str):
    """Get tenant billing configuration."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant.billing


@router.put("/api/v1/tenants/{tenant_id}/billing", response_model=Tenant)
def api_update_tenant_billing(tenant_id: str, data: TenantBillingUpdate):
    """Update tenant billing configuration."""
    tenant = update_tenant_billing(tenant_id, data.model_dump(exclude_none=True))
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/summary", response_model=ConfigSummary)
def api_get_config_summary(tenant_id: str):
    """Get configuration summary for tenant."""
    summary = get_config_summary(tenant_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return summary


@router.post("/api/v1/tenants/{tenant_id}/provision", response_model=Tenant)
def api_provision_tenant(tenant_id: str):
    """Submit provisioning request for tenant."""
    tenant = provision_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=400, detail="Cannot provision tenant. Ensure all requirements are met.")
    return tenant


@router.post("/api/v1/tenants/{tenant_id}/activate", response_model=Tenant)
def api_activate_tenant(tenant_id: str):
    """Activate tenant after provisioning."""
    tenant = activate_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=400, detail="Cannot activate tenant. Ensure all towers are provisioned.")
    return tenant


@router.post("/api/v1/tenants/{tenant_id}/simulate-provisioning", response_model=Tenant)
def api_simulate_provisioning(tenant_id: str):
    """Simulate provisioning completion (for demo purposes)."""
    tenant = simulate_provisioning(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.post("/api/v1/tenants/{tenant_id}/towers/{tower_id}/rerun", response_model=Tenant)
def api_rerun_tower_provisioning(tenant_id: str, tower_id: str):
    """Re-run provisioning for a failed tower."""
    tenant = rerun_tower_provisioning(tenant_id, tower_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.get("/api/v1/tenants/{tenant_id}/status")
def api_get_provisioning_status(tenant_id: str):
    """Get provisioning status for tenant."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return {
        "status": tenant.status,
        "towers": [
            {
                "tower_id": t.tower_id,
                "tower_name": t.tower_name,
                "enabled": t.enabled,
                "provisioning_status": t.provisioning_status,
                "provisioning_error": t.provisioning_error
            }
            for t in tenant.towers if t.enabled
        ]
    }


# ============ Tower Registry Endpoints ============

@router.get("/api/v1/towers", response_model=list[Tower])
def api_list_towers(search: Optional[str] = None):
    """List all registered towers."""
    return list_towers(search=search)


@router.get("/api/v1/towers/{tower_id}", response_model=TowerDetail)
def api_get_tower(tower_id: str):
    """Get tower details including version history."""
    tower = get_tower(tower_id)
    if not tower:
        raise HTTPException(status_code=404, detail="Tower not found")
    return tower


# ============ Policy Catalog Endpoints ============

@router.get("/api/v1/policies/catalog", response_model=list[PolicyCatalogItem])
def api_list_policy_catalog(search: Optional[str] = None):
    """List policy catalog items."""
    return list_policy_catalog(search=search)


@router.get("/api/v1/policies/{policy_id}", response_model=PolicyCatalogItem)
def api_get_policy(policy_id: str):
    """Get policy by ID."""
    policy = get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    return policy


# ============ Identity Provider Endpoints ============

@router.get("/api/v1/identity-providers", response_model=list[IdentityProvider])
def api_list_identity_providers():
    """List available identity providers."""
    return list_identity_providers()


@router.get("/api/v1/available-owners", response_model=list[AvailableOwner])
def api_list_available_owners():
    """List available owners."""
    return list_available_owners()
