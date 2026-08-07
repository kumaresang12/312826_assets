import type { LeadResponse, LeadCreate, LeadUpdate, LeadListParams, LeadListResponse, SalesRepResponse, SalesRepCreate, SalesRepUpdate, SalesRepListParams, SalesRepListResponse, FollowUpTaskResponse, FollowUpTaskCreate, FollowUpTaskUpdate, FollowUpTaskListParams, FollowUpTaskListResponse, DashboardSummary, ReassignRequest, CompleteTaskRequest } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_leads(params: LeadListParams = {}): Promise<LeadListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/leads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_lead(lead_id: string): Promise<LeadResponse> {
  const res = await fetch(`${API_BASE}/leads/${lead_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_lead(data: LeadCreate): Promise<LeadResponse> {
  const res = await fetch(`${API_BASE}/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_lead(lead_id: string, data: LeadUpdate): Promise<LeadResponse> {
  const res = await fetch(`${API_BASE}/leads/${lead_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_lead(lead_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/leads/${lead_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function reassign_lead(lead_id: string, data: ReassignRequest): Promise<LeadResponse> {
  const res = await fetch(`${API_BASE}/leads/${lead_id}/reassign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_sales_reps(params: SalesRepListParams = {}): Promise<SalesRepListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/sales-reps?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sales_rep(sales_rep_id: string): Promise<SalesRepResponse> {
  const res = await fetch(`${API_BASE}/sales-reps/${sales_rep_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_sales_rep(data: SalesRepCreate): Promise<SalesRepResponse> {
  const res = await fetch(`${API_BASE}/sales-reps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_sales_rep(sales_rep_id: string, data: SalesRepUpdate): Promise<SalesRepResponse> {
  const res = await fetch(`${API_BASE}/sales-reps/${sales_rep_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_sales_rep(sales_rep_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/sales-reps/${sales_rep_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_follow_up_tasks(params: FollowUpTaskListParams = {}): Promise<FollowUpTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/follow-up-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_follow_up_task(task_id: string): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${API_BASE}/follow-up-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_follow_up_task(data: FollowUpTaskCreate): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${API_BASE}/follow-up-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_follow_up_task(task_id: string, data: FollowUpTaskUpdate): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${API_BASE}/follow-up-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_follow_up_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/follow-up-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_follow_up_task(task_id: string, data?: CompleteTaskRequest): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${API_BASE}/follow-up-tasks/${task_id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}