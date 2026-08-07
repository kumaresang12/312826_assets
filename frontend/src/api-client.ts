import type { Product, ProductCreate, ProductUpdate, ProductListParams, ProductListResponse, Order, OrderCreate, OrderUpdate, OrderWithItems, OrderListParams, OrderListResponse, Shipment, ShipmentCreate, ShipmentUpdate, ShipmentListParams, ShipmentListResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function list_products(params: ProductListParams = {}): Promise<ProductListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/products?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_product(product_id: string): Promise<Product> {
  const res = await fetch(`${API_BASE}/products/${product_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_product(data: ProductCreate): Promise<Product> {
  const res = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_product(product_id: string, data: ProductUpdate): Promise<Product> {
  const res = await fetch(`${API_BASE}/products/${product_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_product(product_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/products/${product_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_order(order_id: string): Promise<OrderWithItems> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_order(data: OrderCreate): Promise<Order> {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_order(order_id: string, data: OrderUpdate): Promise<Order> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_order(order_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/orders/${order_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_shipments(params: ShipmentListParams = {}): Promise<ShipmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/shipments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_shipment(shipment_id: string): Promise<Shipment> {
  const res = await fetch(`${API_BASE}/shipments/${shipment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_shipment(data: ShipmentCreate): Promise<Shipment> {
  const res = await fetch(`${API_BASE}/shipments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_shipment(shipment_id: string, data: ShipmentUpdate): Promise<Shipment> {
  const res = await fetch(`${API_BASE}/shipments/${shipment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_shipment(shipment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/shipments/${shipment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}