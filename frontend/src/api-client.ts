import type {
  RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantListParams, RestaurantListResponse,
  MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuItemListParams, MenuItemListResponse,
  OrderResponse, OrderCreate, OrderUpdate, OrderListParams, OrderListResponse, OrderStatus,
  DeliveryPartnerResponse, DeliveryPartnerCreate, DeliveryPartnerUpdate, DeliveryPartnerListParams, DeliveryPartnerListResponse, PartnerStatus,
  DashboardStats, DashboardStatsParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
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

export async function create_restaurant(data: RestaurantCreate): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurant(restaurant_id: string): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${restaurant_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_restaurant(restaurant_id: string, data: RestaurantUpdate): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${restaurant_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_restaurant(restaurant_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${restaurant_id}`, { method: 'DELETE' });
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

export async function create_menu_item(data: MenuItemCreate): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_menu_item(menu_item_id: string): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${menu_item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_menu_item(menu_item_id: string, data: MenuItemUpdate): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${menu_item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_menu_item(menu_item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${menu_item_id}`, { method: 'DELETE' });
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

export async function create_order(data: OrderCreate): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(order_id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order(order_id: string, data: OrderUpdate): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_order(order_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_order_status(order_id: string, status: OrderStatus): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function assign_delivery_partner(order_id: string, delivery_partner_id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}/assign-partner`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ delivery_partner_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_delivery_partners(params: DeliveryPartnerListParams = {}): Promise<DeliveryPartnerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/delivery-partners?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_delivery_partner(data: DeliveryPartnerCreate): Promise<DeliveryPartnerResponse> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_delivery_partner(partner_id: string): Promise<DeliveryPartnerResponse> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners/${partner_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_delivery_partner(partner_id: string, data: DeliveryPartnerUpdate): Promise<DeliveryPartnerResponse> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners/${partner_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_delivery_partner(partner_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners/${partner_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_delivery_partner_status(partner_id: string, status: PartnerStatus): Promise<DeliveryPartnerResponse> {
  const res = await fetch(`${BASE}/api/v1/delivery-partners/${partner_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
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