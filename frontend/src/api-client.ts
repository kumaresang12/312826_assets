import type {
  RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantListParams, RestaurantListResponse,
  MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuItemListParams, MenuItemListResponse,
  OrderResponse, OrderCreate, OrderUpdate, OrderListParams, OrderListResponse, OrderStatus,
  RiderResponse, RiderCreate, RiderUpdate, RiderListParams, RiderListResponse, RiderStatus,
  DeliveryResponse, DeliveryCreate, DeliveryUpdate, DeliveryListParams, DeliveryListResponse, DeliveryStatus
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_restaurants(params: RestaurantListParams = {}): Promise<RestaurantListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/restaurants?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurant(id: string): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_restaurant(data: RestaurantCreate): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_restaurant(id: string, data: RestaurantUpdate): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_restaurant(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_menu_items(params: MenuItemListParams = {}): Promise<MenuItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/menu-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_menu_item(id: string): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_menu_item(data: MenuItemCreate): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_menu_item(id: string, data: MenuItemUpdate): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_menu_item(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: OrderCreate): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order(id: string, data: OrderUpdate): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_order(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_order_status(id: string, status: OrderStatus): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_riders(params: RiderListParams = {}): Promise<RiderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/riders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_rider(id: string): Promise<RiderResponse> {
  const res = await fetch(`${BASE}/api/v1/riders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_rider(data: RiderCreate): Promise<RiderResponse> {
  const res = await fetch(`${BASE}/api/v1/riders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_rider(id: string, data: RiderUpdate): Promise<RiderResponse> {
  const res = await fetch(`${BASE}/api/v1/riders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_rider(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/riders/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_rider_status(id: string, status: RiderStatus): Promise<RiderResponse> {
  const res = await fetch(`${BASE}/api/v1/riders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_deliveries(params: DeliveryListParams = {}): Promise<DeliveryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/deliveries?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_delivery(id: string): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_delivery(data: DeliveryCreate): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_delivery(id: string, data: DeliveryUpdate): Promise<DeliveryResponse> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_delivery(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_delivery_status(id: string, status: DeliveryStatus, current_temperature?: number): Promise<DeliveryResponse> {
  const body: { status: DeliveryStatus; current_temperature?: number } = { status };
  if (current_temperature !== undefined) body.current_temperature = current_temperature;
  const res = await fetch(`${BASE}/api/v1/deliveries/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}