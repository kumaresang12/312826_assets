import type { ProductResponse, ProductCreate, ProductUpdate, ProductListParams, ProductListResponse, OrderResponse, OrderCreate, OrderUpdate, OrderListParams, OrderListResponse, OrderItemCreate, OrderItemResponse, OrderItemsResponse, InventoryResponse, InventoryUpdate, InventoryListParams, InventoryListResponse, ReservationResponse, ReservationCreate, ReservationListParams, ReservationListResponse, DashboardStats, AtpCheckRequest, AtpCheckResponse, CancelOrderRequest } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_products(params: ProductListParams = {}): Promise<ProductListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/products?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_product(product_id: string): Promise<ProductResponse> {
  const res = await fetch(`${API_BASE}/products/${product_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_product(data: ProductCreate): Promise<ProductResponse> {
  const res = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_product(product_id: string, data: ProductUpdate): Promise<ProductResponse> {
  const res = await fetch(`${API_BASE}/products/${product_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_product(product_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/products/${product_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_order(order_id: string): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_order(data: OrderCreate): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_order(order_id: string, data: OrderUpdate): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_order(order_id: string, data: CancelOrderRequest): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_order_items(order_id: string): Promise<OrderItemsResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}/items`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_order_item(order_id: string, data: OrderItemCreate): Promise<OrderItemResponse> {
  const res = await fetch(`${API_BASE}/orders/${order_id}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_order_item(order_id: string, item_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/orders/${order_id}/items/${item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_inventory(params: InventoryListParams = {}): Promise<InventoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/inventory?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_inventory_item(inventory_id: string): Promise<InventoryResponse> {
  const res = await fetch(`${API_BASE}/inventory/${inventory_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_inventory(inventory_id: string, data: InventoryUpdate): Promise<InventoryResponse> {
  const res = await fetch(`${API_BASE}/inventory/${inventory_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_atp(data: AtpCheckRequest): Promise<AtpCheckResponse> {
  const res = await fetch(`${API_BASE}/inventory/check-atp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_reservations(params: ReservationListParams = {}): Promise<ReservationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/reservations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_reservation(reservation_id: string): Promise<ReservationResponse> {
  const res = await fetch(`${API_BASE}/reservations/${reservation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_reservation(data: ReservationCreate): Promise<ReservationResponse> {
  const res = await fetch(`${API_BASE}/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function release_reservation(reservation_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/reservations/${reservation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function confirm_reservation(reservation_id: string): Promise<ReservationResponse> {
  const res = await fetch(`${API_BASE}/reservations/${reservation_id}/confirm`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}