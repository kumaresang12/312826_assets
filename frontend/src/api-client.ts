import type { 
  VehicleRequest, VehicleResponse, VehicleListParams, VehicleListResponse,
  DriverRequest, DriverResponse, DriverListParams, DriverListResponse,
  RouteRequest, RouteResponse, RouteListParams, RouteListResponse,
  MaintenanceRequest, MaintenanceResponse, MaintenanceListParams, MaintenanceListResponse,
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

export async function update_vehicle(id: string, data: VehicleRequest): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_vehicle(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`, {
    method: 'DELETE'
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

export async function update_driver(id: string, data: DriverRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_driver(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_route(data: RouteRequest): Promise<RouteResponse> {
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

export async function update_route(id: string, data: RouteRequest): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_route(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/routes/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_maintenance_records(params: MaintenanceListParams = {}): Promise<MaintenanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/maintenance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_maintenance_record(data: MaintenanceRequest): Promise<MaintenanceResponse> {
  const res = await fetch(`${BASE}/api/v1/maintenance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_maintenance_record(id: string): Promise<MaintenanceResponse> {
  const res = await fetch(`${BASE}/api/v1/maintenance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_maintenance_record(id: string, data: MaintenanceRequest): Promise<MaintenanceResponse> {
  const res = await fetch(`${BASE}/api/v1/maintenance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_maintenance_record(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/maintenance/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}