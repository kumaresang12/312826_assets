import type { 
  ProductResponse, 
  ProductCreateRequest, 
  ProductUpdateRequest, 
  ProductPatchRequest,
  ProductListParams,
  ProductListResponse,
  CategoryResponse,
  CategoryCreateRequest,
  CategoryUpdateRequest,
  InventoryResponse,
  InventoryUpdateRequest,
  InventoryListParams,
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

export async function create_product(data: ProductCreateRequest): Promise<ProductResponse> {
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

export async function update_product(id: string, data: ProductUpdateRequest): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function partial_update_product(id: string, data: ProductPatchRequest): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_product(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/products/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_categories(): Promise<CategoryResponse[]> {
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

export async function get_category(id: string): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_inventory_items(params: InventoryListParams = {}): Promise<InventoryResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/inventory?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_inventory(product_id: string, data: InventoryUpdateRequest): Promise<InventoryResponse> {
  const res = await fetch(`${BASE}/api/v1/inventory/${product_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}