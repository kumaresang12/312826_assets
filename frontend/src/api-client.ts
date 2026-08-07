import type {
  TravelRequestResponse, TravelRequestCreate, TravelRequestUpdate, TravelRequestListParams, TravelRequestListResponse,
  DestinationResponse, DestinationCreate, DestinationUpdate,
  ExpenseEstimateResponse,
  ApprovalResponse, ApprovalDecision, ApprovalListParams, ApprovalListResponse,
  EmployeeResponse, EmployeeListParams, EmployeeListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_travel_requests(params: TravelRequestListParams = {}): Promise<TravelRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/travel-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_travel_request(data: TravelRequestCreate): Promise<TravelRequestResponse> {
  const res = await fetch(`${API_BASE}/travel-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_travel_request(id: string): Promise<TravelRequestResponse> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_travel_request(id: string, data: TravelRequestUpdate): Promise<TravelRequestResponse> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_travel_request(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_travel_request(id: string): Promise<TravelRequestResponse> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_travel_request(id: string): Promise<TravelRequestResponse> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_destinations(id: string): Promise<DestinationResponse[]> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}/destinations`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_destination(id: string, data: DestinationCreate): Promise<DestinationResponse> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}/destinations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_destination(id: string, destinationId: string, data: DestinationUpdate): Promise<DestinationResponse> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}/destinations/${destinationId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_destination(id: string, destinationId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}/destinations/${destinationId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_expense_estimate(id: string): Promise<ExpenseEstimateResponse> {
  const res = await fetch(`${API_BASE}/travel-requests/${id}/expense-estimate`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval(id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_request(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_request(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${id}/reject`, {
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
  const res = await fetch(`${API_BASE}/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${API_BASE}/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}