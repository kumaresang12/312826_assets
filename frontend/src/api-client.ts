import type { 
  PatientResponse, 
  PatientRequest, 
  PatientListParams, 
  PatientListResponse,
  InvoiceResponse, 
  InvoiceRequest, 
  InvoiceListParams, 
  InvoiceListResponse,
  ClaimResponse, 
  ClaimRequest, 
  ClaimListParams, 
  ClaimListResponse,
  RevenueDashboardResponse 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(id: string, data: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/invoices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_invoice(data: InvoiceRequest): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_invoice(id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_invoice(id: string, data: InvoiceRequest): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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

export async function update_claim(id: string, data: ClaimRequest): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_claim(id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_revenue_dashboard(period: string = '30d'): Promise<RevenueDashboardResponse> {
  const q = new URLSearchParams({ period });
  const res = await fetch(`${BASE}/api/v1/revenue-dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}