// TypeScript interfaces based on OpenAPI schemas

export type TenantStatus =
  | "drafting"
  | "provisioning"
  | "ready_for_activation"
  | "active"
  | "suspended"
  | "provisioning_failed";

export type HeadcountRange =
  | "1-50"
  | "51-200"
  | "201-500"
  | "501-1000"
  | "1001-5000"
  | "5001-10000"
  | "10001+";

export type OwnerRole = "primary" | "secondary";

export type SortBy = "name" | "organisation" | "status" | "created_at" | "updated_at";

export type SortOrder = "asc" | "desc";

export interface TenantOwnerResponse {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  role: OwnerRole;
  created_at: string;
}

export interface TenantResponse {
  id: string;
  name: string;
  organisation: string;
  region: string;
  industry: string | null;
  headcount_range: string | null;
  mission: string | null;
  status: TenantStatus;
  owners: TenantOwnerResponse[];
  created_at: string;
  updated_at: string;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TenantListResponse {
  items: TenantResponse[];
  pagination: PaginationMeta;
}

export interface TenantMetricsResponse {
  total: number;
  active: number;
  ready_for_activation: number;
  drafting: number;
  provisioning: number;
  suspended: number;
  provisioning_failed: number;
}

export interface TenantCreateRequest {
  name: string;
  organisation: string;
  region?: string;
  industry?: string;
  headcount_range?: HeadcountRange;
  mission?: string;
}

export interface TenantUpdateRequest {
  name?: string;
  organisation?: string;
  region?: string;
  industry?: string;
  headcount_range?: HeadcountRange;
  mission?: string;
  status?: TenantStatus;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ListTenantsParams {
  search?: string;
  status?: TenantStatus;
  sort_by?: SortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface IndustryResponse {
  code: string;
  name: string;
}

export interface RegionResponse {
  code: string;
  name: string;
  cloud_provider: string;
}

export interface HeadcountRangeResponse {
  code: string;
  label: string;
  min_value: number;
  max_value: number | null;
}

export type TowerStatus = "active" | "deprecated";

export type ProvisioningStatus = "not_started" | "pending" | "in_progress" | "success" | "failed";

export interface TowerResponse {
  id: string;
  name: string;
  description: string | null;
  status: TowerStatus;
  current_version: string;
  schema_version: string;
  updated_at: string;
}

export interface TenantTowerResponse {
  id: string;
  tenant_id: string;
  tower_id: string;
  tower_name: string;
  tower_description: string | null;
  enabled: boolean;
  provisioning_status: ProvisioningStatus;
  error_message: string | null;
  contact_email: string | null;
  provisioned_at: string | null;
  is_core: boolean;
  created_at: string;
  updated_at: string;
}

export interface TenantTowerUpdateItem {
  tower_id: string;
  enabled: boolean;
}

export interface TenantTowersUpdateRequest {
  towers: TenantTowerUpdateItem[];
}

export interface TowerDetailResponse {
  id: string;
  name: string;
  description: string | null;
  status: TowerStatus;
  current_version: string;
  schema_version: string;
  config_fields_count: number;
  entitlement_fields_count: number;
  is_core: boolean;
  created_at: string;
  updated_at: string;
}

export interface TowerVersionResponse {
  id: string;
  tower_id: string;
  version: string;
  status: TowerStatus;
  registered_at: string;
  tenant_count: number;
}

export interface ListTowersParams {
  search?: string;
  status?: TowerStatus;
}
