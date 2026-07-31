import type {
  VehicleResponse, VehicleCreate, VehicleUpdate, VehicleListParams, VehicleListResponse,
  DepotResponse, DepotCreate, DepotUpdate, DepotListParams, DepotListResponse,
  ShipmentResponse, ShipmentCreate, ShipmentUpdate, ShipmentListParams, ShipmentListResponse,
  RouteResponse, RouteCreate, RouteUpdate, RouteListParams, RouteListResponse,
  OptimizationRequest, OptimizationJobResponse, DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function get_vehicle(vehicle_id: string): Promise<VehicleResponse> {
  const res = await fetch(`${BASE}/api/v1/vehicles/${vehicle_id}`);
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
export async function list_depots(params: DepotListParams = {}): Promise<DepotListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/depots?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_depot(depot_id: string): Promise<DepotResponse> {
  const res = await fetch(`${BASE}/api/v1/depots/${depot_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_depot(data: DepotCreate): Promise<DepotResponse> {
  const res = await fetch(`${BASE}/api/v1/depots`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_depot(depot_id: string, data: DepotUpdate): Promise<DepotResponse> {
  const res = await fetch(`${BASE}/api/v1/depots/${depot_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_depot(depot_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/depots/${depot_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_shipments(params: ShipmentListParams = {}): Promise<ShipmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/shipments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_shipment(shipment_id: string): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments/${shipment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_shipment(data: ShipmentCreate): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_shipment(shipment_id: string, data: ShipmentUpdate): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments/${shipment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_shipment(shipment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/shipments/${shipment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_routes(params: RouteListParams = {}): Promise<RouteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/routes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_route(route_id: string): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_route(data: RouteCreate): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_route(route_id: string, data: RouteUpdate): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_route(route_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_route(route_id: string): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}/approve`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function run_optimization(data: OptimizationRequest): Promise<OptimizationJobResponse> {
  const res = await fetch(`${BASE}/api/v1/optimization/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_optimization_job(job_id: string): Promise<OptimizationJobResponse> {
  const res = await fetch(`${BASE}/api/v1/optimization/${job_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}