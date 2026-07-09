import type { 
  CreateOrderRequest, 
  UpdateOrderRequest,
  OrderResponse, 
  OrderListParams, 
  OrderListResponse, 
  OrderEventListResponse,
  CreateProductRequest,
  UpdateProductRequest,
  ProductResponse,
  ProductListParams,
  ProductListResponse,
  NotificationResponse,
  NotificationListParams,
  NotificationListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: CreateOrderRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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

export async function get_order(order_id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order(order_id: string, data: UpdateOrderRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order_events(order_id: string): Promise<OrderEventListResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${order_id}/events`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_products(params: ProductListParams = {}): Promise<ProductListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/products?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_product(data: CreateProductRequest): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_product(product_id: string): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_product(product_id: string, data: UpdateProductRequest): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_product(product_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}