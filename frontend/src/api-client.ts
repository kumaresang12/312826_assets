import type { 
  HealthResponse,
  RestaurantListParams, RestaurantListResponse, RestaurantRequest, RestaurantResponse,
  OrderListParams, OrderListResponse, OrderRequest, OrderResponse, OrderUpdateRequest,
  DeliveryPartnerListParams, DeliveryPartnerListResponse, DeliveryPartnerRequest, DeliveryPartnerResponse,
  HubListParams, HubListResponse, HubRequest, HubResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurants(params: RestaurantListParams = {}): Promise<RestaurantListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/restaurants?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_restaurant(data: RestaurantRequest): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurant(id: string): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_restaurant(id: string, data: RestaurantRequest): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_restaurant(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_order(data: OrderRequest): Promise<OrderResponse> {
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

export async function update_order(id: string, data: OrderUpdateRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_delivery_partners(params: DeliveryPartnerListParams = {}): Promise<DeliveryPartnerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/delivery-partners?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_delivery_partner(data: DeliveryPartnerRequest): Promise<DeliveryPartnerResponse> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_delivery_partner(id: string): Promise<DeliveryPartnerResponse> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_delivery_partner(id: string, data: DeliveryPartnerRequest): Promise<DeliveryPartnerResponse> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_hubs(params: HubListParams = {}): Promise<HubListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/hubs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_hub(data: HubRequest): Promise<HubResponse> {
  const res = await fetch(`${BASE}/api/v1/hubs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_hub(id: string): Promise<HubResponse> {
  const res = await fetch(`${BASE}/api/v1/hubs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_hub(id: string, data: HubRequest): Promise<HubResponse> {
  const res = await fetch(`${BASE}/api/v1/hubs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}