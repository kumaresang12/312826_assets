import type { RouteResponse, RouteCreate, RouteUpdate, RouteListParams, RouteListResponse, StoreResponse, StoreCreate, StoreUpdate, StoreListParams, StoreListResponse, VisitResponse, VisitCreate, VisitUpdate, VisitListParams, VisitListResponse, CheckInRequest, CheckOutRequest, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function create_route(data: RouteCreate): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_route(route_id: string): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_route(route_id: string, data: RouteUpdate): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_route(route_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function optimize_route(route_id: string): Promise<RouteResponse> {
  const res = await fetch(`${BASE}/api/v1/routes/${route_id}/optimize`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_stores(params: StoreListParams = {}): Promise<StoreListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/stores?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_store(data: StoreCreate): Promise<StoreResponse> {
  const res = await fetch(`${BASE}/api/v1/stores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_store(store_id: string): Promise<StoreResponse> {
  const res = await fetch(`${BASE}/api/v1/stores/${store_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_store(store_id: string, data: StoreUpdate): Promise<StoreResponse> {
  const res = await fetch(`${BASE}/api/v1/stores/${store_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_store(store_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/stores/${store_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_visits(params: VisitListParams = {}): Promise<VisitListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/visits?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_visit(data: VisitCreate): Promise<VisitResponse> {
  const res = await fetch(`${BASE}/api/v1/visits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_visit(visit_id: string): Promise<VisitResponse> {
  const res = await fetch(`${BASE}/api/v1/visits/${visit_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_visit(visit_id: string, data: VisitUpdate): Promise<VisitResponse> {
  const res = await fetch(`${BASE}/api/v1/visits/${visit_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_visit(visit_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/visits/${visit_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function checkin_visit(visit_id: string, data: CheckInRequest): Promise<VisitResponse> {
  const res = await fetch(`${BASE}/api/v1/visits/${visit_id}/checkin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function checkout_visit(visit_id: string, data: CheckOutRequest): Promise<VisitResponse> {
  const res = await fetch(`${BASE}/api/v1/visits/${visit_id}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: { date_from?: string; date_to?: string } = {}): Promise<DashboardStats> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}