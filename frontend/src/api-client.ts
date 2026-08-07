import type {
  PurchaseRequestCreate, PurchaseRequestUpdate, PurchaseRequestResponse, PurchaseRequestListParams, PurchaseRequestListResponse, ApprovalAction,
  VendorCreate, VendorUpdate, VendorResponse, VendorListParams, VendorListResponse,
  PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse, PurchaseOrderListParams, PurchaseOrderListResponse, AcknowledgeInput, GoodsReceiptCreate,
  CostCenterCreate, CostCenterUpdate, CostCenterResponse, CostCenterListParams, CostCenterListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_purchase_requests(params: PurchaseRequestListParams = {}): Promise<PurchaseRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/purchase-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_purchase_request(data: PurchaseRequestCreate): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${API}/purchase-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_purchase_request(id: string): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${API}/purchase-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_purchase_request(id: string, data: PurchaseRequestUpdate): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${API}/purchase-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_purchase_request(id: string): Promise<void> {
  const res = await fetch(`${API}/purchase-requests/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_purchase_request(id: string): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${API}/purchase-requests/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_purchase_request(id: string, data: ApprovalAction): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${API}/purchase-requests/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_purchase_request(id: string, data: ApprovalAction): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${API}/purchase-requests/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_vendors(params: VendorListParams = {}): Promise<VendorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/vendors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_vendor(data: VendorCreate): Promise<VendorResponse> {
  const res = await fetch(`${API}/vendors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_vendor(id: string): Promise<VendorResponse> {
  const res = await fetch(`${API}/vendors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_vendor(id: string, data: VendorUpdate): Promise<VendorResponse> {
  const res = await fetch(`${API}/vendors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_vendor(id: string): Promise<void> {
  const res = await fetch(`${API}/vendors/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_purchase_orders(params: PurchaseOrderListParams = {}): Promise<PurchaseOrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/purchase-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_purchase_order(data: PurchaseOrderCreate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API}/purchase-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_purchase_order(id: string): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API}/purchase-orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_purchase_order(id: string, data: PurchaseOrderUpdate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API}/purchase-orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_purchase_order(id: string): Promise<void> {
  const res = await fetch(`${API}/purchase-orders/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function issue_purchase_order(id: string): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API}/purchase-orders/${id}/issue`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function acknowledge_purchase_order(id: string, data: AcknowledgeInput): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API}/purchase-orders/${id}/acknowledge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function receive_purchase_order(id: string, data: GoodsReceiptCreate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API}/purchase-orders/${id}/receive`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_cost_centers(params: CostCenterListParams = {}): Promise<CostCenterListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/cost-centers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_cost_center(data: CostCenterCreate): Promise<CostCenterResponse> {
  const res = await fetch(`${API}/cost-centers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_cost_center(id: string): Promise<CostCenterResponse> {
  const res = await fetch(`${API}/cost-centers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_cost_center(id: string, data: CostCenterUpdate): Promise<CostCenterResponse> {
  const res = await fetch(`${API}/cost-centers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_cost_center(id: string): Promise<void> {
  const res = await fetch(`${API}/cost-centers/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}