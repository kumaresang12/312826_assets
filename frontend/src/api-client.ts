import type { LeadResponse, LeadListResponse, LeadCreateRequest, LeadUpdateRequest, LeadListParams, SalesRepResponse, SalesRepListResponse, SalesRepCreateRequest, SalesRepUpdateRequest, SalesRepListParams, FollowUpTaskResponse, FollowUpTaskListResponse, FollowUpTaskCreateRequest, FollowUpTaskUpdateRequest, FollowUpTaskListParams, DashboardSummaryResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_leads(params: LeadListParams = {}): Promise<LeadListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_lead(data: LeadCreateRequest): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_lead(lead_id: string): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_lead(lead_id: string, data: LeadUpdateRequest): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_lead(lead_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_lead(lead_id: string, sales_rep_id: string): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sales_rep_id }),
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
  const res = await fetch(`${BASE}/api/v1/sales-reps?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_sales_rep(data: SalesRepCreateRequest): Promise<SalesRepResponse> {
  const res = await fetch(`${BASE}/api/v1/sales-reps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sales_rep(sales_rep_id: string): Promise<SalesRepResponse> {
  const res = await fetch(`${BASE}/api/v1/sales-reps/${sales_rep_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_sales_rep(sales_rep_id: string, data: SalesRepUpdateRequest): Promise<SalesRepResponse> {
  const res = await fetch(`${BASE}/api/v1/sales-reps/${sales_rep_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_sales_rep(sales_rep_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sales-reps/${sales_rep_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_follow_up_tasks(params: FollowUpTaskListParams = {}): Promise<FollowUpTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/follow-up-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_follow_up_task(data: FollowUpTaskCreateRequest): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/follow-up-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_follow_up_task(task_id: string): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/follow-up-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_follow_up_task(task_id: string, data: FollowUpTaskUpdateRequest): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/follow-up-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_follow_up_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/follow-up-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_follow_up_task(task_id: string, notes?: string): Promise<FollowUpTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/follow-up-tasks/${task_id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}