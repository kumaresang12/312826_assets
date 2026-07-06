import type { 
  CustomerCreateRequest, 
  CustomerUpdateRequest, 
  CustomerResponse, 
  CustomerListParams, 
  CustomerListResponse,
  CustomerExportResponse,
  GdprConsentUpdateRequest,
  GdprConsentResponse,
  GdprConsentListParams,
  GdprConsentListResponse,
  AuditLogListParams,
  AuditLogListResponse,
  OtpSendRequest,
  OtpSendResponse,
  OtpVerifyRequest,
  OtpVerifyResponse,
  EmailVerifyRequest,
  EmailVerifyResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_otp(data: OtpSendRequest): Promise<OtpSendResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_otp(data: OtpVerifyRequest): Promise<OtpVerifyResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_customer(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function export_customer_data(id: string, format: 'json' | 'csv' = 'json'): Promise<CustomerExportResponse> {
  const q = new URLSearchParams({ format });
  const res = await fetch(`${BASE}/api/v1/customers/${id}/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_customer_email(id: string, data: EmailVerifyRequest): Promise<EmailVerifyResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_gdpr_consents(params: GdprConsentListParams = {}): Promise<GdprConsentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/gdpr/consents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_gdpr_consent(id: string, data: GdprConsentUpdateRequest): Promise<GdprConsentResponse> {
  const res = await fetch(`${BASE}/api/v1/gdpr/consents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit/logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}