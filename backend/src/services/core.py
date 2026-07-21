"""In-memory data store and service logic for Tenant Management System."""
import uuid
from datetime import datetime
from typing import Optional

from src.schemas import (
    Tenant, TenantStatus, TenantProfile, TenantTowerConfig, TenantAuthorisation,
    TenantOwner, TenantPolicy, TenantBranding, TenantBilling,
    Tower, TowerStatus, TowerVersion, TowerDetail,
    PolicyCatalogItem, PolicyType, PolicyOption,
    ProvisioningStatus, OwnerStatus,
    TenantMetrics, TenantListItem, TenantListResponse,
    IdentityProvider, AvailableOwner, ConfigSummaryItem, ConfigSummary
)

# ============ In-Memory Store ============
_store: dict = {
    "tenants": {},
    "towers": {},
    "tower_versions": {},
    "policy_catalog": {},
    "identity_providers": {},
    "available_owners": {}
}


def _seed():
    """Seed initial data."""
    if _store["towers"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Seed Towers
    towers_data = [
        {
            "id": str(uuid.uuid4()),
            "tower_key": "construct",
            "name": "Construct",
            "description": "Agent builder and orchestration engine. Designs, deploys, and runs AI workflows across the platform.",
            "status": TowerStatus.ACTIVE,
            "current_app_version": "2.4.1",
            "current_schema_version": "1.0",
            "last_updated": datetime(2026, 5, 12),
            "configuration_fields": 4,
            "entitlement_fields": 2,
            "tenant_count": 8
        },
        {
            "id": str(uuid.uuid4()),
            "tower_key": "integration_hub",
            "name": "Integration Hub",
            "description": "Connects R.AI to enterprise systems such as ServiceNow, SAP, Jira, and Salesforce.",
            "status": TowerStatus.ACTIVE,
            "current_app_version": "1.9.0",
            "current_schema_version": "1.0",
            "last_updated": datetime(2026, 5, 3),
            "configuration_fields": 3,
            "entitlement_fields": 2,
            "tenant_count": 12
        },
        {
            "id": str(uuid.uuid4()),
            "tower_key": "enterprise_memory",
            "name": "Enterprise Memory",
            "description": "Persistent knowledge store that retains context, files, and outputs across agent sessions.",
            "status": TowerStatus.ACTIVE,
            "current_app_version": "1.0.0",
            "current_schema_version": "1.0",
            "last_updated": datetime(2026, 4, 28),
            "configuration_fields": 5,
            "entitlement_fields": 3,
            "tenant_count": 10
        },
        {
            "id": str(uuid.uuid4()),
            "tower_key": "marketplace",
            "name": "Marketplace",
            "description": "Agent and bundle distribution layer. Discover and deploy pre-built solutions for common use cases.",
            "status": TowerStatus.ACTIVE,
            "current_app_version": "3.1.2",
            "current_schema_version": "1.0",
            "last_updated": datetime(2026, 4, 20),
            "configuration_fields": 2,
            "entitlement_fields": 2,
            "tenant_count": 6
        },
        {
            "id": str(uuid.uuid4()),
            "tower_key": "tools",
            "name": "Tools",
            "description": "Observability and evaluation layer. Monitors agent activity, performance, and outcomes in real time.",
            "status": TowerStatus.ACTIVE,
            "current_app_version": "2.0.0",
            "current_schema_version": "1.0",
            "last_updated": datetime(2026, 4, 15),
            "configuration_fields": 3,
            "entitlement_fields": 2,
            "tenant_count": 7
        },
        {
            "id": str(uuid.uuid4()),
            "tower_key": "control_tower",
            "name": "Control Tower",
            "description": "Governance and policy enforcement plane. Applies rules and controls across all towers and workflows.",
            "status": TowerStatus.ACTIVE,
            "current_app_version": "1.2.0",
            "current_schema_version": "1.0",
            "last_updated": datetime(2026, 4, 10),
            "configuration_fields": 4,
            "entitlement_fields": 3,
            "tenant_count": 9
        },
        {
            "id": str(uuid.uuid4()),
            "tower_key": "legacy_connect",
            "name": "Legacy Connect",
            "description": "Legacy system integration module (deprecated).",
            "status": TowerStatus.DEPRECATED,
            "current_app_version": "0.9.3",
            "current_schema_version": "0.9",
            "last_updated": datetime(2026, 1, 1),
            "configuration_fields": 2,
            "entitlement_fields": 1,
            "tenant_count": 1
        }
    ]
    
    for tower_data in towers_data:
        tower = Tower(**tower_data)
        _store["towers"][tower.id] = tower
        
        # Add version history for each tower
        versions = [
            TowerVersion(
                id=str(uuid.uuid4()),
                tower_id=tower.id,
                app_version=tower.current_app_version,
                schema_version=tower.current_schema_version,
                registered_at=tower.last_updated,
                tenant_count=tower.tenant_count
            )
        ]
        if tower.tower_key == "construct":
            versions.extend([
                TowerVersion(
                    id=str(uuid.uuid4()),
                    tower_id=tower.id,
                    app_version="2.3.0",
                    schema_version="1.0",
                    registered_at=datetime(2026, 5, 1),
                    tenant_count=3
                ),
                TowerVersion(
                    id=str(uuid.uuid4()),
                    tower_id=tower.id,
                    app_version="2.1.0",
                    schema_version="1.0",
                    registered_at=datetime(2026, 1, 10),
                    tenant_count=1
                )
            ])
        _store["tower_versions"][tower.id] = versions
    
    # Seed Policy Catalog
    policies_data = [
        {
            "id": str(uuid.uuid4()),
            "name": "Data Retention Period",
            "description": "How long tenant data is stored before automatic deletion.",
            "type": PolicyType.DROPDOWN,
            "options": [
                PolicyOption(value="30_days", label="30 days"),
                PolicyOption(value="90_days", label="90 days"),
                PolicyOption(value="180_days", label="180 days"),
                PolicyOption(value="1_year", label="1 year"),
                PolicyOption(value="3_years", label="3 years"),
                PolicyOption(value="indefinitely", label="Keep indefinitely")
            ],
            "default_value": "1_year"
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Usage Analytics",
            "description": "Controls whether product usage data is collected to improve the service.",
            "type": PolicyType.TOGGLE,
            "options": [
                PolicyOption(value="on", label="On"),
                PolicyOption(value="off", label="Off")
            ],
            "default_value": "on"
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Content Safety Filtering",
            "description": "Strictness of safety filtering applied to AI-generated responses.",
            "type": PolicyType.TOGGLE,
            "options": [
                PolicyOption(value="on", label="On"),
                PolicyOption(value="off", label="Off")
            ],
            "default_value": "on"
        },
        {
            "id": str(uuid.uuid4()),
            "name": "AI Model Training",
            "description": "Whether this tenant's data may be used to improve AI models.",
            "type": PolicyType.TOGGLE,
            "options": [
                PolicyOption(value="on", label="On"),
                PolicyOption(value="off", label="Off")
            ],
            "default_value": "off"
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Audit Log Retention Period",
            "description": "How long security and activity logs are kept for compliance and investigation.",
            "type": PolicyType.DROPDOWN,
            "options": [
                PolicyOption(value="1_year", label="1 year"),
                PolicyOption(value="3_years", label="3 years"),
                PolicyOption(value="5_years", label="5 years"),
                PolicyOption(value="7_years", label="7 years"),
                PolicyOption(value="10_years", label="10 years")
            ],
            "default_value": "7_years"
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Sensitive Data (PII) Handling",
            "description": "How the platform treats personal or sensitive information when detected.",
            "type": PolicyType.DROPDOWN,
            "options": [
                PolicyOption(value="detect_flag", label="Detect and flag"),
                PolicyOption(value="detect_redact", label="Detect and redact"),
                PolicyOption(value="detect_block", label="Detect and block"),
                PolicyOption(value="no_detection", label="No detection")
            ],
            "default_value": "detect_flag"
        }
    ]
    
    for policy_data in policies_data:
        policy = PolicyCatalogItem(**policy_data)
        _store["policy_catalog"][policy.id] = policy
    
    # Seed Identity Providers
    idps = [
        IdentityProvider(id="idp-1", name="Accenture"),
        IdentityProvider(id="idp-2", name="Coca-Cola"),
        IdentityProvider(id="idp-3", name="Takeda"),
        IdentityProvider(id="idp-4", name="Microsoft"),
        IdentityProvider(id="idp-5", name="Google")
    ]
    for idp in idps:
        _store["identity_providers"][idp.id] = idp
    
    # Seed Available Owners
    owners_data = [
        AvailableOwner(id="owner-1", name="Sarah Mitchell", email="sarah.mitchell@accenture.com"),
        AvailableOwner(id="owner-2", name="Olivia Rhye", email="olivia.rhye@accenture.com"),
        AvailableOwner(id="owner-3", name="John Smith", email="john.smith@accenture.com"),
        AvailableOwner(id="owner-4", name="Emma Wilson", email="emma.wilson@accenture.com"),
        AvailableOwner(id="owner-5", name="Michael Brown", email="michael.brown@accenture.com")
    ]
    for owner in owners_data:
        _store["available_owners"][owner.id] = owner
    
    # Seed Sample Tenants
    towers_list = list(_store["towers"].values())
    
    # Active tenant
    tenant1_id = str(uuid.uuid4())
    tenant1_towers = [
        TenantTowerConfig(
            tower_id=t.id,
            tower_key=t.tower_key,
            tower_name=t.name,
            enabled=True,
            provisioning_status=ProvisioningStatus.SUCCESS,
            configuration={},
            entitlements={}
        ) for t in towers_list[:6]
    ]
    tenant1 = Tenant(
        id=tenant1_id,
        status=TenantStatus.ACTIVE,
        profile=TenantProfile(
            tenant_id=tenant1_id,
            tenant_name="Coca-Cola",
            region="us-east-1",
            industry="Consumer Goods",
            headcount_range="10,001+",
            mission="To refresh the world and make a difference.",
            organization_name="Coca Cola Europe"
        ),
        towers=tenant1_towers,
        authorisation=TenantAuthorisation(
            identity_provider_id="idp-2",
            identity_provider_name="Coca-Cola",
            owners=[
                TenantOwner(
                    id="to-1",
                    user_id="owner-1",
                    name="Sarah Mitchell",
                    email="sarah.mitchell@coca-cola.com",
                    status=OwnerStatus.ACTIVE,
                    assigned_at=now
                )
            ]
        ),
        policies=[],
        branding=TenantBranding(
            primary_color="#C8102E",
            secondary_color="#1E3A5F",
            logo_url="/logos/coca-cola.png"
        ),
        billing=TenantBilling(payment_method="Invoice", invoicing_email="billing@coca-cola.com"),
        created_at=now,
        updated_at=now,
        activated_at=now
    )
    _store["tenants"][tenant1.id] = tenant1
    
    # Drafting tenant
    tenant2_id = str(uuid.uuid4())
    tenant2 = Tenant(
        id=tenant2_id,
        status=TenantStatus.DRAFTING,
        profile=TenantProfile(
            tenant_id=tenant2_id,
            tenant_name="Takeda",
            region="ap-northeast-1",
            industry="Pharmaceutical",
            headcount_range="10,001+",
            organization_name="Takeda Pharmaceutical"
        ),
        towers=[
            TenantTowerConfig(
                tower_id=t.id,
                tower_key=t.tower_key,
                tower_name=t.name,
                enabled=i < 3,
                configuration={},
                entitlements={}
            ) for i, t in enumerate(towers_list[:6])
        ],
        authorisation=TenantAuthorisation(),
        policies=[],
        branding=TenantBranding(),
        billing=TenantBilling(),
        created_at=now,
        updated_at=now
    )
    _store["tenants"][tenant2.id] = tenant2
    
    # Ready for activation tenant
    tenant3_id = str(uuid.uuid4())
    tenant3_towers = [
        TenantTowerConfig(
            tower_id=t.id,
            tower_key=t.tower_key,
            tower_name=t.name,
            enabled=True,
            provisioning_status=ProvisioningStatus.SUCCESS,
            configuration={},
            entitlements={}
        ) for t in towers_list[:6]
    ]
    tenant3 = Tenant(
        id=tenant3_id,
        status=TenantStatus.READY_FOR_ACTIVATION,
        profile=TenantProfile(
            tenant_id=tenant3_id,
            tenant_name="Microsoft",
            region="us-west-2",
            industry="Technology",
            headcount_range="10,001+",
            mission="To empower every person and every organization on the planet to achieve more.",
            organization_name="Microsoft Corporation"
        ),
        towers=tenant3_towers,
        authorisation=TenantAuthorisation(
            identity_provider_id="idp-4",
            identity_provider_name="Microsoft",
            owners=[
                TenantOwner(
                    id="to-3",
                    user_id="owner-3",
                    name="John Smith",
                    email="john.smith@microsoft.com",
                    status=OwnerStatus.ACTIVE,
                    assigned_at=now
                )
            ]
        ),
        policies=[],
        branding=TenantBranding(primary_color="#0078D4", secondary_color="#50E6FF"),
        billing=TenantBilling(payment_method="Credit Card", invoicing_email="billing@microsoft.com"),
        created_at=now,
        updated_at=now,
        provisioned_at=now
    )
    _store["tenants"][tenant3.id] = tenant3
    
    # Provisioning tenant
    tenant4_id = str(uuid.uuid4())
    tenant4 = Tenant(
        id=tenant4_id,
        status=TenantStatus.PROVISIONING,
        profile=TenantProfile(
            tenant_id=tenant4_id,
            tenant_name="Google",
            region="us-central-1",
            industry="Technology",
            headcount_range="10,001+",
            organization_name="Google LLC"
        ),
        towers=[
            TenantTowerConfig(
                tower_id=t.id,
                tower_key=t.tower_key,
                tower_name=t.name,
                enabled=True,
                provisioning_status=ProvisioningStatus.PENDING if i > 2 else ProvisioningStatus.SUCCESS,
                configuration={},
                entitlements={}
            ) for i, t in enumerate(towers_list[:6])
        ],
        authorisation=TenantAuthorisation(
            identity_provider_id="idp-5",
            identity_provider_name="Google",
            owners=[
                TenantOwner(
                    id="to-4",
                    user_id="owner-4",
                    name="Emma Wilson",
                    email="emma.wilson@google.com",
                    status=OwnerStatus.ACTIVE,
                    assigned_at=now
                )
            ]
        ),
        policies=[],
        branding=TenantBranding(primary_color="#4285F4", secondary_color="#34A853"),
        billing=TenantBilling(payment_method="Invoice"),
        created_at=now,
        updated_at=now
    )
    _store["tenants"][tenant4.id] = tenant4


# Initialize seed data
_seed()


# ============ Service Functions ============

def get_tenant_metrics() -> TenantMetrics:
    """Get aggregate tenant metrics."""
    tenants = list(_store["tenants"].values())
    return TenantMetrics(
        total=len(tenants),
        active=sum(1 for t in tenants if t.status == TenantStatus.ACTIVE),
        ready_for_activation=sum(1 for t in tenants if t.status == TenantStatus.READY_FOR_ACTIVATION),
        drafting=sum(1 for t in tenants if t.status == TenantStatus.DRAFTING),
        provisioning=sum(1 for t in tenants if t.status == TenantStatus.PROVISIONING),
        suspended=sum(1 for t in tenants if t.status == TenantStatus.SUSPENDED)
    )


def list_tenants(
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    status: Optional[TenantStatus] = None
) -> TenantListResponse:
    """List tenants with pagination and filtering."""
    tenants = list(_store["tenants"].values())
    
    # Filter by status
    if status:
        tenants = [t for t in tenants if t.status == status]
    
    # Filter by search
    if search:
        search_lower = search.lower()
        tenants = [
            t for t in tenants
            if search_lower in (t.profile.tenant_name or "").lower()
            or search_lower in (t.profile.organization_name or "").lower()
        ]
    
    total = len(tenants)
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    tenants = tenants[start:end]
    
    items = [
        TenantListItem(
            id=t.id,
            tenant_name=t.profile.tenant_name or "Unnamed",
            organization_name=t.profile.organization_name,
            status=t.status,
            owners=[o.name for o in t.authorisation.owners]
        ) for t in tenants
    ]
    
    return TenantListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size
    )


