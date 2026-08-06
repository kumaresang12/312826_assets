export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
import type { 
  PurchaseRequestCreate, 
  PurchaseRequestUpdate, 
  PurchaseRequestResponse, 
  PurchaseRequestListParams, 
  PurchaseRequestListResponse,
  ApprovalDecision,
  ApprovalResponse,
  ApprovalListParams,
  ApprovalListResponse,
  PurchaseOrderCreate,
  PurchaseOrderUpdate,
  PurchaseOrderResponse,
  PurchaseOrderListParams,
  PurchaseOrderListResponse,
  VendorCreate,
  VendorUpdate,
  VendorResponse,
  VendorListParams,
  VendorListResponse,
  HealthResponse
} from './types';

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function create_purchase_request(data: PurchaseRequestCreate): Promise<PurchaseRequestResponse> {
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

export async function update_purchase_request(id: string, data: PurchaseRequestUpdate): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_purchase_request(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_purchase_request(id: string): Promise<PurchaseRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-requests/${id}/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_approval(id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_request(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_request(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_purchase_orders(params: PurchaseOrderListParams = {}): Promise<PurchaseOrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/purchase-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_purchase_order(data: PurchaseOrderCreate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_purchase_order(id: string): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_purchase_order(id: string, data: PurchaseOrderUpdate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vendors(params: VendorListParams = {}): Promise<VendorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/vendors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_vendor(data: VendorCreate): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vendor(id: string): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_vendor(id: string, data: VendorUpdate): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_vendor(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}