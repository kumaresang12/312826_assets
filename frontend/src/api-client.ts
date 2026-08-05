export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  ExpenseRequest, 
  ExpenseResponse, 
  ExpenseListParams, 
  ExpenseListResponse,
  UserRequest,
  UserResponse,
  UserListParams,
  UserListResponse,
  DashboardStatsResponse,
  ReceiptResponse
} from './types';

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

export async function create_expense(data: ExpenseRequest): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_expense(id: string): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_expense(id: string, data: ExpenseRequest): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_expense(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_expense(id: string): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_expense(id: string, data: { comment?: string }): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_expense(id: string, data: { reason: string; comment?: string }): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_receipt(file: File, expense_id?: string): Promise<ReceiptResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (expense_id) formData.append('expense_id', expense_id);
  
  const res = await fetch(`${BASE}/api/v1/receipts`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_receipt(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/receipts/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(params: { start_date?: string; end_date?: string } = {}): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_expenses(params: { status?: string; start_date?: string; end_date?: string; employee_id?: string } = {}): Promise<string> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.text();
}