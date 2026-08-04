import type { 
  ExpenseCreateRequest, 
  ExpenseUpdateRequest, 
  ExpenseResponse, 
  ExpenseListParams, 
  ExpenseListResponse,
  ApprovalListParams,
  ApprovalListResponse,
  ApprovalResponse,
  ProjectResponse,
  DashboardResponse,
  ReportResponse,
  PersonalReportParams,
  ApprovalActionRequest,
  RejectActionRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_expenses(params: ExpenseListParams = {}): Promise<ExpenseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/expenses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_expense(data: ExpenseCreateRequest): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_expense(id: string): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_expense(id: string, data: ExpenseUpdateRequest): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_expense(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_expense(id: string): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}/submit`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_pending_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals/pending?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_expense(id: string, data: ApprovalActionRequest): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/approve`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_expense(id: string, data: RejectActionRequest): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/reject`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(): Promise<ProjectResponse[]> {
  const res = await fetch(`${BASE}/api/v1/projects`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_data(): Promise<DashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_personal_report(params: PersonalReportParams = {}): Promise<ReportResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/personal?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}