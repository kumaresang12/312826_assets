import type {
  TravelRequestCreate,
  TravelRequestUpdate,
  TravelRequestResponse,
  TravelRequestListParams,
  TravelRequestListResponse,
  ApprovalAction,
  RejectionAction,
  ApprovalResponse,
  ApprovalListParams,
  ApprovalListResponse,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeResponse,
  EmployeeListParams,
  EmployeeListResponse,
  ActivityLogListParams,
  ActivityLogListResponse,
  ActivityLogResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_travel_requests(params: TravelRequestListParams = {}): Promise<TravelRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/travel-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_travel_request(data: TravelRequestCreate): Promise<TravelRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/travel-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_travel_request(id: string): Promise<TravelRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/travel-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_travel_request(id: string, data: TravelRequestUpdate): Promise<TravelRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/travel-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_travel_request(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/travel-requests/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_travel_request(id: string): Promise<TravelRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/travel-requests/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_travel_request(id: string): Promise<TravelRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/travel-requests/${id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval(id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_request(id: string, data: ApprovalAction): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_request(id: string, data: RejectionAction): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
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
export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_activity_logs(params: ActivityLogListParams = {}): Promise<ActivityLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/activity-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_activity_log(id: string): Promise<ActivityLogResponse> {
  const res = await fetch(`${BASE}/api/v1/activity-logs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}