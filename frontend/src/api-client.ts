import type { 
  Campaign, CampaignCreate, CampaignUpdate, CampaignListParams, CampaignListResponse,
  Lead, LeadCreate, LeadUpdate, LeadListParams, LeadListResponse,
  SalesAlert, SalesAlertCreate, SalesAlertUpdate, SalesAlertListParams, SalesAlertListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_campaigns(params: CampaignListParams = {}): Promise<CampaignListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/campaigns?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_campaign(data: CampaignCreate): Promise<Campaign> {
  const res = await fetch(`${BASE}/api/v1/campaigns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_campaign(id: string): Promise<Campaign> {
  const res = await fetch(`${BASE}/api/v1/campaigns/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_campaign(id: string, data: CampaignUpdate): Promise<Campaign> {
  const res = await fetch(`${BASE}/api/v1/campaigns/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_campaign(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/campaigns/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_leads(params: LeadListParams = {}): Promise<LeadListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_lead(data: LeadCreate): Promise<Lead> {
  const res = await fetch(`${BASE}/api/v1/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_lead(id: string): Promise<Lead> {
  const res = await fetch(`${BASE}/api/v1/leads/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_lead(id: string, data: LeadUpdate): Promise<Lead> {
  const res = await fetch(`${BASE}/api/v1/leads/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_lead(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/leads/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_sales_alerts(params: SalesAlertListParams = {}): Promise<SalesAlertListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/sales-alerts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_sales_alert(data: SalesAlertCreate): Promise<SalesAlert> {
  const res = await fetch(`${BASE}/api/v1/sales-alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_sales_alert(id: string): Promise<SalesAlert> {
  const res = await fetch(`${BASE}/api/v1/sales-alerts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_sales_alert(id: string, data: SalesAlertUpdate): Promise<SalesAlert> {
  const res = await fetch(`${BASE}/api/v1/sales-alerts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}