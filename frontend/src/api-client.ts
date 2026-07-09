import type { 
  MigrationPhaseRequest, 
  MigrationPhaseResponse, 
  MigrationPhaseListParams, 
  MigrationPhaseListResponse,
  ServiceRequest,
  ServiceResponse,
  ServiceListParams,
  ServiceListResponse,
  DeploymentRequest,
  DeploymentResponse,
  DeploymentListParams,
  DeploymentListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_phases(params: MigrationPhaseListParams = {}): Promise<MigrationPhaseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migration-phases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_migration_phase(data: MigrationPhaseRequest): Promise<MigrationPhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-phases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_phase(id: string): Promise<MigrationPhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-phases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_migration_phase(id: string, data: MigrationPhaseRequest): Promise<MigrationPhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-phases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_migration_phase(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migration-phases/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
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
    body: JSON.stringify(data),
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_service(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_deployments(params: DeploymentListParams = {}): Promise<DeploymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/deployments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_deployment(data: DeploymentRequest): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_deployment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/deployments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}