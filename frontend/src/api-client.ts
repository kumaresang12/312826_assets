import type {
  HealthResponse,
  LeaveRequestListParams,
  LeaveRequestListResponse,
  LeaveRequestCreate,
  LeaveRequestResponse,
  LeaveRequestUpdate,
  ApproveRequestPayload,
  RejectRequestPayload,
  LeaveBalanceListParams,
  LeaveBalanceListResponse,
  LeaveBalanceResponse,
  LeaveBalanceUpdate,
  LeaveTypeListParams,
  LeaveTypeResponse,
  LeaveTypeCreate,
  LeaveTypeUpdate,
  ApprovalQueueParams,
  ApprovalQueueResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
    body: JSON.stringify(data),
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_leave_request(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function approve_leave_request(id: string, data: ApproveRequestPayload): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_leave_request(id: string, data: RejectRequestPayload): Promise<LeaveRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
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

export async function get_leave_balance(id: string): Promise<LeaveBalanceResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-balances/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_leave_balance(id: string, data: LeaveBalanceUpdate): Promise<LeaveBalanceResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-balances/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_types(params: LeaveTypeListParams = {}): Promise<LeaveTypeResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leave-types?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_leave_type(data: LeaveTypeCreate): Promise<LeaveTypeResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-types`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_type(id: string): Promise<LeaveTypeResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-types/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_leave_type(id: string, data: LeaveTypeUpdate): Promise<LeaveTypeResponse> {
  const res = await fetch(`${BASE}/api/v1/leave-types/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_leave_type(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/leave-types/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_approval_queue(params: ApprovalQueueParams = {}): Promise<ApprovalQueueResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}