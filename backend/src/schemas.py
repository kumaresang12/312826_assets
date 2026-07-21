"""Pydantic schemas for Tenant Management System."""
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class TenantStatus(str, Enum):
    DRAFTING = "Drafting"
    PROVISIONING = "Provisioning"
    READY_FOR_ACTIVATION = "Ready for activation"
    ACTIVE = "Active"
    SUSPENDED = "Suspended"
    PROVISIONING_FAILED = "Provisioning failed"


class TowerStatus(str, Enum):
    ACTIVE = "Active"
    DEPRECATED = "Deprecated"
    MAINTENANCE = "Maintenance"


class ProvisioningStatus(str, Enum):
    PENDING = "Pending"
    NOT_STARTED = "Not started"
    SUCCESS = "Ready"
    FAILED = "Failed"


class OwnerStatus(str, Enum):
    ACTIVE = "Active"
    PENDING = "Pending"
    INACTIVE = "Inactive"


# ============ Tower Registry ============

class TowerVersionBase(BaseModel):
    app_version: str
    schema_version: str
    registered_at: datetime
    tenant_count: int = 0


class TowerVersion(TowerVersionBase):
    id: str
    tower_id: str


class TowerBase(BaseModel):
    tower_key: str
    name: str
    description: str
    status: TowerStatus = TowerStatus.ACTIVE
    current_app_version: str
    current_schema_version: str
    last_updated: datetime
    configuration_fields: int = 0
    entitlement_fields: int = 0


class Tower(TowerBase):
    id: str
    tenant_count: int = 0


class TowerDetail(Tower):
    versions: list[TowerVersion] = []


# ============ Policy Catalog ============

class PolicyType(str, Enum):
    DROPDOWN = "dropdown"
    TOGGLE = "toggle"
    TEXT = "text"


class PolicyOption(BaseModel):
    value: str
    label: str


class PolicyCatalogItem(BaseModel):
    id: str
    name: str
    description: str
    type: PolicyType
    options: list[PolicyOption] = []
    default_value: Optional[str] = None


# ============ Tenant ============

class TenantOwner(BaseModel):
    id: str
    user_id: str
    name: str
    email: str
    status: OwnerStatus = OwnerStatus.PENDING
    assigned_at: datetime


class TenantPolicy(BaseModel):
    id: str
    policy_id: str
    name: str
    description: str
    type: PolicyType
    value: Optional[str] = None


class TenantTowerConfig(BaseModel):
    tower_id: str
    tower_key: str
    tower_name: str
    enabled: bool = False
    provisioning_status: Optional[ProvisioningStatus] = None
    provisioning_error: Optional[str] = None
    configuration: dict = {}
    entitlements: dict = {}


class TenantProfile(BaseModel):
    tenant_id: Optional[str] = None
    tenant_name: Optional[str] = None
    region: Optional[str] = None
    industry: Optional[str] = None
    headcount_range: Optional[str] = None
    mission: Optional[str] = None
    organization_name: Optional[str] = None


class TenantBranding(BaseModel):
    website_url: Optional[str] = None
    logo_url: Optional[str] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None
    detected_logo: Optional[str] = None
    detected_primary_color: Optional[str] = None
    detected_secondary_color: Optional[str] = None


class TenantBilling(BaseModel):
    payment_method: Optional[str] = None
    invoicing_email: Optional[str] = None
    billing_address: Optional[str] = None


class TenantAuthorisation(BaseModel):
    identity_provider_id: Optional[str] = None
    identity_provider_name: Optional[str] = None
    owners: list[TenantOwner] = []


class Tenant(BaseModel):
    id: str
    status: TenantStatus = TenantStatus.DRAFTING
    profile: TenantProfile = Field(default_factory=TenantProfile)
    towers: list[TenantTowerConfig] = []
    authorisation: TenantAuthorisation = Field(default_factory=TenantAuthorisation)
    policies: list[TenantPolicy] = []
    branding: TenantBranding = Field(default_factory=TenantBranding)
    billing: TenantBilling = Field(default_factory=TenantBilling)
    created_at: datetime
    updated_at: datetime
    created_by: str = "admin"
    provisioned_at: Optional[datetime] = None
    activated_at: Optional[datetime] = None


# ============ Request/Response Models ============

class TenantCreate(BaseModel):
    tenant_name: str
    organization_name: Optional[str] = None


class TenantProfileUpdate(BaseModel):
    tenant_name: Optional[str] = None
    region: Optional[str] = None
    industry: Optional[str] = None
    headcount_range: Optional[str] = None
    mission: Optional[str] = None
    organization_name: Optional[str] = None


class TenantTowerUpdate(BaseModel):
    tower_id: str
    enabled: bool


class TenantTowersUpdate(BaseModel):
    towers: list[TenantTowerUpdate]


class TowerConfigurationUpdate(BaseModel):
    tower_id: str
    configuration: dict


class TowerEntitlementUpdate(BaseModel):
    tower_id: str
    entitlements: dict


class TenantConfigurationUpdate(BaseModel):
    configurations: list[TowerConfigurationUpdate]


class TenantEntitlementsUpdate(BaseModel):
    entitlements: list[TowerEntitlementUpdate]


class TenantAuthorisationUpdate(BaseModel):
    identity_provider_id: Optional[str] = None
    owner_ids: list[str] = []


class TenantPoliciesUpdate(BaseModel):
    policies: list[dict]


class TenantBrandingUpdate(BaseModel):
    website_url: Optional[str] = None
    logo_url: Optional[str] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None


class TenantBillingUpdate(BaseModel):
    payment_method: Optional[str] = None
    invoicing_email: Optional[str] = None
    billing_address: Optional[str] = None


class TenantMetrics(BaseModel):
    total: int
    active: int
    ready_for_activation: int
    drafting: int
    provisioning: int
    suspended: int


class TenantListItem(BaseModel):
    id: str
    tenant_name: str
    organization_name: Optional[str]
    status: TenantStatus
    owners: list[str]


class TenantListResponse(BaseModel):
    items: list[TenantListItem]
    total: int
    page: int
    page_size: int


class IdentityProvider(BaseModel):
    id: str
    name: str


class AvailableOwner(BaseModel):
    id: str
    name: str
    email: str


class ConfigSummaryItem(BaseModel):
    section: str
    description: str
    completed: bool
    link: Optional[str] = None


class ConfigSummary(BaseModel):
    items: list[ConfigSummaryItem]
    all_complete: bool
    missing_items: list[str] = []
