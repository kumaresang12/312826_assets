import type { 
  OrderCreate, 
  OrderUpdate, 
  OrderResponse, 
  OrderListParams, 
  OrderListResponse,
  VendorCreate, 
  VendorUpdate, 
  VendorResponse, 
  VendorListParams, 
  VendorListResponse,
  DeliveryCreate, 
  DeliveryUpdate, 
  DeliveryResponse, 
  DeliveryListParams, 
  DeliveryListResponse 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: OrderCreate): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order(id: string, data: OrderUpdate): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order_status(id: string, status: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vendors(params: VendorListParams = {}): Promise<VendorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/vendors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_vendor(data: VendorCreate): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vendor(id: string): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_vendor(id: string, data: VendorUpdate): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function create_delivery(data: DeliveryCreate): Promise<DeliveryResponse> {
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

export async function update_delivery(id: string, data: DeliveryUpdate): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_delivery_status(id: string, data: { status: string; location?: { latitude: number; longitude: number }; temperature?: number; notes?: string }): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}