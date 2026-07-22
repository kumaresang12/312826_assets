import type { RouteCreateRequest, RouteUpdateRequest, RouteResponse, RouteListParams, RouteListResponse, VehicleCreateRequest, VehicleUpdateRequest, VehicleResponse, VehicleListParams, VehicleListResponse, DriverCreateRequest, DriverUpdateRequest, DriverResponse, DriverListParams, DriverListResponse, BookingCreateRequest, BookingUpdateRequest, BookingResponse, BookingListParams, BookingListResponse, TripResponse, TripListParams, TripListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_routes(params: RouteListParams = {}): Promise<RouteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/routes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_route(data: RouteCreateRequest): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_route(id: string): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_route(id: string, data: RouteUpdateRequest): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_route(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/routes/${id}`, { method: 'DELETE' });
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

export async function create_vehicle(data: VehicleCreateRequest): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vehicle(id: string): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_vehicle(id: string, data: VehicleUpdateRequest): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_vehicle(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`, { method: 'DELETE' });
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

export async function create_driver(data: DriverCreateRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_driver(id: string): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_driver(id: string, data: DriverUpdateRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_driver(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_booking(data: BookingCreateRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_booking(id: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_booking(id: string, data: BookingUpdateRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_booking(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_trips(params: TripListParams = {}): Promise<TripListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/trips?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_trip(id: string): Promise<TripResponse> {
  const res = await fetch(`${BASE}/api/v1/trips/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}