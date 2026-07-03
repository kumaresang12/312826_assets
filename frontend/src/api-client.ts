export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  PhaseResponse,
  PhaseRequest,
  ComponentResponse,
  ComponentRequest,
  ComponentListParams,
  ComponentListResponse,
  TeamMemberResponse,
  TeamMemberRequest,
  DashboardStatsResponse,
  PhaseStatus,
  TeamRole,
  TeamStatus
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_phases(status?: PhaseStatus): Promise<PhaseResponse[]> {
  const q = new URLSearchParams();
  if (status) q.set('status', status);
  const res = await fetch(`${BASE}/api/v1/phases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_phase(data: PhaseRequest): Promise<PhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/phases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_phase(id: string): Promise<PhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/phases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_phase(id: string, data: PhaseRequest): Promise<PhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/phases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_phase(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/phases/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(data: ComponentRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_component(id: string): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_component(id: string, data: ComponentRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_team_members(role?: TeamRole, status?: TeamStatus): Promise<TeamMemberResponse[]> {
  const q = new URLSearchParams();
  if (role) q.set('role', role);
  if (status) q.set('status', status);
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_team_member(data: TeamMemberRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_team_member(id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_team_member(id: string, data: TeamMemberRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_team_member(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}