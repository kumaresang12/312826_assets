import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

from ..schemas import (
    TenantStatus, TowerType, ProvisioningStatus, OwnerStatus,
    HeadcountRange, ClassificationContext,
    TenantCreateRequest, TenantProfileUpdateRequest,
    TenantTowersUpdateRequest, TenantConfigurationUpdateRequest,
    TenantEntitlementsUpdateRequest, TenantAuthorisationsUpdateRequest,
    TenantOwnerCreateRequest,
    TenantResponse, TenantListItem, TenantListResponse, PaginationMeta,
    TenantStatisticsResponse, TenantTowerConfig, TenantTowersResponse,
    TenantOwnerResponse, TenantOwnerBrief, TenantOwnersListResponse,
    TenantAuthorisationsResponse, ProvisioningResponse,
    ProvisioningStatusResponse, TowerProvisioningStatus,
    TenantSummaryResponse, ConfigurationStepStatus, ConfigurationStepStatusEnum,
    ValidationResponse, ValidationError,
    IdentityProvidersResponse, IdentityProviderItem,
    AvailableTowersResponse, AvailableTowerItem, ConfigurationField,
    UserSearchResponse, UserSearchItem,
    IndustriesResponse, IndustryItem,
    HeadcountRangesResponse, HeadcountRangeItem,
    RegionsResponse, RegionItem, TowerConfiguration
)

_store: Dict[str, Any] = {"tenants": {}, "tenant_towers": {}, "tenant_owners": {}, "tenant_authorisations": {}, "tenant_counter": 0, "users": {}}

def _generate_tenant_display_id() -> str:
    _store["tenant_counter"] += 1
    return f"TNT-{_store['tenant_counter']:04d}"

def _now() -> datetime:
    return datetime.utcnow()

def _tenant_to_response(t: dict) -> TenantResponse:
    return TenantResponse(id=t["id"], tenant_display_id=t.get("tenant_display_id"), tenant_name=t["tenant_name"], organisation_name=t.get("organisation_name"), region=t.get("region"), industry=t.get("industry"), headcount_range=HeadcountRange(t["headcount_range"]) if t.get("headcount_range") else None, mission=t.get("mission"), status=TenantStatus(t["status"]), created_at=t["created_at"], updated_at=t["updated_at"], provisioned_at=t.get("provisioned_at"), activated_at=t.get("activated_at"))

def _get_tenant_owners(tenant_id: str) -> List[TenantOwnerResponse]:
    return [TenantOwnerResponse(id=o["id"], user_name=o["user_name"], email=o["email"], status=OwnerStatus(o["status"]), assigned_at=o["assigned_at"]) for o in _store["tenant_owners"].get(tenant_id, {}).values()]

def _get_tenant_owners_brief(tenant_id: str) -> List[TenantOwnerBrief]:
    return [TenantOwnerBrief(id=o["id"], user_name=o["user_name"]) for o in _store["tenant_owners"].get(tenant_id, {}).values()]

def create_tenant(data: TenantCreateRequest) -> TenantResponse:
    tenant_id, now = str(uuid.uuid4()), _now()
    tenant = {"id": tenant_id, "tenant_display_id": data.tenant_display_id or _generate_tenant_display_id(), "tenant_name": data.tenant_name, "organisation_name": data.organisation_name, "region": data.region, "industry": data.industry, "headcount_range": data.headcount_range.value if data.headcount_range else None, "mission": data.mission, "status": TenantStatus.DRAFT.value, "created_at": now, "updated_at": now, "provisioned_at": None, "activated_at": None}
    _store["tenants"][tenant_id] = tenant
    _store["tenant_towers"][tenant_id] = {tt.value: {"id": str(uuid.uuid4()), "tenant_id": tenant_id, "tower_type": tt.value, "enabled": False, "provisioning_status": None, "configuration": None, "entitlements": None} for tt in TowerType}
    _store["tenant_authorisations"][tenant_id] = {"id": str(uuid.uuid4()), "tenant_id": tenant_id, "identity_provider": None, "configured_at": now}
    _store["tenant_owners"][tenant_id] = {}
    return _tenant_to_response(tenant)

