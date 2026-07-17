from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime


class TenantStatus(str, Enum):
    DRAFT = "Draft"
    PROVISIONING = "Provisioning"
    READY = "Ready"
    ACTIVE = "Active"
    SUSPENDED = "Suspended"
    PROVISIONING_FAILED = "ProvisioningFailed"


class HeadcountRange(str, Enum):
    RANGE_1_50 = "1-50"
    RANGE_51_200 = "51-200"
    RANGE_201_1000 = "201-1000"
    RANGE_1001_5000 = "1001-5000"
    RANGE_5001_10000 = "5001-10000"
    RANGE_10001_PLUS = "10001+"


class TowerType(str, Enum):
    CONSTRUCT = "Construct"
    INTEGRATION_HUB = "IntegrationHub"
    ENTERPRISE_MEMORY = "EnterpriseMemory"
    MARKETPLACE = "Marketplace"
    TOOLS = "Tools"
    CONTROL_TOWER = "ControlTower"


class ProvisioningStatus(str, Enum):
    PENDING = "Pending"
    IN_PROGRESS = "InProgress"
    SUCCESS = "Success"
    FAILED = "Failed"


class OwnerStatus(str, Enum):
    PENDING = "Pending"
    ACTIVE = "Active"
    INACTIVE = "Inactive"


class ClassificationContext(str, Enum):
    INTERNAL = "Internal"
    CONFIDENTIAL = "Confidential"
    RESTRICTED = "Restricted"


class ConfigurationStepStatusEnum(str, Enum):
    COMPLETED = "Completed"
    INCOMPLETE = "Incomplete"
    ERROR = "Error"


# Request schemas
class TenantCreateRequest(BaseModel):
    tenant_display_id: Optional[str] = Field(None, max_length=50)
    tenant_name: str = Field(..., min_length=1, max_length=255)
    organisation_name: Optional[str] = Field(None, max_length=255)
    region: Optional[str] = Field(None, max_length=50)
    industry: Optional[str] = Field(None, max_length=100)
    headcount_range: Optional[HeadcountRange] = None
    mission: Optional[str] = Field(None, max_length=2000)


class TenantProfileUpdateRequest(BaseModel):
    tenant_display_id: Optional[str] = Field(None, max_length=50)
    tenant_name: Optional[str] = Field(None, min_length=1, max_length=255)
    organisation_name: Optional[str] = Field(None, max_length=255)
    region: Optional[str] = Field(None, max_length=50)
    industry: Optional[str] = Field(None, max_length=100)
    headcount_range: Optional[HeadcountRange] = None
    mission: Optional[str] = Field(None, max_length=2000)


class TowerUpdateItem(BaseModel):
    tower_type: TowerType
    enabled: bool


class TenantTowersUpdateRequest(BaseModel):
    towers: List[TowerUpdateItem]


class TowerConfigurationItem(BaseModel):
    tower_type: TowerType
    classification_context: Optional[List[ClassificationContext]] = None
    litellm_team_id: Optional[str] = Field(None, max_length=255)
    litellm_team_key: Optional[str] = Field(None, max_length=500)


class TenantConfigurationUpdateRequest(BaseModel):
    configurations: List[TowerConfigurationItem]


class TowerEntitlementItem(BaseModel):
    tower_type: TowerType
    entitlements: Dict[str, Any]


class TenantEntitlementsUpdateRequest(BaseModel):
    entitlements: List[TowerEntitlementItem]


class TenantAuthorisationsUpdateRequest(BaseModel):
    identity_provider: Optional[str] = Field(None, max_length=255)


class TenantOwnerCreateRequest(BaseModel):
    user_name: str = Field(..., max_length=255)
    email: EmailStr = Field(..., max_length=255)


# Response schemas
class TenantOwnerResponse(BaseModel):
    id: str
    user_name: str
    email: str
    status: OwnerStatus
    assigned_at: datetime


class TenantOwnerBrief(BaseModel):
    id: str
    user_name: str


