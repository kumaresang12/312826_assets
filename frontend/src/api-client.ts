import type {
  RouteResponse, RouteCreate, RouteUpdate, RouteListParams, RouteListResponse, RouteStats,
  TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberListResponse, TeamStats,
  IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, IncidentListResponse,
  DashboardSummary
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_routes(params: RouteListParams = {}): Promise<RouteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/routes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_route(data: RouteCreate): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_route(route_id: string): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_route(route_id: string, data: RouteUpdate): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_route(route_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_route_stats(): Promise<RouteStats> {
  const res = await fetch(`${BASE}/api/v1/routes/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_team_member(data: TeamMemberCreate): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_member(member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_team_member(member_id: string, data: TeamMemberUpdate): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_team_member(member_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_team_stats(): Promise<TeamStats> {
  const res = await fetch(`${BASE}/api/v1/team-members/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_incident(data: IncidentCreate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_incident(incident_id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_incident(incident_id: string, data: IncidentUpdate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_incident(incident_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}