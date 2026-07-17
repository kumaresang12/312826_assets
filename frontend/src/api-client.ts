import type {
  TenantListResponse,
  TenantStatisticsResponse,
  TenantResponse,
  TenantCreateRequest,
  TenantStatus,
  TenantProfileUpdateRequest,
  RegionsResponse,
  IndustriesResponse,
  HeadcountRangesResponse,
  TenantTowersResponse,
  AvailableTowersResponse,
  TenantConfigurationUpdateRequest,
  TenantEntitlementsUpdateRequest,
  TenantAuthorisationsResponse,
  TenantAuthorisationsUpdateRequest,
  IdentityProvidersResponse,
  TenantOwnerResponse,
  TenantOwnerCreateRequest,
  UserSearchResponse,
  TenantSummaryResponse,
  ValidationResponse,
  ProvisioningResponse,
  ProvisioningStatusResponse,
} from './types';

const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, '');

const API_BASE = `${BASE}/api/v1`;

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.detail || error.message || 'Request failed');
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

export async function health_check(): Promise<{ status: string }> {
  return request(`${API_BASE}/health`);
}

export async function list_tenants(params?: {
  search?: string;
  status?: TenantStatus;
  sort_by?: 'tenant_name' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}): Promise<TenantListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.order) searchParams.set('order', params.order);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
  const query = searchParams.toString();
  return request(`${API_BASE}/tenants${query ? `?${query}` : ''}`);
}

export async function create_tenant(data: TenantCreateRequest): Promise<TenantResponse> {
  return request(`${API_BASE}/tenants`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function get_tenant_statistics(): Promise<TenantStatisticsResponse> {
  return request(`${API_BASE}/tenants/statistics`);
}

export async function get_tenant(tenant_id: string): Promise<TenantResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}`);
}

export async function delete_tenant(tenant_id: string): Promise<void> {
  return request(`${API_BASE}/tenants/${tenant_id}`, {
    method: 'DELETE',
  });
}

export async function update_tenant_profile(
  tenant_id: string,
  data: TenantProfileUpdateRequest
): Promise<TenantResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/profile`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function list_regions(): Promise<RegionsResponse> {
  return request(`${API_BASE}/regions`);
}

export async function list_industries(): Promise<IndustriesResponse> {
  return request(`${API_BASE}/industries`);
}

export async function list_headcount_ranges(): Promise<HeadcountRangesResponse> {
  return request(`${API_BASE}/headcount-ranges`);
}

export async function get_tenant_towers(tenant_id: string): Promise<TenantTowersResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/towers`);
}

export async function list_available_towers(): Promise<AvailableTowersResponse> {
  return request(`${API_BASE}/towers`);
}

export async function update_tenant_configuration(
  tenant_id: string,
  data: TenantConfigurationUpdateRequest
): Promise<TenantTowersResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/configuration`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function update_tenant_entitlements(
  tenant_id: string,
  data: TenantEntitlementsUpdateRequest
): Promise<TenantTowersResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/entitlements`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function get_tenant_authorisations(
  tenant_id: string
): Promise<TenantAuthorisationsResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/authorisations`);
}

export async function update_tenant_authorisations(
  tenant_id: string,
  data: TenantAuthorisationsUpdateRequest
): Promise<TenantAuthorisationsResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/authorisations`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function list_identity_providers(): Promise<IdentityProvidersResponse> {
  return request(`${API_BASE}/identity-providers`);
}

export async function add_tenant_owner(
  tenant_id: string,
  data: TenantOwnerCreateRequest
): Promise<TenantOwnerResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/owners`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function remove_tenant_owner(
  tenant_id: string,
  owner_id: string
): Promise<void> {
  return request(`${API_BASE}/tenants/${tenant_id}/owners/${owner_id}`, {
    method: 'DELETE',
  });
}

export async function search_users(query: string): Promise<UserSearchResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set('query', query);
  return request(`${API_BASE}/users/search?${searchParams.toString()}`);
}

export async function get_tenant_summary(tenant_id: string): Promise<TenantSummaryResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/summary`);
}

export async function validate_tenant_provisioning(tenant_id: string): Promise<ValidationResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/validate`);
}

export async function provision_tenant(tenant_id: string): Promise<ProvisioningResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/provision`, {
    method: 'POST',
  });
}

export async function get_tenant_provisioning_status(tenant_id: string): Promise<ProvisioningStatusResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/status`);
}

export async function activate_tenant(tenant_id: string): Promise<TenantResponse> {
  return request(`${API_BASE}/tenants/${tenant_id}/activate`, {
    method: 'POST',
  });
}