class TenantListItem(BaseModel):
    id: str
    tenant_name: str
    status: TenantStatus
    organisation_name: Optional[str] = None
    owners: List[TenantOwnerBrief]


class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


class TenantListResponse(BaseModel):
    items: List[TenantListItem]
    pagination: PaginationMeta


class TenantResponse(BaseModel):
    id: str
    tenant_display_id: Optional[str] = None
    tenant_name: str
    organisation_name: Optional[str] = None
    region: Optional[str] = None
    industry: Optional[str] = None
    headcount_range: Optional[HeadcountRange] = None
    mission: Optional[str] = None
    status: TenantStatus
    created_at: datetime
    updated_at: datetime
    provisioned_at: Optional[datetime] = None
    activated_at: Optional[datetime] = None


class TenantStatisticsResponse(BaseModel):
    total: int
    active: int
    ready: int
    drafting: int
    provisioning: int
    suspended: int
    provisioning_failed: int


class TowerConfiguration(BaseModel):
    classification_context: Optional[List[ClassificationContext]] = None
    litellm_team_id: Optional[str] = None
    litellm_team_key: Optional[str] = None


class TenantTowerConfig(BaseModel):
    id: str
    tower_type: TowerType
    enabled: bool
    provisioning_status: Optional[ProvisioningStatus] = None
    configuration: Optional[TowerConfiguration] = None
    entitlements: Optional[Dict[str, Any]] = None


class TenantTowersResponse(BaseModel):
    tenant_id: str
    towers: List[TenantTowerConfig]


class TenantOwnersListResponse(BaseModel):
    tenant_id: str
    owners: List[TenantOwnerResponse]


class TenantAuthorisationsResponse(BaseModel):
    tenant_id: str
    identity_provider: Optional[str] = None
    owners: List[TenantOwnerResponse]


class ProvisioningResponse(BaseModel):
    tenant_id: str
    status: TenantStatus
    message: str


class TowerProvisioningStatus(BaseModel):
    tower_type: TowerType
    status: ProvisioningStatus
    message: Optional[str] = None


class ProvisioningStatusResponse(BaseModel):
    tenant_id: str
    overall_status: ProvisioningStatus
    towers: List[TowerProvisioningStatus]


class ConfigurationStepStatus(BaseModel):
    step: str
    label: str
    description: str
    status: ConfigurationStepStatusEnum
    action_required: bool
    action_link: Optional[str] = None


class TenantSummaryResponse(BaseModel):
    tenant_id: str
    tenant_name: str
    status: TenantStatus
    steps: List[ConfigurationStepStatus]
    can_provision: bool
    validation_errors: List[str]


class ValidationError(BaseModel):
    field: str
    message: str
    step: str


class ValidationResponse(BaseModel):
    is_valid: bool
    errors: List[ValidationError]


class IdentityProviderItem(BaseModel):
    realm: str
    display_name: str


class IdentityProvidersResponse(BaseModel):
    providers: List[IdentityProviderItem]


class ConfigurationField(BaseModel):
    field_name: str
    field_type: str
    label: str
    description: str
    required: bool
    options: Optional[List[str]] = None


class AvailableTowerItem(BaseModel):
    tower_type: TowerType
    display_name: str
    description: str
    configuration_fields: List[ConfigurationField]


class AvailableTowersResponse(BaseModel):
    towers: List[AvailableTowerItem]


class UserSearchItem(BaseModel):
    id: str
    user_name: str
    email: str


class UserSearchResponse(BaseModel):
    users: List[UserSearchItem]


class IndustryItem(BaseModel):
    value: str
    label: str


class IndustriesResponse(BaseModel):
    industries: List[IndustryItem]


class HeadcountRangeItem(BaseModel):
    value: HeadcountRange
    label: str


class HeadcountRangesResponse(BaseModel):
    ranges: List[HeadcountRangeItem]


class RegionItem(BaseModel):
    value: str
    label: str


class RegionsResponse(BaseModel):
    regions: List[RegionItem]


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[Dict[str, Any]] = None
