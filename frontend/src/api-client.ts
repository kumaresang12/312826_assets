import type {
  ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceListResponse,
  DeploymentResponse, DeploymentCreate, DeploymentListParams, DeploymentListResponse,
  HealthCheckResponse, HealthCheckCreate, HealthCheckListParams, HealthCheckListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_services(params: ServiceListParams = {}): Promise<ServiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/services?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_service(data: ServiceCreate): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_service(service_id: string): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${service_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_service(service_id: string, data: ServiceUpdate): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${service_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_service(service_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/services/${service_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_deployments(params: DeploymentListParams = {}): Promise<DeploymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/deployments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_deployment(data: DeploymentCreate): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_deployment(deployment_id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${deployment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function rollback_deployment(deployment_id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${deployment_id}/rollback`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function promote_deployment(deployment_id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${deployment_id}/promote`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_health_checks(params: HealthCheckListParams = {}): Promise<HealthCheckListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/health-checks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_health_check(data: HealthCheckCreate): Promise<HealthCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/health-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_health_check(health_check_id: string): Promise<HealthCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/health-checks/${health_check_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_health_check(health_check_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/health-checks/${health_check_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}