def get_tenant(tenant_id: str) -> Optional[Tenant]:
    """Get tenant by ID."""
    return _store["tenants"].get(tenant_id)


def create_tenant(tenant_name: str, organization_name: Optional[str] = None) -> Tenant:
    """Create a new tenant."""
    tenant_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Initialize with all towers (disabled by default)
    towers = [
        TenantTowerConfig(
            tower_id=t.id,
            tower_key=t.tower_key,
            tower_name=t.name,
            enabled=False,
            configuration={},
            entitlements={}
        ) for t in _store["towers"].values() if t.status != TowerStatus.DEPRECATED
    ]
    
    tenant = Tenant(
        id=tenant_id,
        status=TenantStatus.DRAFTING,
        profile=TenantProfile(
            tenant_id=tenant_id,
            tenant_name=tenant_name,
            organization_name=organization_name
        ),
        towers=towers,
        authorisation=TenantAuthorisation(),
        policies=[],
        branding=TenantBranding(),
        billing=TenantBilling(),
        created_at=now,
        updated_at=now
    )
    
    _store["tenants"][tenant_id] = tenant
    return tenant


def update_tenant_profile(tenant_id: str, profile_data: dict) -> Optional[Tenant]:
    """Update tenant profile."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for key, value in profile_data.items():
        if value is not None and hasattr(tenant.profile, key):
            setattr(tenant.profile, key, value)
    
    tenant.updated_at = datetime.utcnow()
    return tenant


def update_tenant_towers(tenant_id: str, tower_updates: list) -> Optional[Tenant]:
    """Update tenant tower selections."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for update in tower_updates:
        for tower_config in tenant.towers:
            if tower_config.tower_id == update["tower_id"]:
                tower_config.enabled = update["enabled"]
                break
    
    tenant.updated_at = datetime.utcnow()
    return tenant


