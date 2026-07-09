import type {
  CandidateCreate,
  CandidateUpdate,
  CandidateResponse,
  CandidateListParams,
  CandidateListResponse,
  DocumentResponse,
  DocumentListParams,
  DocumentListResponse,
  ApprovalResponse,
  ApprovalListParams,
  ApprovalListResponse,
  AssetCreate,
  AssetUpdate,
  AssetResponse,
  AssetListParams,
  AssetListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_candidates(params: CandidateListParams = {}): Promise<CandidateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/candidates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_candidate(data: CandidateCreate): Promise<CandidateResponse> {
  const res = await fetch(`${BASE}/api/v1/candidates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_candidate(id: string): Promise<CandidateResponse> {
  const res = await fetch(`${BASE}/api/v1/candidates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_candidate(id: string, data: CandidateUpdate): Promise<CandidateResponse> {
  const res = await fetch(`${BASE}/api/v1/candidates/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(formData: FormData): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function validate_document(id: string, data: { validation_status: 'valid' | 'invalid'; notes?: string }): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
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

export async function approve_workflow(id: string, data: { comments?: string }): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_workflow(id: string, data: { rejection_reason: string; comments?: string }): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assets(params: AssetListParams = {}): Promise<AssetListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/assets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_asset(data: AssetCreate): Promise<AssetResponse> {
  const res = await fetch(`${BASE}/api/v1/assets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_asset(id: string): Promise<AssetResponse> {
  const res = await fetch(`${BASE}/api/v1/assets/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_asset(id: string, data: AssetUpdate): Promise<AssetResponse> {
  const res = await fetch(`${BASE}/api/v1/assets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function allocate_asset(id: string, data: { candidate_id: string; notes?: string }): Promise<AssetResponse> {
  const res = await fetch(`${BASE}/api/v1/assets/${id}/allocate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}