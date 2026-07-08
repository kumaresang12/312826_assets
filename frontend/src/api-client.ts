import type { 
  ServiceListParams, ServiceListResponse, ServiceRequest, ServiceResponse,
  MilestoneListParams, MilestoneListResponse, MilestoneRequest, MilestoneResponse,
  DeploymentListParams, DeploymentListResponse, DeploymentRequest, DeploymentResponse,
  DashboardStatsResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_services(params: ServiceListParams = {}): Promise<ServiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/services?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_service(data: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_service(id: string): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_service(id: string, data: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_service(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_milestones(params: MilestoneListParams = {}): Promise<MilestoneListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/milestones?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_milestone(data: MilestoneRequest): Promise<MilestoneResponse> {
  const res = await fetch(`${BASE}/api/v1/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_milestone(id: string): Promise<MilestoneResponse> {
  const res = await fetch(`${BASE}/api/v1/milestones/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_milestone(id: string, data: MilestoneRequest): Promise<MilestoneResponse> {
  const res = await fetch(`${BASE}/api/v1/milestones/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_milestone(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/milestones/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_deployments(params: DeploymentListParams = {}): Promise<DeploymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/deployments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_deployment(data: DeploymentRequest): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_deployment(id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_deployment(id: string, data: DeploymentRequest): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}