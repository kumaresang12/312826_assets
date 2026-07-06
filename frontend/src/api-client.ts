import type { 
  VehicleListParams, 
  VehicleListResponse, 
  VehicleResponse, 
  VehicleRequest,
  DriverListParams,
  DriverListResponse,
  DriverResponse,
  DriverRequest,
  DeliveryListParams,
  DeliveryListResponse,
  DeliveryResponse,
  DeliveryRequest,
  TrackingListParams,
  TrackingListResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function get_deliveries(params: DeliveryListParams = {}): Promise<DeliveryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/deliveries?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_delivery(data: DeliveryRequest): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_delivery(id: string): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_delivery(id: string, data: DeliveryRequest): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_delivery(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_tracking_data(params: TrackingListParams = {}): Promise<TrackingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tracking?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}