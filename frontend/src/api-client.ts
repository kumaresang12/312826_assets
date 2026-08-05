import type {
  PartnerResponse, PartnerCreate, PartnerUpdate, PartnerListParams, PartnerListResponse,
  CustomerResponse, CustomerOnboardRequest, CustomerOnboardResponse, CustomerUpdate, CustomerListParams, CustomerListResponse,
  WebhookResponse, WebhookCreate, WebhookUpdate, WebhookListParams, WebhookListResponse, WebhookTestResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  return handleResponse(res);
}
export async function list_partners(params: PartnerListParams = {}): Promise<PartnerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/partners?${q}`);
  return handleResponse(res);
}
export async function create_partner(data: PartnerCreate): Promise<PartnerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/partners`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_partner(partner_id: string): Promise<PartnerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/partners/${partner_id}`);
  return handleResponse(res);
}
export async function update_partner(partner_id: string, data: PartnerUpdate): Promise<PartnerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/partners/${partner_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_partner(partner_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/partners/${partner_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/customers?${q}`);
  return handleResponse(res);
}
export async function onboard_customer(data: CustomerOnboardRequest): Promise<CustomerOnboardResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/onboard`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${customer_id}`);
  return handleResponse(res);
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${customer_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_webhooks(params: WebhookListParams = {}): Promise<WebhookListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/webhooks?${q}`);
  return handleResponse(res);
}
export async function create_webhook(data: WebhookCreate): Promise<WebhookResponse> {
  const res = await fetch(`${API_BASE}/api/v1/webhooks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_webhook(webhook_id: string): Promise<WebhookResponse> {
  const res = await fetch(`${API_BASE}/api/v1/webhooks/${webhook_id}`);
  return handleResponse(res);
}
export async function update_webhook(webhook_id: string, data: WebhookUpdate): Promise<WebhookResponse> {
  const res = await fetch(`${API_BASE}/api/v1/webhooks/${webhook_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_webhook(webhook_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/webhooks/${webhook_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function test_webhook(webhook_id: string): Promise<WebhookTestResponse> {
  const res = await fetch(`${API_BASE}/api/v1/webhooks/${webhook_id}/test`, { method: 'POST' });
  return handleResponse(res);
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  return handleResponse(res);
}