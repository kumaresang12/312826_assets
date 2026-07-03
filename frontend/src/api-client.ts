import type { RequestCreate, RequestUpdate, RequestResponse, RequestListParams, RequestListResponse, ApprovalAction, ApprovalResponse, ApprovalListParams, ApprovalListResponse, TechnicianCreate, TechnicianUpdate, TechnicianResponse, TechnicianListParams, TechnicianListResponse, AssignmentCreate, AssignmentComplete, AssignmentResponse, AssignmentListParams, AssignmentListResponse, DashboardResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_requests(params: RequestListParams = {}): Promise<RequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_request(data: RequestCreate): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_request(id: string): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_request(id: string, data: RequestUpdate): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_request(id: string): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}/submit`, {
    method: 'POST'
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
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_request(request_id: string, data: ApprovalAction): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${request_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_request(request_id: string, data: ApprovalAction): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${request_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_technicians(params: TechnicianListParams = {}): Promise<TechnicianListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/technicians?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_technician(data: TechnicianCreate): Promise<TechnicianResponse> {
  const res = await fetch(`${BASE}/api/v1/technicians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_technician(id: string): Promise<TechnicianResponse> {
  const res = await fetch(`${BASE}/api/v1/technicians/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_technician(id: string, data: TechnicianUpdate): Promise<TechnicianResponse> {
  const res = await fetch(`${BASE}/api/v1/technicians/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assignments(params: AssignmentListParams = {}): Promise<AssignmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/assignments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_assignment(data: AssignmentCreate): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function start_assignment(id: string): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}/start`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function complete_assignment(id: string, data: AssignmentComplete): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_metrics(period: string = '30d'): Promise<DashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard?period=${period}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_requests_report(params: { date_from?: string; date_to?: string; format?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}