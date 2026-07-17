export type TenantStatus = 'Draft' | 'Provisioning' | 'Ready' | 'Active' | 'Suspended' | 'ProvisioningFailed';

export type HeadcountRange = '1-50' | '51-200' | '201-1000' | '1001-5000' | '5001-10000' | '10001+';

export type TowerType = 'Construct' | 'IntegrationHub' | 'EnterpriseMemory' | 'Marketplace' | 'Tools' | 'ControlTower';

export type ProvisioningStatus = 'Pending' | 'InProgress' | 'Success' | 'Failed';

export type OwnerStatus = 'Pending' | 'Active' | 'Inactive';

export type ClassificationContext = 'Internal' | 'Confidential' | 'Restricted';

export type ConfigurationStepStatusEnum = 'Completed' | 'Incomplete' | 'Error';

export interface TenantOwnerBrief {
  id: string;
  user_name: string;
}

export interface TenantListItem {
  id: string;
  tenant_name: string;
  status: TenantStatus;
  organisation_name: string | null;
  owners: TenantOwnerBrief[];
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TenantListResponse {
  items: TenantListItem[];
  pagination: PaginationMeta;
}

export interface TenantStatisticsResponse {
  total: number;
  active: number;
  ready: number;
  drafting: number;
  provisioning: number;
  suspended: number;
  provisioning_failed: number;
}

export interface TenantResponse {
  id: string;
  tenant_display_id: string | null;
  tenant_name: string;
  organisation_name: string | null;
  region: string | null;
  industry: string | null;
  headcount_range: HeadcountRange | null;
  mission: string | null;
  status: TenantStatus;
  created_at: string;
  updated_at: string;
  provisioned_at: string | null;
  activated_at: string | null;
}

export interface TenantCreateRequest {
  tenant_display_id?: string;
  tenant_name: string;
  organisation_name?: string;
  region?: string;
  industry?: string;
  headcount_range?: HeadcountRange;
  mission?: string;
}

export interface TenantOwnerResponse {
  id: string;
  user_name: string;
  email: string;
  status: OwnerStatus;
  assigned_at: string;
}

export interface TowerConfiguration {
  classification_context: ClassificationContext[] | null;
  litellm_team_id: string | null;
  litellm_team_key: string | null;
}

export interface TenantTowerConfig {
  id: string;
  tower_type: TowerType;
  enabled: boolean;
  provisioning_status: ProvisioningStatus | null;
  configuration: TowerConfiguration | null;
  entitlements: Record<string, unknown> | null;
}

export interface TenantTowersResponse {
  tenant_id: string;
  towers: TenantTowerConfig[];
}

export interface TenantOwnersListResponse {
  tenant_id: string;
  owners: TenantOwnerResponse[];
}

export interface TenantAuthorisationsResponse {
  tenant_id: string;
  identity_provider: string | null;
  owners: TenantOwnerResponse[];
}

export interface ConfigurationStepStatus {
  step: string;
  label: string;
  description: string;
  status: ConfigurationStepStatusEnum;
  action_required: boolean;
  action_link: string | null;
}

export interface TenantSummaryResponse {
  tenant_id: string;
  tenant_name: string;
  status: TenantStatus;
  steps: ConfigurationStepStatus[];
  can_provision: boolean;
  validation_errors: string[];
}

export interface ValidationError {
  field: string;
  message: string;
  step: string;
}

export interface ValidationResponse {
  is_valid: boolean;
  errors: ValidationError[];
}

export interface ProvisioningResponse {
  tenant_id: string;
  status: TenantStatus;
  message: string;
}

export interface TowerProvisioningStatus {
  tower_type: TowerType;
  status: ProvisioningStatus;
  message: string | null;
}

export interface ProvisioningStatusResponse {
  tenant_id: string;
  overall_status: ProvisioningStatus;
  towers: TowerProvisioningStatus[];
}

export interface IdentityProviderItem {
  realm: string;
  display_name: string;
}

export interface IdentityProvidersResponse {
  providers: IdentityProviderItem[];
}

export interface ConfigurationField {
  field_name: string;
  field_type: string;
  label: string;
  description: string;
  required: boolean;
  options: string[] | null;
}

export interface AvailableTowerItem {
  tower_type: TowerType;
  display_name: string;
  description: string;
  configuration_fields: ConfigurationField[];
}

export interface AvailableTowersResponse {
  towers: AvailableTowerItem[];
}

export interface UserSearchItem {
  id: string;
  user_name: string;
  email: string;
}

export interface UserSearchResponse {
  users: UserSearchItem[];
}

export interface IndustryItem {
  value: string;
  label: string;
}

export interface IndustriesResponse {
  industries: IndustryItem[];
}

export interface HeadcountRangeItem {
  value: HeadcountRange;
  label: string;
}

export interface HeadcountRangesResponse {
  ranges: HeadcountRangeItem[];
}

export interface RegionItem {
  value: string;
  label: string;
}

export interface RegionsResponse {
  regions: RegionItem[];
}

export interface TenantProfileUpdateRequest {
  tenant_display_id?: string;
  tenant_name?: string;
  organisation_name?: string;
  region?: string;
  industry?: string;
  headcount_range?: HeadcountRange;
  mission?: string;
}

export interface TowerUpdateItem {
  tower_type: TowerType;
  enabled: boolean;
}

export interface TenantTowersUpdateRequest {
  towers: TowerUpdateItem[];
}

export interface TowerConfigurationItem {
  tower_type: TowerType;
  classification_context?: ClassificationContext[];
  litellm_team_id?: string;
  litellm_team_key?: string;
}

export interface TenantConfigurationUpdateRequest {
  configurations: TowerConfigurationItem[];
}

export interface TowerEntitlementItem {
  tower_type: TowerType;
  entitlements: Record<string, unknown>;
}

export interface TenantEntitlementsUpdateRequest {
  entitlements: TowerEntitlementItem[];
}

export interface TenantAuthorisationsUpdateRequest {
  identity_provider?: string;
}

export interface TenantOwnerCreateRequest {
  user_name: string;
  email: string;
}
