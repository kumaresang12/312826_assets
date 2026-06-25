export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
import type {
  ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceListResponse,
  MigrationEventResponse, MigrationEventCreate, MigrationEventUpdate, MigrationEventListParams, MigrationEventListResponse,
  TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberListResponse,
  DashboardSummary
} from './types';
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
export async function get_service(service_id: string): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${service_id}`);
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
export async function list_migration_events(params: MigrationEventListParams = {}): Promise<MigrationEventListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migration-events?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration_event(event_id: string): Promise<MigrationEventResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-events/${event_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_migration_event(data: MigrationEventCreate): Promise<MigrationEventResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration_event(event_id: string, data: MigrationEventUpdate): Promise<MigrationEventResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-events/${event_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration_event(event_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migration-events/${event_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function get_team_member(member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`);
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
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}