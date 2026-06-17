import type {
  ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimListResponse,
  PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams, PolicyholderListResponse,
  DocumentResponse, DocumentCreate, DocumentListParams, DocumentListResponse,
  ApprovalResponse, ApprovalCreate, ApprovalUpdate, ApprovalListParams, ApprovalListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_policyholders(params: PolicyholderListParams = {}): Promise<PolicyholderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/policyholders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_policyholder(policyholder_id: string): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_policyholder(data: PolicyholderCreate): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_policyholder(policyholder_id: string, data: PolicyholderUpdate): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_policyholder(policyholder_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_approval(approval_id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${approval_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_approval(data: ApprovalCreate): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_approval(approval_id: string, data: ApprovalUpdate): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${approval_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}