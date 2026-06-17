import type {
  PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams, PolicyholderListResponse, EligibilityResult,
  ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimListResponse, WorkflowAdvance,
  ApprovalResponse, ApprovalCreate, ApprovalUpdate, ApprovalListParams, ApprovalListResponse,
  PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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

export async function create_policyholder(data: PolicyholderCreate): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_policyholder(id: string): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_policyholder(id: string, data: PolicyholderUpdate): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_policyholder(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function verify_policyholder_eligibility(id: string): Promise<EligibilityResult> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${id}/verify-eligibility`, { method: 'POST' });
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

export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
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

export async function update_claim(id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_claim(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function advance_claim_workflow(id: string, data: WorkflowAdvance): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}/advance-workflow`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function create_approval(data: ApprovalCreate): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_approval(id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_approval(id: string, data: ApprovalUpdate): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment(id: string): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_payment(id: string, data: PaymentUpdate): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_claims(limit: number = 5): Promise<ClaimResponse[]> {
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-claims?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}