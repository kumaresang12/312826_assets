import type { 
  RestaurantResponse, 
  RestaurantRequest, 
  RestaurantsListParams, 
  RestaurantsListResponse,
  OrderResponse,
  OrderRequest,
  OrdersListParams,
  OrdersListResponse,
  OrderStatusRequest,
  DeliveryPartnerResponse,
  DeliveryPartnerRequest,
  DeliveryPartnersListParams,
  DeliveryPartnersListResponse,
  AnalyticsResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurants(params: RestaurantsListParams = {}): Promise<RestaurantsListResponse> {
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
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_restaurant(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_orders(params: OrdersListParams = {}): Promise<OrdersListResponse> {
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order(id: string, data: OrderStatusRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_delivery_partners(params: DeliveryPartnersListParams = {}): Promise<DeliveryPartnersListResponse> {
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
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_analytics_dashboard(params: { city?: string; date_from?: string; date_to?: string } = {}): Promise<AnalyticsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}