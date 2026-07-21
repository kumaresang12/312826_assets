/**
 * TypeScript types for Tenant Management System
 */

export type TenantStatus = 
  | "Drafting"
  | "Provisioning"
  | "Ready for activation"
  | "Active"
  | "Suspended"
  | "Provisioning failed";

export type TowerStatus = "Active" | "Deprecated" | "Maintenance";

export type ProvisioningStatus = "Pending" | "Not started" | "Ready" | "Failed";

export type OwnerStatus = "Active" | "Pending" | "Inactive";

export type PolicyType = "dropdown" | "toggle" | "text";

// Tower Registry
export interface TowerVersion {
  id: string;
  tower_id: string;
  app_version: string;
  schema_version: string;
  registered_at: string;
  tenant_count: number;
}

export interface Tower {
  id: string;
  tower_key: string;
  name: string;
  description: string;
  status: TowerStatus;
  current_app_version: string;
  current_schema_version: string;
  last_updated: string;
  configuration_fields: number;
  entitlement_fields: number;
  tenant_count: number;
}

export interface TowerDetail extends Tower {
  versions: TowerVersion[];
}

// Policy Catalog
export interface PolicyOption {
  value: string;
  label: string;
}

export interface PolicyCatalogItem {
  id: string;
  name: string;
  description: string;
  type: PolicyType;
  options: PolicyOption[];
  default_value: string | null;
}

// Tenant
export interface TenantOwner {
  id: string;
  user_id: string;
  name: string;
  email: string;
  status: OwnerStatus;
  assigned_at: string;
}

export interface TenantPolicy {
  id: string;
  policy_id: string;
  name: string;
  description: string;
  type: PolicyType;
  value: string | null;
}

export interface TenantTowerConfig {
  tower_id: string;
  tower_key: string;
  tower_name: string;
  enabled: boolean;
  provisioning_status: ProvisioningStatus | null;
  provisioning_error: string | null;
  configuration: Record<string, string>;
  entitlements: Record<string, string>;
}

export interface TenantProfile {
  tenant_id: string | null;
  tenant_name: string | null;
  region: string | null;
  industry: string | null;
  headcount_range: string | null;
  mission: string | null;
  organization_name: string | null;
}

export interface TenantBranding {
  website_url: string | null;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  detected_logo: string | null;
  detected_primary_color: string | null;
  detected_secondary_color: string | null;
}

export interface TenantBilling {
  payment_method: string | null;
  invoicing_email: string | null;
  billing_address: string | null;
}

export interface TenantAuthorisation {
  identity_provider_id: string | null;
  identity_provider_name: string | null;
  owners: TenantOwner[];
}

export interface Tenant {
  id: string;
  status: TenantStatus;
  profile: TenantProfile;
  towers: TenantTowerConfig[];
  authorisation: TenantAuthorisation;
  policies: TenantPolicy[];
  branding: TenantBranding;
  billing: TenantBilling;
  created_at: string;
  updated_at: string;
  created_by: string;
  provisioned_at: string | null;
  activated_at: string | null;
}

// Request/Response types
export interface TenantCreate {
  tenant_name: string;
  organization_name?: string;
}

export interface TenantProfileUpdate {
  tenant_name?: string;
  region?: string;
  industry?: string;
  headcount_range?: string;
  mission?: string;
  organization_name?: string;
}

export interface TenantTowerUpdate {
  tower_id: string;
  enabled: boolean;
}

export interface TowerConfigurationUpdate {
  tower_id: string;
  configuration: Record<string, string>;
}

export interface TowerEntitlementUpdate {
  tower_id: string;
  entitlements: Record<string, string>;
}

export interface TenantAuthorisationUpdate {
  identity_provider_id?: string;
  owner_ids: string[];
}

export interface TenantPoliciesUpdate {
  policies: Array<{ policy_id: string; value?: string }>;
}

export interface TenantBrandingUpdate {
  website_url?: string;
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
}

export interface TenantBillingUpdate {
  payment_method?: string;
  invoicing_email?: string;
  billing_address?: string;
}

export interface TenantMetrics {
  total: number;
  active: number;
  ready_for_activation: number;
  drafting: number;
  provisioning: number;
  suspended: number;
}

export interface TenantListItem {
  id: string;
  tenant_name: string;
  organization_name: string | null;
  status: TenantStatus;
  owners: string[];
}

export interface TenantListResponse {
  items: TenantListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface IdentityProvider {
  id: string;
  name: string;
}

export interface AvailableOwner {
  id: string;
  name: string;
  email: string;
}

export interface ConfigSummaryItem {
  section: string;
  description: string;
  completed: boolean;
  link: string | null;
}

export interface ConfigSummary {
  items: ConfigSummaryItem[];
  all_complete: boolean;
  missing_items: string[];
}

export interface BrandingDetection {
  detected_primary_color: string;
  detected_secondary_color: string;
  detected_logo: string;
}

export interface ProvisioningStatusResponse {
  status: TenantStatus;
  towers: Array<{
    tower_id: string;
    tower_name: string;
    enabled: boolean;
    provisioning_status: ProvisioningStatus | null;
    provisioning_error: string | null;
  }>;
}

// Wizard step type
export type WizardStep = 
  | "profile"
  | "towers"
  | "configuration"
  | "entitlements"
  | "authorisations"
  | "policies"
  | "branding"
  | "billing"
  | "finalise"
  | "activation";