def update_tenant_configuration(tenant_id: str, configurations: list) -> Optional[Tenant]:
    """Update tenant tower configurations."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for config in configurations:
        for tower_config in tenant.towers:
            if tower_config.tower_id == config["tower_id"]:
                tower_config.configuration = config["configuration"]
                break
    
    tenant.updated_at = datetime.utcnow()
    return tenant


def update_tenant_entitlements(tenant_id: str, entitlements: list) -> Optional[Tenant]:
    """Update tenant entitlements."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for ent in entitlements:
        for tower_config in tenant.towers:
            if tower_config.tower_id == ent["tower_id"]:
                tower_config.entitlements = ent["entitlements"]
                break
    
    tenant.updated_at = datetime.utcnow()
    return tenant


def update_tenant_authorisation(
    tenant_id: str,
    identity_provider_id: Optional[str],
    owner_ids: list
) -> Optional[Tenant]:
    """Update tenant authorisation."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    if identity_provider_id:
        idp = _store["identity_providers"].get(identity_provider_id)
        if idp:
            tenant.authorisation.identity_provider_id = idp.id
            tenant.authorisation.identity_provider_name = idp.name
    
    # Update owners
    new_owners = []
    for owner_id in owner_ids:
        available_owner = _store["available_owners"].get(owner_id)
        if available_owner:
            new_owners.append(TenantOwner(
                id=str(uuid.uuid4()),
                user_id=available_owner.id,
                name=available_owner.name,
                email=available_owner.email,
                status=OwnerStatus.ACTIVE,
                assigned_at=datetime.utcnow()
            ))
    
    tenant.authorisation.owners = new_owners
    tenant.updated_at = datetime.utcnow()
    return tenant


def update_tenant_policies(tenant_id: str, policies: list) -> Optional[Tenant]:
    """Update tenant policies."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    new_policies = []
    for policy_data in policies:
        catalog_policy = _store["policy_catalog"].get(policy_data.get("policy_id"))
        if catalog_policy:
            new_policies.append(TenantPolicy(
                id=str(uuid.uuid4()),
                policy_id=catalog_policy.id,
                name=catalog_policy.name,
                description=catalog_policy.description,
                type=catalog_policy.type,
                value=policy_data.get("value", catalog_policy.default_value)
            ))
    
    tenant.policies = new_policies
    tenant.updated_at = datetime.utcnow()
    return tenant


