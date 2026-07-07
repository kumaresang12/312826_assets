export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  SystemListParams, 
  SystemListResponse, 
  SystemRequest, 
  SystemResponse,
  CapabilityListParams,
  CapabilityListResponse,
  CapabilityRequest,
  CapabilityResponse,
  PersonnelListParams,
  PersonnelListResponse,
  PersonnelRequest,
  PersonnelResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_systems(params: SystemListParams = {}): Promise<SystemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/systems?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_system(data: SystemRequest): Promise<SystemResponse> {
  const res = await fetch(`${BASE}/api/v1/systems`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_system(id: string): Promise<SystemResponse> {
  const res = await fetch(`${BASE}/api/v1/systems/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_system(id: string, data: SystemRequest): Promise<SystemResponse> {
  const res = await fetch(`${BASE}/api/v1/systems/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_system(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/systems/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_capabilities(params: CapabilityListParams = {}): Promise<CapabilityListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/capabilities?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_capability(data: CapabilityRequest): Promise<CapabilityResponse> {
  const res = await fetch(`${BASE}/api/v1/capabilities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_capability(id: string): Promise<CapabilityResponse> {
  const res = await fetch(`${BASE}/api/v1/capabilities/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_capability(id: string, data: CapabilityRequest): Promise<CapabilityResponse> {
  const res = await fetch(`${BASE}/api/v1/capabilities/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_capability(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/capabilities/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_personnel(params: PersonnelListParams = {}): Promise<PersonnelListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/personnel?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_personnel(data: PersonnelRequest): Promise<PersonnelResponse> {
  const res = await fetch(`${BASE}/api/v1/personnel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_personnel_member(id: string): Promise<PersonnelResponse> {
  const res = await fetch(`${BASE}/api/v1/personnel/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_personnel(id: string, data: PersonnelRequest): Promise<PersonnelResponse> {
  const res = await fetch(`${BASE}/api/v1/personnel/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_personnel(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/personnel/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}