import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse, VerificationResponse, VerificationCreate, VerificationUpdate, VerificationListParams, VerificationListResponse, ConsentResponse, ConsentCreate, ConsentUpdate, ConsentListParams, ConsentListResponse, AuditLogResponse, AuditLogListParams, AuditLogListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams<T extends object>(params: T): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function send_activation_email(student_id: string): Promise<{ message: string; expires_at: string }> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/send-activation`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_verifications(params: VerificationListParams = {}): Promise<VerificationListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/verifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_verification(verification_id: string): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/verifications/${verification_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_verification(data: VerificationCreate): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/verifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_verification(verification_id: string, data: VerificationUpdate): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/verifications/${verification_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_consents(params: ConsentListParams = {}): Promise<ConsentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/consents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_consent(consent_id: string): Promise<ConsentResponse> {
  const res = await fetch(`${BASE}/api/v1/consents/${consent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_consent(data: ConsentCreate): Promise<ConsentResponse> {
  const res = await fetch(`${BASE}/api/v1/consents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_consent(consent_id: string, data: ConsentUpdate): Promise<ConsentResponse> {
  const res = await fetch(`${BASE}/api/v1/consents/${consent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function revoke_consent(consent_id: string, revocation_reason: string): Promise<ConsentResponse> {
  const res = await fetch(`${BASE}/api/v1/consents/${consent_id}/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ revocation_reason }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_audit_log(audit_log_id: string): Promise<AuditLogResponse> {
  const res = await fetch(`${BASE}/api/v1/audit-logs/${audit_log_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}