def update_tenant_branding(tenant_id: str, branding_data: dict) -> Optional[Tenant]:
    """Update tenant branding."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for key, value in branding_data.items():
        if value is not None and hasattr(tenant.branding, key):
            setattr(tenant.branding, key, value)
    
    tenant.updated_at = datetime.utcnow()
    return tenant


def detect_branding(url: str) -> dict:
    """Simulate brand detection from URL."""
    # Simulated detection results
    return {
        "detected_primary_color": "#C8102E",
        "detected_secondary_color": "#1E3A5F",
        "detected_logo": "/detected-logos/detected-logo.png"
    }


def update_tenant_billing(tenant_id: str, billing_data: dict) -> Optional[Tenant]:
    """Update tenant billing."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for key, value in billing_data.items():
        if value is not None and hasattr(tenant.billing, key):
            setattr(tenant.billing, key, value)
    
    tenant.updated_at = datetime.utcnow()
    return tenant


def get_config_summary(tenant_id: str) -> Optional[ConfigSummary]:
    """Get configuration summary for tenant."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    enabled_towers = [t for t in tenant.towers if t.enabled]
    has_owner = len(tenant.authorisation.owners) > 0
    has_idp = tenant.authorisation.identity_provider_id is not None
    has_branding = tenant.branding.primary_color is not None
    has_billing = tenant.billing.payment_method is not None
    
    items = [
        ConfigSummaryItem(
            section="Profile",
            description=f"{tenant.profile.tenant_name} · {tenant.profile.industry or 'No industry'} · {tenant.profile.headcount_range or 'No headcount'}",
            completed=bool(tenant.profile.tenant_name and tenant.profile.industry),
            link="/tenants/{id}/profile"
        ),
        ConfigSummaryItem(
            section="Towers",
            description=f"{len(enabled_towers)} towers enabled",
            completed=len(enabled_towers) > 0,
            link="/tenants/{id}/towers"
        ),
        ConfigSummaryItem(
            section="Entitlements",
            description="Limits set per tower",
            completed=True,  # Optional step
            link="/tenants/{id}/entitlements"
        ),
        ConfigSummaryItem(
            section="Authorisations",
            description=f"{len(tenant.authorisation.owners)} owners · {tenant.authorisation.identity_provider_name or 'No IdP'}" if has_owner else "No tenant owner assigned. At least one owner is required to provision.",
            completed=has_owner and has_idp,
            link="/tenants/{id}/authorisations"
        ),
        ConfigSummaryItem(
            section="Global Policy",
            description=f"{len(tenant.policies)} policies bound",
            completed=True,  # Optional step
            link="/tenants/{id}/policies"
        ),
        ConfigSummaryItem(
            section="Branding",
            description="Logo and colours configured" if has_branding else "Not configured",
            completed=True,  # Optional step
            link="/tenants/{id}/branding"
        ),
        ConfigSummaryItem(
            section="Billing",
            description="Payment method and invoicing details configured." if has_billing else "Not configured",
            completed=True,  # Optional step
            link="/tenants/{id}/billing"
        )
    ]
    
    missing_items = [item.section for item in items if not item.completed]
    all_complete = len(missing_items) == 0
    
    return ConfigSummary(
        items=items,
        all_complete=all_complete,
        missing_items=missing_items
    )


def provision_tenant(tenant_id: str) -> Optional[Tenant]:
    """Submit provisioning request for tenant."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    # Check requirements
    if not tenant.authorisation.owners:
        return None
    
    # Update status
    tenant.status = TenantStatus.PROVISIONING
    tenant.updated_at = datetime.utcnow()
    
    # Set all enabled towers to pending
    for tower in tenant.towers:
        if tower.enabled:
            tower.provisioning_status = ProvisioningStatus.PENDING
    
    return tenant


