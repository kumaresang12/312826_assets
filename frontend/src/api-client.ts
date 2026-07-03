import type { ContentSectionResponse, ContentSectionRequest, LeadResponse, LeadRequest, LeadUpdateRequest, LeadsListParams, LeadsListResponse, ContentListParams, AnalyticsDashboardResponse, PageViewResponse, PageViewsParams, AnalyticsParams } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_content_sections(params: ContentListParams = {}): Promise<ContentSectionResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/content?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_content_section(data: ContentSectionRequest): Promise<ContentSectionResponse> {
  const res = await fetch(`${BASE}/api/v1/content`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_content_section(id: string): Promise<ContentSectionResponse> {
  const res = await fetch(`${BASE}/api/v1/content/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_content_section(id: string, data: ContentSectionRequest): Promise<ContentSectionResponse> {
  const res = await fetch(`${BASE}/api/v1/content/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_content_section(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/content/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_leads(params: LeadsListParams = {}): Promise<LeadsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/leads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_lead(data: LeadRequest): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_lead(id: string): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_lead(id: string, data: LeadUpdateRequest): Promise<LeadResponse> {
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

export async function get_analytics_dashboard(params: AnalyticsParams = {}): Promise<AnalyticsDashboardResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_page_views(params: PageViewsParams = {}): Promise<PageViewResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/page-views?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}