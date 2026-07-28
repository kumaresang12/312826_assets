export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  IncidentResponse, 
  IncidentListParams, 
  IncidentListResponse,
  KbDraftResponse,
  KbDraftCreateRequest,
  KbDraftUpdateRequest,
  KbDraftListParams,
  KbDraftListResponse,
  MetricsResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incident(id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_kb_drafts(params: KbDraftListParams = {}): Promise<KbDraftListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/kb-drafts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_kb_draft(data: KbDraftCreateRequest): Promise<KbDraftResponse> {
  const res = await fetch(`${BASE}/api/v1/kb-drafts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_kb_draft(id: string): Promise<KbDraftResponse> {
  const res = await fetch(`${BASE}/api/v1/kb-drafts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_kb_draft(id: string, data: KbDraftUpdateRequest): Promise<KbDraftResponse> {
  const res = await fetch(`${BASE}/api/v1/kb-drafts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_kb_draft(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/kb-drafts/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_metrics(params: { date_from?: string; date_to?: string } = {}): Promise<MetricsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}