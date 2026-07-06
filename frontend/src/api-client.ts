import type { 
  TransactionListParams, 
  TransactionListResponse, 
  TransactionRequest, 
  TransactionResponse,
  GstReturnListParams,
  GstReturnListResponse,
  GstReturnRequest,
  GstReturnResponse,
  CustomerListParams,
  CustomerListResponse,
  CustomerRequest,
  CustomerResponse,
  ComplianceDashboardResponse,
  AnalyticsDashboardResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transactions(params: TransactionListParams = {}): Promise<TransactionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/transactions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_transaction(data: TransactionRequest): Promise<TransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transaction(id: string): Promise<TransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/transactions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_transaction(id: string, data: TransactionRequest): Promise<TransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/transactions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_transaction(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/transactions/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_gst_returns(params: GstReturnListParams = {}): Promise<GstReturnListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/gst-returns?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_gst_return(data: GstReturnRequest): Promise<GstReturnResponse> {
  const res = await fetch(`${BASE}/api/v1/gst-returns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_gst_return(id: string): Promise<GstReturnResponse> {
  const res = await fetch(`${BASE}/api/v1/gst-returns/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_gst_return(id: string, data: GstReturnRequest): Promise<GstReturnResponse> {
  const res = await fetch(`${BASE}/api/v1/gst-returns/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_gst_return(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/gst-returns/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function file_gst_return(id: string): Promise<GstReturnResponse> {
  const res = await fetch(`${BASE}/api/v1/gst-returns/${id}/file`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_customer(data: CustomerRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(id: string, data: CustomerRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_customer(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_compliance_dashboard(): Promise<ComplianceDashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/compliance`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_analytics_dashboard(period = 'monthly', months = 6): Promise<AnalyticsDashboardResponse> {
  const q = new URLSearchParams();
  q.set('period', period);
  q.set('months', String(months));
  const res = await fetch(`${BASE}/api/v1/dashboard/analytics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}