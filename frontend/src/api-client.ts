import type {
  Product,
  ProductCreate,
  ProductUpdate,
  ProductListParams,
  ProductListResponse,
  Category,
  CategoryCreate,
  CategoryUpdate,
  CategoryListResponse,
  Inventory,
  InventoryUpdate,
  InventoryListParams,
  InventoryListResponse,
  Warehouse,
  WarehouseCreate,
  WarehouseUpdate,
  WarehouseListResponse,
  SyncStatus,
  TriggerSyncResponse,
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
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/products?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_product(data: ProductCreate): Promise<Product> {
  const res = await fetch(`${BASE}/api/v1/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_product(id: string): Promise<Product> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_product(id: string, data: ProductUpdate): Promise<Product> {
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

export async function get_categories(): Promise<CategoryListResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CategoryCreate): Promise<Category> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(id: string, data: CategoryUpdate): Promise<Category> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_inventory(params: InventoryListParams = {}): Promise<InventoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/inventory?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_inventory(id: string, data: InventoryUpdate): Promise<Inventory> {
  const res = await fetch(`${BASE}/api/v1/inventory/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_warehouses(): Promise<WarehouseListResponse> {
  const res = await fetch(`${BASE}/api/v1/warehouses`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_warehouse(data: WarehouseCreate): Promise<Warehouse> {
  const res = await fetch(`${BASE}/api/v1/warehouses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_warehouse(id: string, data: WarehouseUpdate): Promise<Warehouse> {
  const res = await fetch(`${BASE}/api/v1/warehouses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_warehouse(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/warehouses/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_sync_status(): Promise<SyncStatus> {
  const res = await fetch(`${BASE}/api/v1/sync/status`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function trigger_sync(): Promise<TriggerSyncResponse> {
  const res = await fetch(`${BASE}/api/v1/sync/trigger`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}