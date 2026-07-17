// API client with fetch functions for each endpoint

import type {
  TenantListResponse,
  TenantMetricsResponse,
  TenantResponse,
  TenantCreateRequest,
  TenantUpdateRequest,
  HealthResponse,
  ListTenantsParams,
  IndustryResponse,
  RegionResponse,
  HeadcountRangeResponse,
  TenantTowerResponse,
  TenantTowersUpdateRequest,
  TowerResponse,
  TowerDetailResponse,
  TowerVersionResponse,
  ListTowersParams,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const API_BASE = `${BASE}/api/v1`;

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || error.detail || "Request failed");
  }
  return response.json();
}

export async function healthCheck(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE}/health`);
  return handleResponse<HealthResponse>(response);
}

export async function listTenants(params: ListTenantsParams = {}): Promise<TenantListResponse> {
  const searchParams = new URLSearchParams();
  
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.sort_by) searchParams.set("sort_by", params.sort_by);
  if (params.order) searchParams.set("order", params.order);
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.page_size) searchParams.set("page_size", params.page_size.toString());
  
  const queryString = searchParams.toString();
  const url = queryString ? `${API_BASE}/tenants?${queryString}` : `${API_BASE}/tenants`;
  
  const response = await fetch(url);
  return handleResponse<TenantListResponse>(response);
}

export async function getTenantMetrics(): Promise<TenantMetricsResponse> {
  const response = await fetch(`${API_BASE}/tenants/metrics`);
  return handleResponse<TenantMetricsResponse>(response);
}

export async function getTenant(tenantId: string): Promise<TenantResponse> {
  const response = await fetch(`${API_BASE}/tenants/${tenantId}`);
  return handleResponse<TenantResponse>(response);
}

export async function createTenant(data: TenantCreateRequest): Promise<TenantResponse> {
  const response = await fetch(`${API_BASE}/tenants`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  return handleResponse<TenantResponse>(response);
}

export async function updateTenant(
  tenantId: string,
  data: TenantUpdateRequest
): Promise<TenantResponse> {
  const response = await fetch(`${API_BASE}/tenants/${tenantId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  return handleResponse<TenantResponse>(response);
}

export async function deleteTenant(tenantId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/tenants/${tenantId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || error.detail || "Request failed");
  }
}

export async function listIndustries(): Promise<IndustryResponse[]> {
  const response = await fetch(`${API_BASE}/reference/industries`);
  return handleResponse<IndustryResponse[]>(response);
}

export async function listRegions(): Promise<RegionResponse[]> {
  const response = await fetch(`${API_BASE}/reference/regions`);
  return handleResponse<RegionResponse[]>(response);
}

export async function listHeadcountRanges(): Promise<HeadcountRangeResponse[]> {
  const response = await fetch(`${API_BASE}/reference/headcount-ranges`);
  return handleResponse<HeadcountRangeResponse[]>(response);
}

export async function getTenantTowers(tenantId: string): Promise<TenantTowerResponse[]> {
  const response = await fetch(`${API_BASE}/tenants/${tenantId}/towers`);
  return handleResponse<TenantTowerResponse[]>(response);
}

export async function updateTenantTowers(
  tenantId: string,
  data: TenantTowersUpdateRequest
): Promise<TenantTowerResponse[]> {
  const response = await fetch(`${API_BASE}/tenants/${tenantId}/towers`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  return handleResponse<TenantTowerResponse[]>(response);
}

export async function reprovisionTenantTower(
  tenantId: string,
  towerId: string
): Promise<TenantTowerResponse> {
  const response = await fetch(
    `${API_BASE}/tenants/${tenantId}/towers/${towerId}/re-provision`,
    {
      method: "POST",
    }
  );
  return handleResponse<TenantTowerResponse>(response);
}

export async function listTowers(params: ListTowersParams = {}): Promise<TowerResponse[]> {
  const searchParams = new URLSearchParams();
  
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  
  const queryString = searchParams.toString();
  const url = queryString ? `${API_BASE}/towers?${queryString}` : `${API_BASE}/towers`;
  
  const response = await fetch(url);
  return handleResponse<TowerResponse[]>(response);
}

export async function getTower(towerId: string): Promise<TowerDetailResponse> {
  const response = await fetch(`${API_BASE}/towers/${towerId}`);
  return handleResponse<TowerDetailResponse>(response);
}

export async function listTowerVersions(towerId: string): Promise<TowerVersionResponse[]> {
  const response = await fetch(`${API_BASE}/towers/${towerId}/versions`);
  return handleResponse<TowerVersionResponse[]>(response);
}
