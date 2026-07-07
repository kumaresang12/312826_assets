export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  LeaveRequestResponse,
  LeaveRequestCreate,
  LeaveRequestUpdate,
  LeaveRequestListParams,
  LeaveRequestListResponse,
  EmployeeResponse,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeListParams,
  EmployeeListResponse,
  LeaveBalanceResponse,
  LeaveTypeResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_requests(params: LeaveRequestListParams = {}): Promise<LeaveRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/leave-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_leave_request(data: LeaveRequestCreate): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_request(id: string): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_leave_request(id: string, data: LeaveRequestUpdate): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_leave_request(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function approve_leave_request(id: string, comments?: string): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comments })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_leave_request(id: string, comments: string): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comments })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employee_leave_balance(id: string, year?: number): Promise<LeaveBalanceResponse[]> {
  const q = new URLSearchParams();
  if (year !== undefined) q.set('year', String(year));
  const res = await fetch(`${BASE}/api/v1/employees/${id}/leave-balance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_employee(data: EmployeeCreate): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_employee(id: string, data: EmployeeUpdate): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_types(): Promise<LeaveTypeResponse[]> {
  const res = await fetch(`${BASE}/api/v1/leave-types`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}