def activate_tenant(tenant_id: str) -> Optional[Tenant]:
    """Activate tenant after provisioning."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    # Check all towers are provisioned
    enabled_towers = [t for t in tenant.towers if t.enabled]
    all_ready = all(t.provisioning_status == ProvisioningStatus.SUCCESS for t in enabled_towers)
    
    if not all_ready:
        return None
    
    tenant.status = TenantStatus.ACTIVE
    tenant.activated_at = datetime.utcnow()
    tenant.updated_at = datetime.utcnow()
    
    return tenant


def simulate_provisioning(tenant_id: str) -> Optional[Tenant]:
    """Simulate provisioning completion (for demo)."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for tower in tenant.towers:
        if tower.enabled and tower.provisioning_status == ProvisioningStatus.PENDING:
            tower.provisioning_status = ProvisioningStatus.SUCCESS
    
    # Check if all done
    enabled_towers = [t for t in tenant.towers if t.enabled]
    all_ready = all(t.provisioning_status == ProvisioningStatus.SUCCESS for t in enabled_towers)
    
    if all_ready:
        tenant.status = TenantStatus.READY_FOR_ACTIVATION
        tenant.provisioned_at = datetime.utcnow()
    
    tenant.updated_at = datetime.utcnow()
    return tenant


def rerun_tower_provisioning(tenant_id: str, tower_id: str) -> Optional[Tenant]:
    """Re-run provisioning for a failed tower."""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for tower in tenant.towers:
        if tower.tower_id == tower_id:
            tower.provisioning_status = ProvisioningStatus.SUCCESS
            tower.provisioning_error = None
            break
    
    tenant.updated_at = datetime.utcnow()
    return tenant


