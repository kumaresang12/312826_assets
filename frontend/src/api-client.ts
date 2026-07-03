import type { 
  FarmerRequest, 
  FarmerResponse, 
  FarmerListParams, 
  FarmerListResponse,
  CropRequest,
  CropResponse,
  CropListParams,
  CropListResponse,
  ProcurementOrderRequest,
  ProcurementOrderResponse,
  ProcurementOrderListParams,
  ProcurementOrderListResponse,
  VerifyFarmerRequest,
  RejectOrderRequest,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_farmers(params: FarmerListParams = {}): Promise<FarmerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/farmers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_farmer(data: FarmerRequest): Promise<FarmerResponse> {
  const res = await fetch(`${BASE}/api/v1/farmers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_farmer(id: string): Promise<FarmerResponse> {
  const res = await fetch(`${BASE}/api/v1/farmers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_farmer(id: string, data: FarmerRequest): Promise<FarmerResponse> {
  const res = await fetch(`${BASE}/api/v1/farmers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_farmer(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/farmers/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function verify_farmer(id: string, data: VerifyFarmerRequest): Promise<FarmerResponse> {
  const res = await fetch(`${BASE}/api/v1/farmers/${id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_crops(params: CropListParams = {}): Promise<CropListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/crops?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_crop(data: CropRequest): Promise<CropResponse> {
  const res = await fetch(`${BASE}/api/v1/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_crop(id: string): Promise<CropResponse> {
  const res = await fetch(`${BASE}/api/v1/crops/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_crop(id: string, data: CropRequest): Promise<CropResponse> {
  const res = await fetch(`${BASE}/api/v1/crops/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_crop(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/crops/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_procurement_orders(params: ProcurementOrderListParams = {}): Promise<ProcurementOrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/procurement-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_procurement_order(data: ProcurementOrderRequest): Promise<ProcurementOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/procurement-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_procurement_order(id: string): Promise<ProcurementOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/procurement-orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_procurement_order(id: string, data: ProcurementOrderRequest): Promise<ProcurementOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/procurement-orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_procurement_order(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/procurement-orders/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function accept_procurement_order(id: string): Promise<ProcurementOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/procurement-orders/${id}/accept`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_procurement_order(id: string, data: RejectOrderRequest): Promise<ProcurementOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/procurement-orders/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function download_receipt(id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/procurement-orders/${id}/receipt`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}