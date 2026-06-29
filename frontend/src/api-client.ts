import type { OrderListParams, OrderListResponse, OrderResponse, OrderDetailResponse, OrderStatusUpdateRequest, AssignRiderRequest, MenuItemListParams, MenuItemListResponse, MenuItemResponse, MenuItemCreateRequest, MenuItemUpdateRequest, AvailabilityUpdateRequest, CategoryListResponse, CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest, RiderListParams, RiderListResponse, DashboardStatsParams, DashboardStatsResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function get_order(order_id: string): Promise<OrderDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_order_status(order_id: string, data: OrderStatusUpdateRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function assign_rider_to_order(order_id: string, data: AssignRiderRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}/assign-rider`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function get_menu_item(menu_item_id: string): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${menu_item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_menu_item(data: MenuItemCreateRequest): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_menu_item(menu_item_id: string, data: MenuItemUpdateRequest): Promise<MenuItemResponse> {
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
export async function toggle_menu_item_availability(menu_item_id: string, data: AvailabilityUpdateRequest): Promise<MenuItemResponse> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${menu_item_id}/availability`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_categories(): Promise<CategoryListResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_category(category_id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_category(category_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_available_riders(params: RiderListParams = {}): Promise<RiderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/riders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}