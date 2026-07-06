export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  EmployeeRequest,
  EmployeeResponse,
  EmployeeListParams,
  EmployeeListResponse,
  LeaveRequestRequest,
  LeaveRequestResponse,
  LeaveRequestListParams,
  LeaveRequestListResponse,
  LeaveBalanceResponse,
  CalendarEventResponse,
  CalendarParams,
  ApprovalListParams,
  ApprovalListResponse,
  ApprovalRequest,
  RejectionRequest,
  BlackoutDateRequest,
  BlackoutDateResponse,
  BlackoutDateListParams
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_employee(data: EmployeeRequest): Promise<EmployeeResponse> {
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

export async function update_employee(id: string, data: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_employee_balance(id: string): Promise<LeaveBalanceResponse[]> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}/balance`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_requests(params: LeaveRequestListParams = {}): Promise<LeaveRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leave-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_leave_request(data: LeaveRequestRequest): Promise<LeaveRequestResponse> {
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

export async function update_leave_request(id: string, data: LeaveRequestRequest): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_leave_request(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function approve_leave_request(id: string, data: ApprovalRequest): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_leave_request(id: string, data: RejectionRequest): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_calendar(params: CalendarParams): Promise<CalendarEventResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/calendar?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_pending_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_blackout_dates(params: BlackoutDateListParams = {}): Promise<BlackoutDateResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/blackout-dates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_blackout_date(data: BlackoutDateRequest): Promise<BlackoutDateResponse> {
  const res = await fetch(`${BASE}/api/v1/blackout-dates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_blackout_date(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/blackout-dates/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}