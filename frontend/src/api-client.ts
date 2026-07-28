import type { 
  EmployeeResponse, 
  EmployeeListParams, 
  EmployeeListResponse,
  LeaveRequestCreate,
  LeaveRequestUpdate,
  LeaveRequestResponse,
  LeaveRequestListParams,
  LeaveRequestListResponse,
  LeaveBalanceUpdate,
  LeaveBalanceResponse,
  LeaveBalanceListParams,
  LeaveBalanceListResponse,
  LeaveTypeListResponse,
  NotificationListParams,
  NotificationListResponse,
  DashboardStatsResponse,
  HealthCheckResponse,
  ApprovalRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthCheckResponse> {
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

export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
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

export async function approve_leave_request(id: string, data: ApprovalRequest): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_leave_request(id: string, data: ApprovalRequest): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_balances(params: LeaveBalanceListParams = {}): Promise<LeaveBalanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leave-balances?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_leave_balance(id: string, data: LeaveBalanceUpdate): Promise<LeaveBalanceResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-balances/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_types(): Promise<LeaveTypeListResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-types`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(params: { employee_id?: string; period?: string } = {}): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/notifications/${id}/mark-read`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
}