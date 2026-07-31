import type { BookingResponse, BookingCreate, BookingUpdate, BookingListParams, BookingListResponse, DriverResponse, DriverCreate, DriverUpdate, DriverListParams, DriverListResponse, TripResponse, TripListParams, TripListResponse, CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerListResponse, VehicleResponse, VehicleCreate, VehicleUpdate, VehicleListParams, VehicleListResponse, RatingResponse, RatingCreate, RatingListParams, RatingListResponse, DashboardStats, FareEstimate, AvailableDriverScore } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_bookings(params: BookingListParams = {}): Promise<BookingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/bookings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_booking(data: BookingCreate): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_booking(booking_id: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_booking(booking_id: string, data: BookingUpdate): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_booking(booking_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function estimate_booking_fare(booking_id: string): Promise<FareEstimate> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}/estimate-fare`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_drivers(params: DriverListParams = {}): Promise<DriverListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/drivers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_driver(data: DriverCreate): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_driver(driver_id: string): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_driver(driver_id: string, data: DriverUpdate): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_driver(driver_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_driver_location(driver_id: string, data: { latitude: number; longitude: number }): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}/location`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_trips(params: TripListParams = {}): Promise<TripListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/trips?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_trip(trip_id: string): Promise<TripResponse> {
  const res = await fetch(`${BASE}/api/v1/trips/${trip_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_trip_status(trip_id: string, data: { status: string; notes?: string }): Promise<TripResponse> {
  const res = await fetch(`${BASE}/api/v1/trips/${trip_id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_proof_of_delivery(trip_id: string, data: { signature_url: string; photo_url?: string; recipient_name?: string; notes?: string }): Promise<TripResponse> {
  const res = await fetch(`${BASE}/api/v1/trips/${trip_id}/proof-of-delivery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reassign_trip(trip_id: string, data: { driver_id: string; reason: string }): Promise<TripResponse> {
  const res = await fetch(`${BASE}/api/v1/trips/${trip_id}/reassign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function auto_assign_booking(booking_id: string): Promise<TripResponse> {
  const res = await fetch(`${BASE}/api/v1/dispatch/auto-assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ booking_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_available_drivers(params: { latitude: number; longitude: number; vehicle_type?: string; radius_km?: number }): Promise<{ items: AvailableDriverScore[] }> {
  const q = new URLSearchParams();
  q.set('latitude', String(params.latitude));
  q.set('longitude', String(params.longitude));
  if (params.vehicle_type) q.set('vehicle_type', params.vehicle_type);
  if (params.radius_km) q.set('radius_km', String(params.radius_km));
  const res = await fetch(`${BASE}/api/v1/dispatch/available-drivers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer(data: CustomerCreate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_vehicles(params: VehicleListParams = {}): Promise<VehicleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/vehicles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_vehicle(data: VehicleCreate): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_vehicle(vehicle_id: string): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${vehicle_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_vehicle(vehicle_id: string, data: VehicleUpdate): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${vehicle_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_vehicle(vehicle_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${vehicle_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_ratings(params: RatingListParams = {}): Promise<RatingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/ratings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_rating(data: RatingCreate): Promise<RatingResponse> {
  const res = await fetch(`${BASE}/api/v1/ratings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: { date_from?: string; date_to?: string } = {}): Promise<DashboardStats> {
  const q = new URLSearchParams();
  if (params.date_from) q.set('date_from', params.date_from);
  if (params.date_to) q.set('date_to', params.date_to);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}