import type { 
  ShipmentRequest, 
  ShipmentResponse, 
  ShipmentListParams, 
  ShipmentListResponse,
  CarrierRequest, 
  CarrierResponse, 
  CarrierListParams,
  TrackingEventRequest, 
  TrackingEventResponse, 
  DashboardStatsResponse 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_shipments(params: ShipmentListParams = {}): Promise<ShipmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/shipments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_shipment(data: ShipmentRequest): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_shipment(id: string): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_shipment(id: string, data: ShipmentRequest): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_shipment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/shipments/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_shipment_tracking(id: string): Promise<TrackingEventResponse[]> {
  const res = await fetch(`${BASE}/api/v1/shipments/${id}/tracking`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_carriers(params: CarrierListParams = {}): Promise<CarrierResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/carriers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_carrier(data: CarrierRequest): Promise<CarrierResponse> {
  const res = await fetch(`${BASE}/api/v1/carriers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_carrier(id: string): Promise<CarrierResponse> {
  const res = await fetch(`${BASE}/api/v1/carriers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_carrier(id: string, data: CarrierRequest): Promise<CarrierResponse> {
  const res = await fetch(`${BASE}/api/v1/carriers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_carrier(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/carriers/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function create_tracking_event(data: TrackingEventRequest): Promise<TrackingEventResponse> {
  const res = await fetch(`${BASE}/api/v1/tracking-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(period?: string): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  if (period) q.set('period', period);
  const res = await fetch(`${BASE}/api/v1/reports/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}