import type { BookingResponse, BookingRequest, BookingListParams, BookingListResponse, DriverResponse, DriverRequest, DriverListParams, DriverListResponse, VehicleResponse, VehicleRequest, VehicleListParams, VehicleListResponse, AssignmentResponse, AssignmentRequest, AssignmentListParams, AssignmentListResponse, DashboardStats } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_bookings(params: BookingListParams = {}): Promise<BookingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/bookings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_booking(data: BookingRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_booking(id: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_booking(id: string, data: BookingRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_booking(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_drivers(params: DriverListParams = {}): Promise<DriverListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/drivers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_driver(data: DriverRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_driver(id: string): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_driver(id: string, data: DriverRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_driver(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_vehicles(params: VehicleListParams = {}): Promise<VehicleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/vehicles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_vehicle(data: VehicleRequest): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vehicle(id: string): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_vehicle(id: string, data: VehicleRequest): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_vehicle(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_assignments(params: AssignmentListParams = {}): Promise<AssignmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/assignments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_assignment(data: AssignmentRequest): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assignment(id: string): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_assignment(id: string, data: AssignmentRequest): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_assignment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(period: string = 'today'): Promise<DashboardStats> {
  const q = new URLSearchParams();
  q.set('period', period);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}