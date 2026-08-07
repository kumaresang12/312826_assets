import type { Lead, LeadCreate, LeadUpdate, LeadAssignment, PriorityOverride, LeadListResponse, LeadListParams, Task, TaskCreate, TaskUpdate, TaskCompletion, TaskListResponse, TaskListParams, SalesRep, SalesRepCreate, SalesRepUpdate, SalesRepListResponse, SalesRepListParams, WorkloadStats, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_leads(params: LeadListParams = {}): Promise<LeadListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/leads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_lead(data: LeadCreate): Promise<Lead> {
  const res = await fetch(`${API_BASE}/api/v1/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_lead(lead_id: string): Promise<Lead> {
  const res = await fetch(`${API_BASE}/api/v1/leads/${lead_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_lead(lead_id: string, data: LeadUpdate): Promise<Lead> {
  const res = await fetch(`${API_BASE}/api/v1/leads/${lead_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_lead(lead_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/leads/${lead_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_lead(lead_id: string, data: LeadAssignment): Promise<Lead> {
  const res = await fetch(`${API_BASE}/api/v1/leads/${lead_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function override_lead_priority(lead_id: string, data: PriorityOverride): Promise<Lead> {
  const res = await fetch(`${API_BASE}/api/v1/leads/${lead_id}/override-priority`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreate): Promise<Task> {
  const res = await fetch(`${API_BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<Task> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(task_id: string, data: TaskUpdate): Promise<Task> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_task(task_id: string, data?: TaskCompletion): Promise<Task> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {})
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
  const res = await fetch(`${API_BASE}/api/v1/sales-reps?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_sales_rep(data: SalesRepCreate): Promise<SalesRep> {
  const res = await fetch(`${API_BASE}/api/v1/sales-reps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sales_rep(rep_id: string): Promise<SalesRep> {
  const res = await fetch(`${API_BASE}/api/v1/sales-reps/${rep_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_sales_rep(rep_id: string, data: SalesRepUpdate): Promise<SalesRep> {
  const res = await fetch(`${API_BASE}/api/v1/sales-reps/${rep_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_sales_rep(rep_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/sales-reps/${rep_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_sales_rep_workload(rep_id: string): Promise<WorkloadStats> {
  const res = await fetch(`${API_BASE}/api/v1/sales-reps/${rep_id}/workload`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_leads(limit: number = 5): Promise<Lead[]> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/recent-leads?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_overdue_tasks(limit: number = 5): Promise<Task[]> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/overdue-tasks?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}