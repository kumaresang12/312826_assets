import type {
  ServiceResponse, ServiceRequest, ServiceListParams, ServiceListResponse,
  ParallelRunResponse, ParallelRunRequest, ParallelRunListParams, ParallelRunListResponse,
  DefectResponse, DefectRequest, DefectListParams, DefectListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_services(params: ServiceListParams = {}): Promise<ServiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/services?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_service(data: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${API_BASE}/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_service(id: string): Promise<ServiceResponse> {
  const res = await fetch(`${API_BASE}/services/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_service(id: string, data: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${API_BASE}/services/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_service(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/services/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_parallel_runs(params: ParallelRunListParams = {}): Promise<ParallelRunListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/parallel-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_parallel_run(data: ParallelRunRequest): Promise<ParallelRunResponse> {
  const res = await fetch(`${API_BASE}/parallel-runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_parallel_run(id: string): Promise<ParallelRunResponse> {
  const res = await fetch(`${API_BASE}/parallel-runs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_parallel_run(id: string, data: ParallelRunRequest): Promise<ParallelRunResponse> {
  const res = await fetch(`${API_BASE}/parallel-runs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_defect(data: DefectRequest): Promise<DefectResponse> {
  const res = await fetch(`${API_BASE}/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_defect(id: string): Promise<DefectResponse> {
  const res = await fetch(`${API_BASE}/defects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_defect(id: string, data: DefectRequest): Promise<DefectResponse> {
  const res = await fetch(`${API_BASE}/defects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}