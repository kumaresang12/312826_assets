import type { 
  TravelRequestCreate, 
  TravelRequestUpdate, 
  TravelRequestResponse, 
  TravelRequestListParams, 
  TravelRequestListResponse,
  ApprovalResponse,
  ApprovalListParams,
  ApprovalListResponse,
  BookingResponse,
  BookingListParams,
  BookingListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_travel_requests(params: TravelRequestListParams = {}): Promise<TravelRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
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
  const res = await fetch(`${BASE}/api/v1/travel-requests/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_travel_request(id: string): Promise<TravelRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/travel-requests/${id}/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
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

export async function approve_request(id: string, data: { comments?: string }): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_request(id: string, data: { comments: string }): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_bookings(params: BookingListParams = {}): Promise<BookingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/bookings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_booking(id: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_booking(id: string, data: { reason: string }): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(period: 'week' | 'month' | 'quarter' | 'year' = 'month'): Promise<DashboardStats> {
  const q = new URLSearchParams({ period });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}