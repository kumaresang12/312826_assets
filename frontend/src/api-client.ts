import type {
  Stop, StopCreate, StopUpdate, StopListResponse, StopListParams,
  Vehicle, VehicleCreate, VehicleUpdate, VehicleListResponse, VehicleListParams,
  Driver, DriverCreate, DriverUpdate, DriverListResponse, DriverListParams,
  RouteTemplate, RouteTemplateCreate, RouteTemplateUpdate, RouteTemplateListResponse, RouteTemplateListParams,
  RouteInstance, RouteInstanceCreate, RouteInstanceUpdate, RouteInstanceListResponse, RouteInstanceListParams,
  DashboardStats, DashboardStatsParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_stops(params: StopListParams = {}): Promise<StopListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/stops?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_stop(data: StopCreate): Promise<Stop> {
  const res = await fetch(`${BASE}/api/v1/stops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_stop(id: string): Promise<Stop> {
  const res = await fetch(`${BASE}/api/v1/stops/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_stop(id: string, data: StopUpdate): Promise<Stop> {
  const res = await fetch(`${BASE}/api/v1/stops/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_stop(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/stops/${id}`, { method: 'DELETE' });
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

export async function create_vehicle(data: VehicleCreate): Promise<Vehicle> {
  const res = await fetch(`${BASE}/api/v1/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vehicle(id: string): Promise<Vehicle> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_vehicle(id: string, data: VehicleUpdate): Promise<Vehicle> {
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

export async function create_driver(data: DriverCreate): Promise<Driver> {
  const res = await fetch(`${BASE}/api/v1/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_driver(id: string): Promise<Driver> {
  const res = await fetch(`${BASE}/api/v1/drivers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_driver(id: string, data: DriverUpdate): Promise<Driver> {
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

export async function list_route_templates(params: RouteTemplateListParams = {}): Promise<RouteTemplateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/route-templates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_route_template(data: RouteTemplateCreate): Promise<RouteTemplate> {
  const res = await fetch(`${BASE}/api/v1/route-templates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_route_template(id: string): Promise<RouteTemplate> {
  const res = await fetch(`${BASE}/api/v1/route-templates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_route_template(id: string, data: RouteTemplateUpdate): Promise<RouteTemplate> {
  const res = await fetch(`${BASE}/api/v1/route-templates/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_route_template(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/route-templates/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function clone_route_template(id: string, data: { name: string }): Promise<RouteTemplate> {
  const res = await fetch(`${BASE}/api/v1/route-templates/${id}/clone`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_route_instances(params: RouteInstanceListParams = {}): Promise<RouteInstanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/route-instances?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_route_instance(data: RouteInstanceCreate): Promise<RouteInstance> {
  const res = await fetch(`${BASE}/api/v1/route-instances`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_route_instance(id: string): Promise<RouteInstance> {
  const res = await fetch(`${BASE}/api/v1/route-instances/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_route_instance(id: string, data: RouteInstanceUpdate): Promise<RouteInstance> {
  const res = await fetch(`${BASE}/api/v1/route-instances/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_route_instance(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/route-instances/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function assign_vehicle_to_route(id: string, data: { vehicle_id: string }): Promise<RouteInstance> {
  const res = await fetch(`${BASE}/api/v1/route-instances/${id}/assign-vehicle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function assign_driver_to_route(id: string, data: { driver_id: string }): Promise<RouteInstance> {
  const res = await fetch(`${BASE}/api/v1/route-instances/${id}/assign-driver`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function dispatch_route_instance(id: string, data?: { dispatch_notes?: string }): Promise<RouteInstance> {
  const res = await fetch(`${BASE}/api/v1/route-instances/${id}/dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStats> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}