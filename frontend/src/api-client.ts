import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectListResponse, QualityCheckResponse, QualityCheckCreate, QualityCheckUpdate, QualityCheckListParams, QualityCheckListResponse, SupportTicketResponse, SupportTicketCreate, SupportTicketUpdate, SupportTicketListParams, SupportTicketListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_quality_checks(params: QualityCheckListParams = {}): Promise<QualityCheckListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/quality-checks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_quality_check(check_id: string): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks/${check_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_quality_check(data: QualityCheckCreate): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_quality_check(check_id: string, data: QualityCheckUpdate): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks/${check_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_quality_check(check_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-checks/${check_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_support_tickets(params: SupportTicketListParams = {}): Promise<SupportTicketListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/support-tickets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_support_ticket(ticket_id: string): Promise<SupportTicketResponse> {
  const res = await fetch(`${BASE}/api/v1/support-tickets/${ticket_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_support_ticket(data: SupportTicketCreate): Promise<SupportTicketResponse> {
  const res = await fetch(`${BASE}/api/v1/support-tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_support_ticket(ticket_id: string, data: SupportTicketUpdate): Promise<SupportTicketResponse> {
  const res = await fetch(`${BASE}/api/v1/support-tickets/${ticket_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_support_ticket(ticket_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/support-tickets/${ticket_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}