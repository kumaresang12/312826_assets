import type { 
  RestaurantListParams, 
  RestaurantListResponse, 
  Restaurant, 
  RestaurantCreate, 
  RestaurantUpdate,
  MenuItemListParams,
  MenuItemListResponse,
  MenuItem,
  MenuItemCreate,
  MenuItemUpdate,
  OrderListParams,
  OrderListResponse,
  Order,
  OrderCreate,
  OrderUpdate,
  UserListParams,
  UserListResponse,
  User,
  UserCreate,
  UserUpdate
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{status: string}> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurants(params: RestaurantListParams = {}): Promise<RestaurantListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/restaurants?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_restaurant(data: RestaurantCreate): Promise<Restaurant> {
  const res = await fetch(`${BASE}/api/v1/restaurants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurant(id: string): Promise<Restaurant> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_restaurant(id: string, data: RestaurantUpdate): Promise<Restaurant> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_restaurant(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_menu_items(params: MenuItemListParams = {}): Promise<MenuItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/menu-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_menu_item(data: MenuItemCreate): Promise<MenuItem> {
  const res = await fetch(`${BASE}/api/v1/menu-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_menu_item(id: string): Promise<MenuItem> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_menu_item(id: string, data: MenuItemUpdate): Promise<MenuItem> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_menu_item(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/menu-items/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: OrderCreate): Promise<Order> {
  const res = await fetch(`${BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(id: string): Promise<Order> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order(id: string, data: OrderUpdate): Promise<Order> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}