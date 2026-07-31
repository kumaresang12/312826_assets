import type {
  UserRegisterRequest, UserLoginRequest, AuthResponse, UserProfileResponse,
  UserProfileUpdateRequest, AddressCreateRequest, AddressUpdateRequest, AddressResponse,
  CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse,
  ProductCreateRequest, ProductUpdateRequest, ProductResponse, ProductListParams, ProductListResponse,
  CartItemAddRequest, CartItemUpdateRequest, CartResponse,
  CheckoutSessionRequest, CheckoutSessionResponse,
  OrderResponse, OrderListParams, OrderListResponse, OrderUpdateRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function health_check(): Promise<{ status: string }> {
  return request('/api/v1/health');
}

export async function register_user(data: UserRegisterRequest): Promise<AuthResponse> {
  return request('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(data) });
}

export async function login_user(data: UserLoginRequest): Promise<AuthResponse> {
  return request('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(data) });
}

export async function logout_user(): Promise<{ message: string }> {
  return request('/api/v1/auth/logout', { method: 'POST' });
}

export async function request_password_reset(email: string): Promise<{ message: string }> {
  return request('/api/v1/auth/password-reset', { method: 'POST', body: JSON.stringify({ email }) });
}

export async function list_categories(parent_id?: string | null): Promise<CategoryResponse[]> {
  const q = new URLSearchParams();
  if (parent_id !== undefined && parent_id !== null) q.set('parent_id', parent_id);
  const qs = q.toString();
  return request(`/api/v1/categories${qs ? `?${qs}` : ''}`);
}

export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  return request('/api/v1/categories', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_category(id: string): Promise<CategoryResponse> {
  return request(`/api/v1/categories/${id}`);
}

export async function update_category(id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  return request(`/api/v1/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_category(id: string): Promise<void> {
  return request(`/api/v1/categories/${id}`, { method: 'DELETE' });
}

export async function list_products(params: ProductListParams = {}): Promise<ProductListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`/api/v1/products${qs ? `?${qs}` : ''}`);
}

export async function create_product(data: ProductCreateRequest): Promise<ProductResponse> {
  return request('/api/v1/products', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_search_suggestions(query: string): Promise<string[]> {
  return request(`/api/v1/products/search-suggestions?q=${encodeURIComponent(query)}`);
}

export async function get_product(id: string): Promise<ProductResponse> {
  return request(`/api/v1/products/${id}`);
}

export async function update_product(id: string, data: ProductUpdateRequest): Promise<ProductResponse> {
  return request(`/api/v1/products/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_product(id: string): Promise<void> {
  return request(`/api/v1/products/${id}`, { method: 'DELETE' });
}

export async function get_cart(): Promise<CartResponse> {
  return request('/api/v1/cart');
}

export async function clear_cart(): Promise<void> {
  return request('/api/v1/cart', { method: 'DELETE' });
}

export async function add_cart_item(data: CartItemAddRequest): Promise<CartResponse> {
  return request('/api/v1/cart/items', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_cart_item(id: string, data: CartItemUpdateRequest): Promise<CartResponse> {
  return request(`/api/v1/cart/items/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function remove_cart_item(id: string): Promise<void> {
  return request(`/api/v1/cart/items/${id}`, { method: 'DELETE' });
}

export async function create_checkout_session(data: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
  return request('/api/v1/checkout/session', { method: 'POST', body: JSON.stringify(data) });
}

export async function list_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`/api/v1/orders${qs ? `?${qs}` : ''}`);
}

export async function get_order(id: string): Promise<OrderResponse> {
  return request(`/api/v1/orders/${id}`);
}

export async function update_order(id: string, data: OrderUpdateRequest): Promise<OrderResponse> {
  return request(`/api/v1/orders/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function get_user_profile(): Promise<UserProfileResponse> {
  return request('/api/v1/users/profile');
}

export async function update_user_profile(data: UserProfileUpdateRequest): Promise<UserProfileResponse> {
  return request('/api/v1/users/profile', { method: 'PUT', body: JSON.stringify(data) });
}

export async function list_user_addresses(): Promise<AddressResponse[]> {
  return request('/api/v1/users/addresses');
}

export async function create_user_address(data: AddressCreateRequest): Promise<AddressResponse> {
  return request('/api/v1/users/addresses', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_user_address(id: string, data: AddressUpdateRequest): Promise<AddressResponse> {
  return request(`/api/v1/users/addresses/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_user_address(id: string): Promise<void> {
  return request(`/api/v1/users/addresses/${id}`, { method: 'DELETE' });
}