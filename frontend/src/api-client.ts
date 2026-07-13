export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  ClaimRequest, 
  ClaimUpdateRequest, 
  ClaimResponse, 
  ClaimListParams, 
  ClaimListResponse,
  PolicyRequest,
  PolicyResponse,
  PolicyListParams,
  PolicyListResponse,
  AuditLogListParams,
  AuditLogListResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_claim(data: ClaimRequest): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_claim(id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_claim(id: string, data: ClaimUpdateRequest): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function process_claim(id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}/process`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_policies(params: PolicyListParams = {}): Promise<PolicyListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/policies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_policy(data: PolicyRequest): Promise<PolicyResponse> {
  const res = await fetch(`${BASE}/api/v1/policies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_policy(id: string): Promise<PolicyResponse> {
  const res = await fetch(`${BASE}/api/v1/policies/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}