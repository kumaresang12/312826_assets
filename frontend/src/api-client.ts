import type { 
  ProductRequest, ProductResponse, ProductListParams, ProductListResponse,
  SellerRequest, SellerResponse, SellerListParams, SellerListResponse,
  OrderRequest, OrderUpdateRequest, OrderResponse, OrderListParams, OrderListResponse,
  StoreRequest, StoreResponse, StoreListParams, StoreListResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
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

export async function create_product(data: ProductRequest): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_product(id: string): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_product(id: string, data: ProductRequest): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_product(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_sellers(params: SellerListParams = {}): Promise<SellerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/sellers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_seller(data: SellerRequest): Promise<SellerResponse> {
  const res = await fetch(`${BASE}/api/v1/sellers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_seller(id: string): Promise<SellerResponse> {
  const res = await fetch(`${BASE}/api/v1/sellers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_seller(id: string, data: SellerRequest): Promise<SellerResponse> {
  const res = await fetch(`${BASE}/api/v1/sellers/${id}`, {
    method: 'PUT',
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

export async function update_order(id: string, data: OrderUpdateRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_stores(params: StoreListParams = {}): Promise<StoreListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/stores?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_store(data: StoreRequest): Promise<StoreResponse> {
  const res = await fetch(`${BASE}/api/v1/stores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_store(id: string): Promise<StoreResponse> {
  const res = await fetch(`${BASE}/api/v1/stores/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_store(id: string, data: StoreRequest): Promise<StoreResponse> {
  const res = await fetch(`${BASE}/api/v1/stores/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}