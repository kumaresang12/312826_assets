import type {
  Patient, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, EligibilityResult,
  Claim, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimListResponse, ClaimSubmissionResult,
  ClaimLineItem, ClaimLineItemCreate, ClaimLineItemUpdate, ClaimLineItemListResponse,
  Payment, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentListResponse,
  Denial, DenialUpdate, DenialListParams, DenialListResponse, AppealCreate,
  DashboardSummary, ClaimsTrend, DenialAnalysis
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientCreate): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(patient_id: string): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(patient_id: string, data: PatientUpdate): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function verify_patient_eligibility(patient_id: string): Promise<EligibilityResult> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}/verify-eligibility`, { method: 'POST' });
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

export async function create_claim(data: ClaimCreate): Promise<Claim> {
  const res = await fetch(`${BASE}/api/v1/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_claim(claim_id: string): Promise<Claim> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<Claim> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_claim(claim_id: string): Promise<ClaimSubmissionResult> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_claim_line_items(claim_id: string): Promise<ClaimLineItemListResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/line-items`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_claim_line_item(claim_id: string, data: ClaimLineItemCreate): Promise<ClaimLineItem> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/line-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_claim_line_item(claim_id: string, line_item_id: string, data: ClaimLineItemUpdate): Promise<ClaimLineItem> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/line-items/${line_item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_claim_line_item(claim_id: string, line_item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/line-items/${line_item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_payment(data: PaymentCreate): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment(payment_id: string): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_payment(payment_id: string, data: PaymentUpdate): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reconcile_payment(payment_id: string): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}/reconcile`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_denials(params: DenialListParams = {}): Promise<DenialListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/denials?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_denial(denial_id: string): Promise<Denial> {
  const res = await fetch(`${BASE}/api/v1/denials/${denial_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_denial(denial_id: string, data: DenialUpdate): Promise<Denial> {
  const res = await fetch(`${BASE}/api/v1/denials/${denial_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_denial_appeal(denial_id: string, data: AppealCreate): Promise<Denial> {
  const res = await fetch(`${BASE}/api/v1/denials/${denial_id}/appeal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_claims_trend(period: '7d' | '30d' | '90d' = '30d'): Promise<ClaimsTrend> {
  const res = await fetch(`${BASE}/api/v1/dashboard/claims-trend?period=${period}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_denial_analysis(): Promise<DenialAnalysis> {
  const res = await fetch(`${BASE}/api/v1/dashboard/denial-analysis`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}