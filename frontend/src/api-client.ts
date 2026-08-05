import type {
  ProcurementRequestResponse, ProcurementRequestCreate, ProcurementRequestUpdate,
  ProcurementRequestListParams, ProcurementRequestListResponse,
  ApprovalResponse, ApprovalDecision, ApprovalListParams, ApprovalListResponse,
  PurchaseOrderResponse, PurchaseOrderCreate, PurchaseOrderUpdate,
  PurchaseOrderListParams, PurchaseOrderListResponse, DeliveryReceipt,
  VendorResponse, VendorCreate, VendorUpdate, VendorListParams, VendorListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_procurement_requests(params: ProcurementRequestListParams = {}): Promise<ProcurementRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/procurement-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_procurement_request(data: ProcurementRequestCreate): Promise<ProcurementRequestResponse> {
  const res = await fetch(`${API_BASE}/procurement-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_procurement_request(id: string): Promise<ProcurementRequestResponse> {
  const res = await fetch(`${API_BASE}/procurement-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_procurement_request(id: string, data: ProcurementRequestUpdate): Promise<ProcurementRequestResponse> {
  const res = await fetch(`${API_BASE}/procurement-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_procurement_request(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/procurement-requests/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_procurement_request(id: string): Promise<ProcurementRequestResponse> {
  const res = await fetch(`${API_BASE}/procurement-requests/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval(id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_request(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_request(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_purchase_orders(params: PurchaseOrderListParams = {}): Promise<PurchaseOrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/purchase-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_purchase_order(data: PurchaseOrderCreate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API_BASE}/purchase-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_purchase_order(id: string): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API_BASE}/purchase-orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_purchase_order(id: string, data: PurchaseOrderUpdate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API_BASE}/purchase-orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_purchase_order(id: string): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API_BASE}/purchase-orders/${id}/send`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function receive_purchase_order(id: string, data: DeliveryReceipt): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${API_BASE}/purchase-orders/${id}/receive`, {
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
  const res = await fetch(`${API_BASE}/vendors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_vendor(data: VendorCreate): Promise<VendorResponse> {
  const res = await fetch(`${API_BASE}/vendors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_vendor(id: string): Promise<VendorResponse> {
  const res = await fetch(`${API_BASE}/vendors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_vendor(id: string, data: VendorUpdate): Promise<VendorResponse> {
  const res = await fetch(`${API_BASE}/vendors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_vendor(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/vendors/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}