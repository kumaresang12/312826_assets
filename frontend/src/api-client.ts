import type {
  RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantListResponse, RestaurantListParams,
  MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuItemListResponse, MenuItemListParams,
  OrderResponse, OrderCreate, OrderUpdate, OrderListResponse, OrderListParams, OrderStatus,
  DriverResponse, DriverCreate, DriverUpdate, DriverListResponse, DriverListParams, DriverStatus,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}
export async function list_restaurants(params: RestaurantListParams = {}): Promise<RestaurantListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/restaurants?${q}`);
  return handleResponse(res);
}
export async function create_restaurant(data: RestaurantCreate): Promise<RestaurantResponse> {
  const res = await fetch(`${API_BASE}/restaurants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_restaurant(restaurant_id: string): Promise<RestaurantResponse> {
  const res = await fetch(`${API_BASE}/restaurants/${restaurant_id}`);
  return handleResponse(res);
}
export async function update_restaurant(restaurant_id: string, data: RestaurantUpdate): Promise<RestaurantResponse> {
  const res = await fetch(`${API_BASE}/restaurants/${restaurant_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_restaurant(restaurant_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/restaurants/${restaurant_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_menu_items(restaurant_id: string, params: MenuItemListParams = {}): Promise<MenuItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/restaurants/${restaurant_id}/menu-items?${q}`);
  return handleResponse(res);
}
export async function create_menu_item(restaurant_id: string, data: MenuItemCreate): Promise<MenuItemResponse> {
  const res = await fetch(`${API_BASE}/restaurants/${restaurant_id}/menu-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_menu_item(menu_item_id: string): Promise<MenuItemResponse> {
  const res = await fetch(`${API_BASE}/menu-items/${menu_item_id}`);
  return handleResponse(res);
}
export async function update_menu_item(menu_item_id: string, data: MenuItemUpdate): Promise<MenuItemResponse> {
  const res = await fetch(`${API_BASE}/menu-items/${menu_item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_menu_item(menu_item_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/menu-items/${menu_item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/orders?${q}`);
  return handleResponse(res);
}
export async function create_order(data: OrderCreate): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_order(order_id: string): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`);
  return handleResponse(res);
}
export async function update_order(order_id: string, data: OrderUpdate): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_order(order_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_order_status(order_id: string, status: OrderStatus): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  return handleResponse(res);
}
export async function list_drivers(params: DriverListParams = {}): Promise<DriverListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/drivers?${q}`);
  return handleResponse(res);
}
export async function create_driver(data: DriverCreate): Promise<DriverResponse> {
  const res = await fetch(`${API_BASE}/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_driver(driver_id: string): Promise<DriverResponse> {
  const res = await fetch(`${API_BASE}/drivers/${driver_id}`);
  return handleResponse(res);
}
export async function update_driver(driver_id: string, data: DriverUpdate): Promise<DriverResponse> {
  const res = await fetch(`${API_BASE}/drivers/${driver_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_driver(driver_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/drivers/${driver_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_driver_status(driver_id: string, status: DriverStatus): Promise<DriverResponse> {
  const res = await fetch(`${API_BASE}/drivers/${driver_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  return handleResponse(res);
}
export async function get_dashboard_stats(date?: string): Promise<DashboardStats> {
  const q = new URLSearchParams();
  if (date) q.set('date', date);
  const res = await fetch(`${API_BASE}/dashboard/stats?${q}`);
  return handleResponse(res);
}