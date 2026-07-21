/**
 * API client for Tenant Management System
 */
import type {
  Tenant,
  TenantCreate,
  TenantProfileUpdate,
  TenantTowerUpdate,
  TowerConfigurationUpdate,
  TowerEntitlementUpdate,
  TenantAuthorisationUpdate,
  TenantPoliciesUpdate,
  TenantBrandingUpdate,
  TenantBillingUpdate,
  TenantMetrics,
  TenantListResponse,
  Tower,
  TowerDetail,
  PolicyCatalogItem,
  IdentityProvider,
  AvailableOwner,
  ConfigSummary,
  BrandingDetection,
  ProvisioningStatusResponse,
  TenantStatus,
  TenantAuthorisation,
  TenantBranding,
  TenantBilling,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function request<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `Request failed: ${response.status}`);
  }

  return response.json();
}

// Health check
export async function healthCheck(): Promise<{ status: string; service: string }> {
  return request("/api/health");
}

// ============ Tenant Endpoints ============

export async function getTenantMetrics(): Promise<TenantMetrics> {
  return request("/api/v1/tenants/metrics");
}

export async function listTenants(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: TenantStatus;
}): Promise<TenantListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());
  if (params?.search) searchParams.set("search", params.search);
  if (params?.status) searchParams.set("status", params.status);
  
  const query = searchParams.toString();
  return request(`/api/v1/tenants${query ? `?${query}` : ""}`);
}

export async function createTenant(data: TenantCreate): Promise<Tenant> {
  return request("/api/v1/tenants", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getTenant(tenantId: string): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}`);
}

export async function updateTenantProfile(
  tenantId: string,
  data: TenantProfileUpdate
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/profile`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getTenantTowers(
  tenantId: string
): Promise<{ towers: Tenant["towers"] }> {
  return request(`/api/v1/tenants/${tenantId}/towers`);
}

export async function updateTenantTowers(
  tenantId: string,
  towers: TenantTowerUpdate[]
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/towers`, {
    method: "PUT",
    body: JSON.stringify({ towers }),
  });
}

export async function getTenantConfiguration(
  tenantId: string
): Promise<{ configurations: Array<{ tower_id: string; tower_name: string; configuration: Record<string, string> }> }> {
  return request(`/api/v1/tenants/${tenantId}/configuration`);
}

export async function updateTenantConfiguration(
  tenantId: string,
  configurations: TowerConfigurationUpdate[]
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/configuration`, {
    method: "PUT",
    body: JSON.stringify({ configurations }),
  });
}

export async function getTenantEntitlements(
  tenantId: string
): Promise<{ entitlements: Array<{ tower_id: string; tower_name: string; entitlements: Record<string, string> }> }> {
  return request(`/api/v1/tenants/${tenantId}/entitlements`);
}

export async function updateTenantEntitlements(
  tenantId: string,
  entitlements: TowerEntitlementUpdate[]
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/entitlements`, {
    method: "PUT",
    body: JSON.stringify({ entitlements }),
  });
}

export async function getTenantAuthorisations(
  tenantId: string
): Promise<TenantAuthorisation> {
  return request(`/api/v1/tenants/${tenantId}/authorisations`);
}

export async function updateTenantAuthorisations(
  tenantId: string,
  data: TenantAuthorisationUpdate
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/authorisations`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getTenantPolicies(
  tenantId: string
): Promise<{ policies: Tenant["policies"] }> {
  return request(`/api/v1/tenants/${tenantId}/policies`);
}

export async function updateTenantPolicies(
  tenantId: string,
  data: TenantPoliciesUpdate
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/policies`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getTenantBranding(
  tenantId: string
): Promise<TenantBranding> {
  return request(`/api/v1/tenants/${tenantId}/branding`);
}

export async function updateTenantBranding(
  tenantId: string,
  data: TenantBrandingUpdate
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/branding`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function detectBranding(
  tenantId: string,
  url: string
): Promise<BrandingDetection> {
  return request(`/api/v1/tenants/${tenantId}/branding/detect?url=${encodeURIComponent(url)}`, {
    method: "POST",
  });
}

export async function getTenantBilling(
  tenantId: string
): Promise<TenantBilling> {
  return request(`/api/v1/tenants/${tenantId}/billing`);
}

export async function updateTenantBilling(
  tenantId: string,
  data: TenantBillingUpdate
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/billing`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getConfigSummary(
  tenantId: string
): Promise<ConfigSummary> {
  return request(`/api/v1/tenants/${tenantId}/summary`);
}

export async function provisionTenant(tenantId: string): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/provision`, {
    method: "POST",
  });
}

export async function activateTenant(tenantId: string): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/activate`, {
    method: "POST",
  });
}

export async function simulateProvisioning(tenantId: string): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/simulate-provisioning`, {
    method: "POST",
  });
}

export async function rerunTowerProvisioning(
  tenantId: string,
  towerId: string
): Promise<Tenant> {
  return request(`/api/v1/tenants/${tenantId}/towers/${towerId}/rerun`, {
    method: "POST",
  });
}

export async function getProvisioningStatus(
  tenantId: string
): Promise<ProvisioningStatusResponse> {
  return request(`/api/v1/tenants/${tenantId}/status`);
}

// ============ Tower Registry Endpoints ============

export async function listTowers(search?: string): Promise<Tower[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return request(`/api/v1/towers${query}`);
}

export async function getTower(towerId: string): Promise<TowerDetail> {
  return request(`/api/v1/towers/${towerId}`);
}

// ============ Policy Catalog Endpoints ============

export async function listPolicyCatalog(search?: string): Promise<PolicyCatalogItem[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return request(`/api/v1/policies/catalog${query}`);
}

export async function getPolicy(policyId: string): Promise<PolicyCatalogItem> {
  return request(`/api/v1/policies/${policyId}`);
}

// ============ Identity Provider Endpoints ============

export async function listIdentityProviders(): Promise<IdentityProvider[]> {
  return request("/api/v1/identity-providers");
}

export async function listAvailableOwners(): Promise<AvailableOwner[]> {
  return request("/api/v1/available-owners");
}
