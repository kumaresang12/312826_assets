export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  LeaveRequest, 
  CreateLeaveRequest, 
  UpdateLeaveRequest, 
  LeaveRequestListParams, 
  LeaveRequestListResponse,
  ApprovalTask,
  ApprovalTaskListParams,
  ApprovalTaskListResponse,
  LeaveBalance,
  Employee,
  EmployeeSearchParams
} from './types';

export async function get_health(): Promise<{ status: string }> {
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

export async function create_leave_request(data: CreateLeaveRequest): Promise<LeaveRequest> {
  const res = await fetch(`${BASE}/api/v1/leave-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_request(id: string): Promise<LeaveRequest> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_leave_request(id: string, data: UpdateLeaveRequest): Promise<LeaveRequest> {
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

export async function get_approval_tasks(params: ApprovalTaskListParams = {}): Promise<ApprovalTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approval-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_task(id: string, comments?: string): Promise<ApprovalTask> {
  const body = comments ? { comments } : {};
  const res = await fetch(`${BASE}/api/v1/approval-tasks/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_task(id: string, comments: string): Promise<ApprovalTask> {
  const res = await fetch(`${BASE}/api/v1/approval-tasks/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comments })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_balances(): Promise<LeaveBalance[]> {
  const res = await fetch(`${BASE}/api/v1/leave-balances`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function search_employees(params: EmployeeSearchParams = {}): Promise<Employee[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees/search?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}