def get_tenants(search: Optional[str] = None, status: Optional[TenantStatus] = None, sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 10) -> TenantListResponse:
    tenants = list(_store["tenants"].values())
    if search: tenants = [t for t in tenants if search.lower() in t["tenant_name"].lower()]
    if status: tenants = [t for t in tenants if t["status"] == status.value]
    tenants.sort(key=lambda t: t["tenant_name"].lower() if sort_by == "tenant_name" else (t["status"] if sort_by == "status" else t["created_at"]), reverse=(order == "desc"))
    total_items, total_pages = len(tenants), max(1, (len(tenants) + page_size - 1) // page_size)
    paginated = tenants[(page - 1) * page_size: page * page_size]
    return TenantListResponse(items=[TenantListItem(id=t["id"], tenant_name=t["tenant_name"], status=TenantStatus(t["status"]), organisation_name=t["organisation_name"], owners=_get_tenant_owners_brief(t["id"])) for t in paginated], pagination=PaginationMeta(page=page, page_size=page_size, total_items=total_items, total_pages=total_pages))

def get_tenant(tenant_id: str) -> Optional[TenantResponse]:
    tenant = _store["tenants"].get(tenant_id)
    return _tenant_to_response(tenant) if tenant else None

def delete_tenant(tenant_id: str) -> Optional[bool]:
    tenant = _store["tenants"].get(tenant_id)
    if not tenant: return None
    if tenant["status"] != TenantStatus.DRAFT.value: raise ValueError("Can only delete tenants in Draft status")
    del _store["tenants"][tenant_id]
    for key in ["tenant_towers", "tenant_owners", "tenant_authorisations"]:
        if tenant_id in _store[key]: del _store[key][tenant_id]
    return True

def update_tenant_profile(tenant_id: str, data: TenantProfileUpdateRequest) -> Optional[TenantResponse]:
    tenant = _store["tenants"].get(tenant_id)
    if not tenant: return None
    for field in ["tenant_display_id", "tenant_name", "organisation_name", "region", "industry", "mission"]:
        if getattr(data, field) is not None: tenant[field] = getattr(data, field)
    if data.headcount_range is not None: tenant["headcount_range"] = data.headcount_range.value
    tenant["updated_at"] = _now()
    return _tenant_to_response(tenant)

def get_tenant_statistics() -> TenantStatisticsResponse:
    tenants = list(_store["tenants"].values())
    return TenantStatisticsResponse(total=len(tenants), active=sum(1 for t in tenants if t["status"] == TenantStatus.ACTIVE.value), ready=sum(1 for t in tenants if t["status"] == TenantStatus.READY.value), drafting=sum(1 for t in tenants if t["status"] == TenantStatus.DRAFT.value), provisioning=sum(1 for t in tenants if t["status"] == TenantStatus.PROVISIONING.value), suspended=sum(1 for t in tenants if t["status"] == TenantStatus.SUSPENDED.value), provisioning_failed=sum(1 for t in tenants if t["status"] == TenantStatus.PROVISIONING_FAILED.value))

def get_tenant_towers(tenant_id: str) -> Optional[TenantTowersResponse]:
    if tenant_id not in _store["tenants"]: return None
    towers = []
    for td in _store["tenant_towers"].get(tenant_id, {}).values():
        config = TowerConfiguration(classification_context=[ClassificationContext(c) for c in td["configuration"].get("classification_context", [])] if td["configuration"] and td["configuration"].get("classification_context") else None, litellm_team_id=td["configuration"].get("litellm_team_id") if td["configuration"] else None, litellm_team_key=td["configuration"].get("litellm_team_key") if td["configuration"] else None) if td["configuration"] else None
        towers.append(TenantTowerConfig(id=td["id"], tower_type=TowerType(td["tower_type"]), enabled=td["enabled"], provisioning_status=ProvisioningStatus(td["provisioning_status"]) if td["provisioning_status"] else None, configuration=config, entitlements=td["entitlements"]))
    return TenantTowersResponse(tenant_id=tenant_id, towers=towers)

def update_tenant_towers(tenant_id: str, data: TenantTowersUpdateRequest) -> Optional[TenantTowersResponse]:
    if tenant_id not in _store["tenants"]: return None
    for tu in data.towers:
        if tu.tower_type.value in _store["tenant_towers"].get(tenant_id, {}): _store["tenant_towers"][tenant_id][tu.tower_type.value]["enabled"] = tu.enabled
    _store["tenants"][tenant_id]["updated_at"] = _now()
    return get_tenant_towers(tenant_id)

def update_tenant_configuration(tenant_id: str, data: TenantConfigurationUpdateRequest) -> Optional[TenantTowersResponse]:
    if tenant_id not in _store["tenants"]: return None
    for ci in data.configurations:
        tower = _store["tenant_towers"].get(tenant_id, {}).get(ci.tower_type.value)
        if tower and tower["enabled"]: tower["configuration"] = {"classification_context": [c.value for c in ci.classification_context] if ci.classification_context else None, "litellm_team_id": ci.litellm_team_id, "litellm_team_key": ci.litellm_team_key}
    _store["tenants"][tenant_id]["updated_at"] = _now()
    return get_tenant_towers(tenant_id)

def update_tenant_entitlements(tenant_id: str, data: TenantEntitlementsUpdateRequest) -> Optional[TenantTowersResponse]:
    if tenant_id not in _store["tenants"]: return None
    for ei in data.entitlements:
        tower = _store["tenant_towers"].get(tenant_id, {}).get(ei.tower_type.value)
        if tower and tower["enabled"]: tower["entitlements"] = ei.entitlements
    _store["tenants"][tenant_id]["updated_at"] = _now()
    return get_tenant_towers(tenant_id)

def get_tenant_authorisations(tenant_id: str) -> Optional[TenantAuthorisationsResponse]:
    if tenant_id not in _store["tenants"]: return None
    auth = _store["tenant_authorisations"].get(tenant_id, {})
    return TenantAuthorisationsResponse(tenant_id=tenant_id, identity_provider=auth.get("identity_provider"), owners=_get_tenant_owners(tenant_id))

def update_tenant_authorisations(tenant_id: str, data: TenantAuthorisationsUpdateRequest) -> Optional[TenantAuthorisationsResponse]:
    if tenant_id not in _store["tenants"]: return None
    auth = _store["tenant_authorisations"].get(tenant_id)
    if auth and data.identity_provider is not None: auth["identity_provider"], auth["configured_at"] = data.identity_provider, _now()
    _store["tenants"][tenant_id]["updated_at"] = _now()
    return get_tenant_authorisations(tenant_id)

def list_tenant_owners(tenant_id: str) -> Optional[TenantOwnersListResponse]:
    if tenant_id not in _store["tenants"]: return None
    return TenantOwnersListResponse(tenant_id=tenant_id, owners=_get_tenant_owners(tenant_id))

def add_tenant_owner(tenant_id: str, data: TenantOwnerCreateRequest) -> Optional[TenantOwnerResponse]:
    if tenant_id not in _store["tenants"]: return None
    for o in _store["tenant_owners"].get(tenant_id, {}).values():
        if o["email"].lower() == data.email.lower(): raise ValueError(f"Owner with email {data.email} already exists")
    owner_id, now = str(uuid.uuid4()), _now()
    owner = {"id": owner_id, "tenant_id": tenant_id, "user_name": data.user_name, "email": data.email, "status": OwnerStatus.PENDING.value, "assigned_at": now}
    _store["tenant_owners"].setdefault(tenant_id, {})[owner_id] = owner
    _store["tenants"][tenant_id]["updated_at"] = now
    return TenantOwnerResponse(id=owner_id, user_name=data.user_name, email=data.email, status=OwnerStatus.PENDING, assigned_at=now)

def remove_tenant_owner(tenant_id: str, owner_id: str) -> Optional[bool]:
    if tenant_id not in _store["tenants"] or owner_id not in _store["tenant_owners"].get(tenant_id, {}): return None
    del _store["tenant_owners"][tenant_id][owner_id]
    _store["tenants"][tenant_id]["updated_at"] = _now()
    return True

def validate_tenant_provisioning(tenant_id: str) -> Optional[ValidationResponse]:
    if tenant_id not in _store["tenants"]: return None
    errors = []
    if len(_store["tenant_owners"].get(tenant_id, {})) == 0: errors.append(ValidationError(field="owners", message="At least one owner is required to provision", step="authorisations"))
    if not _store["tenant_authorisations"].get(tenant_id, {}).get("identity_provider"): errors.append(ValidationError(field="identity_provider", message="Identity provider must be configured", step="authorisations"))
    if not any(t["enabled"] for t in _store["tenant_towers"].get(tenant_id, {}).values()): errors.append(ValidationError(field="towers", message="At least one tower must be enabled", step="towers"))
    return ValidationResponse(is_valid=len(errors) == 0, errors=errors)

def get_tenant_summary(tenant_id: str) -> Optional[TenantSummaryResponse]:
    tenant = _store["tenants"].get(tenant_id)
    if not tenant: return None
    validation = validate_tenant_provisioning(tenant_id)
    towers = _store["tenant_towers"].get(tenant_id, {})
    enabled_count = sum(1 for t in towers.values() if t["enabled"])
    auth = _store["tenant_authorisations"].get(tenant_id, {})
    owners = _store["tenant_owners"].get(tenant_id, {})
    auth_complete = bool(auth.get("identity_provider")) and len(owners) > 0
    steps = [
        ConfigurationStepStatus(step="profile", label="Profile", description=f"{tenant.get('tenant_name', 'Unnamed')} · {tenant.get('industry', 'No industry')} · {tenant.get('headcount_range', 'Unknown')} employees", status=ConfigurationStepStatusEnum.COMPLETED, action_required=False, action_link=None),
        ConfigurationStepStatus(step="towers", label="Towers", description=f"{enabled_count} towers enabled", status=ConfigurationStepStatusEnum.COMPLETED if enabled_count > 0 else ConfigurationStepStatusEnum.INCOMPLETE, action_required=enabled_count == 0, action_link=f"/tenants/{tenant_id}/towers" if enabled_count == 0 else None),
        ConfigurationStepStatus(step="configuration", label="Configuration", description="Tower configurations set", status=ConfigurationStepStatusEnum.COMPLETED if enabled_count > 0 else ConfigurationStepStatusEnum.INCOMPLETE, action_required=enabled_count == 0, action_link=None),
        ConfigurationStepStatus(step="entitlements", label="Entitlements", description="Limits set per tower", status=ConfigurationStepStatusEnum.COMPLETED if enabled_count > 0 else ConfigurationStepStatusEnum.INCOMPLETE, action_required=enabled_count == 0, action_link=None),
        ConfigurationStepStatus(step="authorisations", label="Authorisations", description=f"{len(owners)} owners · {auth.get('identity_provider', 'No IdP')}" if auth_complete else "No tenant owner assigned. At least one owner is required to provision.", status=ConfigurationStepStatusEnum.COMPLETED if auth_complete else ConfigurationStepStatusEnum.ERROR, action_required=not auth_complete, action_link=f"/tenants/{tenant_id}/authorisations" if not auth_complete else None),
    ]
    return TenantSummaryResponse(tenant_id=tenant_id, tenant_name=tenant["tenant_name"], status=TenantStatus(tenant["status"]), steps=steps, can_provision=validation.is_valid if validation else False, validation_errors=[e.message for e in validation.errors] if validation else [])

def provision_tenant(tenant_id: str) -> Optional[ProvisioningResponse]:
    tenant = _store["tenants"].get(tenant_id)
    if not tenant: return None
    validation = validate_tenant_provisioning(tenant_id)
    if not validation.is_valid: raise ValueError("; ".join([e.message for e in validation.errors]))
    tenant["status"], tenant["updated_at"] = TenantStatus.PROVISIONING.value, _now()
    for tower in _store["tenant_towers"].get(tenant_id, {}).values():
        if tower["enabled"]: tower["provisioning_status"] = ProvisioningStatus.SUCCESS.value
    tenant["status"], tenant["provisioned_at"] = TenantStatus.READY.value, _now()
    return ProvisioningResponse(tenant_id=tenant_id, status=TenantStatus(tenant["status"]), message="Provisioning request sent")

def get_tenant_provisioning_status(tenant_id: str) -> Optional[ProvisioningStatusResponse]:
    if tenant_id not in _store["tenants"]: return None
    tower_statuses = [TowerProvisioningStatus(tower_type=TowerType(td["tower_type"]), status=ProvisioningStatus(td["provisioning_status"]) if td["provisioning_status"] else ProvisioningStatus.PENDING, message=None) for td in _store["tenant_towers"].get(tenant_id, {}).values() if td["enabled"]]
    overall = ProvisioningStatus.FAILED if any(t.status == ProvisioningStatus.FAILED for t in tower_statuses) else (ProvisioningStatus.IN_PROGRESS if any(t.status == ProvisioningStatus.IN_PROGRESS for t in tower_statuses) else (ProvisioningStatus.SUCCESS if all(t.status == ProvisioningStatus.SUCCESS for t in tower_statuses) and tower_statuses else ProvisioningStatus.PENDING))
    return ProvisioningStatusResponse(tenant_id=tenant_id, overall_status=overall, towers=tower_statuses)

def activate_tenant(tenant_id: str) -> Optional[TenantResponse]:
    tenant = _store["tenants"].get(tenant_id)
    if not tenant: return None
    if tenant["status"] != TenantStatus.READY.value: raise ValueError("Tenant must be in Ready status to activate")
    for tower in _store["tenant_towers"].get(tenant_id, {}).values():
        if tower["enabled"] and tower["provisioning_status"] != ProvisioningStatus.SUCCESS.value: raise ValueError(f"Tower {tower['tower_type']} is not successfully provisioned")
    tenant["status"], tenant["activated_at"], tenant["updated_at"] = TenantStatus.ACTIVE.value, _now(), _now()
    return _tenant_to_response(tenant)

def list_identity_providers() -> IdentityProvidersResponse:
    return IdentityProvidersResponse(providers=[IdentityProviderItem(realm="accenture", display_name="Accenture IdP"), IdentityProviderItem(realm="takeda", display_name="Takeda IdP"), IdentityProviderItem(realm="cocacola", display_name="Coca-Cola IdP"), IdentityProviderItem(realm="microsoft", display_name="Microsoft IdP"), IdentityProviderItem(realm="google", display_name="Google IdP")])

def list_available_towers() -> AvailableTowersResponse:
    return AvailableTowersResponse(towers=[AvailableTowerItem(tower_type=TowerType.CONSTRUCT, display_name="Construct", description="Agent builder and orchestration engine.", configuration_fields=[ConfigurationField(field_name="classification_context", field_type="checkbox_group", label="Classification context", description="Context/category used for classification.", required=False, options=["Internal", "Confidential", "Restricted"])]), AvailableTowerItem(tower_type=TowerType.INTEGRATION_HUB, display_name="Integration Hub", description="Connects R.AI to enterprise systems.", configuration_fields=[ConfigurationField(field_name="litellm_team_id", field_type="text", label="LiteLLM team id", description="LiteLLM team identifier", required=True, options=None), ConfigurationField(field_name="litellm_team_key", field_type="password", label="LiteLLM team key", description="LiteLLM team authentication key", required=True, options=None)]), AvailableTowerItem(tower_type=TowerType.ENTERPRISE_MEMORY, display_name="Enterprise Memory", description="Persistent knowledge store.", configuration_fields=[]), AvailableTowerItem(tower_type=TowerType.MARKETPLACE, display_name="Marketplace", description="Agent and integration marketplace.", configuration_fields=[]), AvailableTowerItem(tower_type=TowerType.TOOLS, display_name="Tools", description="Development and debugging tools.", configuration_fields=[]), AvailableTowerItem(tower_type=TowerType.CONTROL_TOWER, display_name="Control Tower", description="Central monitoring and management.", configuration_fields=[])])

def search_users(query: str) -> UserSearchResponse:
    mock_users = [{"id": str(uuid.uuid4()), "user_name": "Sarah Mitchell", "email": "sarah.mitchell@accenture.com"}, {"id": str(uuid.uuid4()), "user_name": "John Smith", "email": "john.smith@accenture.com"}, {"id": str(uuid.uuid4()), "user_name": "Emily Chen", "email": "emily.chen@accenture.com"}, {"id": str(uuid.uuid4()), "user_name": "Michael Brown", "email": "michael.brown@accenture.com"}]
    q = query.lower()
    return UserSearchResponse(users=[UserSearchItem(id=u["id"], user_name=u["user_name"], email=u["email"]) for u in mock_users if q in u["user_name"].lower() or q in u["email"].lower()])

def list_industries() -> IndustriesResponse:
    return IndustriesResponse(industries=[IndustryItem(value=v, label=v) for v in ["Retail", "Consumer Goods", "Financial Services", "Health", "Public Sector", "Manufacturing", "Travel & Hospitality", "Pharmaceutical", "Technology", "Energy"]])

def list_headcount_ranges() -> HeadcountRangesResponse:
    return HeadcountRangesResponse(ranges=[HeadcountRangeItem(value=HeadcountRange.RANGE_1_50, label="1-50 employees"), HeadcountRangeItem(value=HeadcountRange.RANGE_51_200, label="51-200 employees"), HeadcountRangeItem(value=HeadcountRange.RANGE_201_1000, label="201-1,000 employees"), HeadcountRangeItem(value=HeadcountRange.RANGE_1001_5000, label="1,001-5,000 employees"), HeadcountRangeItem(value=HeadcountRange.RANGE_5001_10000, label="5,001-10,000 employees"), HeadcountRangeItem(value=HeadcountRange.RANGE_10001_PLUS, label="10,001+ employees")])

def list_regions() -> RegionsResponse:
    return RegionsResponse(regions=[RegionItem(value=v, label=l) for v, l in [("us-east-1", "US East (N. Virginia)"), ("us-west-2", "US West (Oregon)"), ("eu-west-1", "Europe (Ireland)"), ("eu-central-1", "Europe (Frankfurt)"), ("ap-southeast-1", "Asia Pacific (Singapore)")]])

def _seed():
    if _store["tenants"]: return
    seed_data = [("Coca-Cola", "Coca Cola Europe", "Sarah Mitchell", TenantStatus.ACTIVE), ("Takeda", "Takeda Pharmaceutical", "John Smith", TenantStatus.PROVISIONING), ("Microsoft", "Microsoft Corp", "Emily Chen", TenantStatus.READY), ("Google", "Alphabet Inc", "Michael Brown", TenantStatus.PROVISIONING_FAILED), ("Amazon", "Amazon Web Services", "Sarah Mitchell", TenantStatus.ACTIVE), ("Apple", "Apple Inc", "John Smith", TenantStatus.DRAFT), ("Meta", "Meta Platforms", "Emily Chen", TenantStatus.DRAFT), ("Netflix", "Netflix Inc", "Michael Brown", TenantStatus.DRAFT)]
    for name, org, owner_name, status in seed_data:
        t = create_tenant(TenantCreateRequest(tenant_name=name, organisation_name=org, industry="Technology", headcount_range=HeadcountRange.RANGE_10001_PLUS, region="us-east-1"))
        _store["tenants"][t.id]["status"] = status.value
        if status in [TenantStatus.ACTIVE, TenantStatus.READY, TenantStatus.PROVISIONING, TenantStatus.PROVISIONING_FAILED]:
            for tt in list(TowerType)[:3]: _store["tenant_towers"][t.id][tt.value]["enabled"] = True
            _store["tenant_authorisations"][t.id]["identity_provider"] = "accenture"
            add_tenant_owner(t.id, TenantOwnerCreateRequest(user_name=owner_name, email=f"{owner_name.lower().replace(' ', '.')}@accenture.com"))
        if status == TenantStatus.ACTIVE: _store["tenants"][t.id]["activated_at"] = _now()
        if status in [TenantStatus.ACTIVE, TenantStatus.READY]:
            _store["tenants"][t.id]["provisioned_at"] = _now()
            for tower in _store["tenant_towers"][t.id].values():
                if tower["enabled"]: tower["provisioning_status"] = ProvisioningStatus.SUCCESS.value

_seed()