# ============ Tower Functions ============

def list_towers(search: Optional[str] = None) -> list[Tower]:
    """List all towers."""
    towers = list(_store["towers"].values())
    
    if search:
        search_lower = search.lower()
        towers = [
            t for t in towers
            if search_lower in t.name.lower()
            or search_lower in t.tower_key.lower()
        ]
    
    return towers


def get_tower(tower_id: str) -> Optional[TowerDetail]:
    """Get tower details including versions."""
    tower = _store["towers"].get(tower_id)
    if not tower:
        return None
    
    versions = _store["tower_versions"].get(tower_id, [])
    
    return TowerDetail(
        **tower.model_dump(),
        versions=versions
    )


# ============ Policy Functions ============

def list_policy_catalog(search: Optional[str] = None) -> list[PolicyCatalogItem]:
    """List policy catalog items."""
    policies = list(_store["policy_catalog"].values())
    
    if search:
        search_lower = search.lower()
        policies = [
            p for p in policies
            if search_lower in p.name.lower()
            or search_lower in p.description.lower()
        ]
    
    return policies


def get_policy(policy_id: str) -> Optional[PolicyCatalogItem]:
    """Get policy by ID."""
    return _store["policy_catalog"].get(policy_id)


# ============ Auth Functions ============

def list_identity_providers() -> list[IdentityProvider]:
    """List available identity providers."""
    return list(_store["identity_providers"].values())


def list_available_owners() -> list[AvailableOwner]:
    """List available owners."""
    return list(_store["available_owners"].values())
