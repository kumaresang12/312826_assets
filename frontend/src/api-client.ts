import type {
  ProductResponse,
  ProductListResponse,
  ProductListParams,
  FeaturedProductsParams,
  FeaturedProductsResponse,
  BannersResponse,
  CartResponse,
  CartItemCreateRequest,
  CartItemUpdateRequest,
  OrderResponse,
  OrderListResponse,
  OrderListParams,
  OrderCreateRequest,
  UserResponse,
  UserUpdateRequest,
  CategoriesResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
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

export async function get_featured_products(params: FeaturedProductsParams = {}): Promise<FeaturedProductsResponse> {
  const q = new URLSearchParams();
  if (params.limit !== undefined) q.set('limit', String(params.limit));
  const res = await fetch(`${BASE}/api/v1/products/featured?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_product(id: string): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_banners(): Promise<BannersResponse> {
  const res = await fetch(`${BASE}/api/v1/banners`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cart(session_id: string): Promise<CartResponse> {
  const res = await fetch(`${BASE}/api/v1/cart?session_id=${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_cart_item(data: CartItemCreateRequest): Promise<CartResponse> {
  const res = await fetch(`${BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_cart_item(id: string, data: CartItemUpdateRequest): Promise<CartResponse> {
  const res = await fetch(`${BASE}/api/v1/cart/items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_cart_item(id: string): Promise<CartResponse> {
  const res = await fetch(`${BASE}/api/v1/cart/items/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clear_cart(session_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/cart/clear?session_id=${session_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_orders(params: OrderListParams): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  q.set('user_id', params.user_id);
  if (params.status) q.set('status', params.status);
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.page_size !== undefined) q.set('page_size', String(params.page_size));
  const res = await fetch(`${BASE}/api/v1/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: OrderCreateRequest): Promise<OrderResponse> {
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

export async function cancel_order(id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}/cancel`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_categories(): Promise<CategoriesResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}