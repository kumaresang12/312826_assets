import type { 
  InventoryItemResponse, 
  InventoryListParams, 
  InventoryListResponse, 
  CreateInventoryItemInput,
  UpdateInventoryItemInput,
  PurchaseRequestResponse,
  PurchaseRequestListParams,
  PurchaseRequestListResponse,
  CreatePurchaseRequestInput,
  UpdatePurchaseRequestInput,
  WarehouseReceiptResponse,
  WarehouseReceiptListParams,
  WarehouseReceiptListResponse,
  CreateWarehouseReceiptInput,
  UpdateWarehouseReceiptInput,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_inventory_items(params: InventoryListParams = {}): Promise<InventoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/inventory-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_inventory_item(data: CreateInventoryItemInput): Promise<InventoryItemResponse> {
  const res = await fetch(`${BASE}/api/v1/inventory-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_inventory_item(id: string): Promise<InventoryItemResponse> {
  const res = await fetch(`${BASE}/api/v1/inventory-items/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_inventory_item(id: string, data: UpdateInventoryItemInput): Promise<InventoryItemResponse> {
  const res = await fetch(`${BASE}/api/v1/inventory-items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_inventory_item(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/inventory-items/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_purchase_requests(params: PurchaseRequestListParams = {}): Promise<PurchaseRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/purchase-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_purchase_request(data: CreatePurchaseRequestInput): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_purchase_request(id: string): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_purchase_request(id: string, data: UpdatePurchaseRequestInput): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_purchase_request(id: string, comments: string): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comments })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_purchase_request(id: string, reason: string): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_warehouse_receipts(params: WarehouseReceiptListParams = {}): Promise<WarehouseReceiptListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/warehouse-receipts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_warehouse_receipt(data: CreateWarehouseReceiptInput): Promise<WarehouseReceiptResponse> {
  const res = await fetch(`${BASE}/api/v1/warehouse-receipts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_warehouse_receipt(id: string): Promise<WarehouseReceiptResponse> {
  const res = await fetch(`${BASE}/api/v1/warehouse-receipts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_warehouse_receipt(id: string, data: UpdateWarehouseReceiptInput): Promise<WarehouseReceiptResponse> {
  const res = await fetch(`${BASE}/api/v1/warehouse-receipts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}