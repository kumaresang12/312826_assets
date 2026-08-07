import type {
  Candidate, CandidateCreate, CandidateUpdate, CandidateListParams, CandidateListResponse,
  EmailTemplate, EmailTemplateCreate, EmailTemplateUpdate, EmailTemplateListParams, EmailTemplateListResponse,
  RejectionEmail, RejectionEmailCreate, RejectionEmailUpdate, RejectionEmailListParams, RejectionEmailListResponse,
  AuditLog, AuditLogListParams, AuditLogListResponse,
  DashboardStats, RecentActivityResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_candidates(params: CandidateListParams = {}): Promise<CandidateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/candidates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_candidate(id: string): Promise<Candidate> {
  const res = await fetch(`${API_BASE}/candidates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_candidate(data: CandidateCreate): Promise<Candidate> {
  const res = await fetch(`${API_BASE}/candidates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_candidate(id: string, data: CandidateUpdate): Promise<Candidate> {
  const res = await fetch(`${API_BASE}/candidates/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_candidate(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/candidates/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_email_templates(params: EmailTemplateListParams = {}): Promise<EmailTemplateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/email-templates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_email_template(id: string): Promise<EmailTemplate> {
  const res = await fetch(`${API_BASE}/email-templates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_email_template(data: EmailTemplateCreate): Promise<EmailTemplate> {
  const res = await fetch(`${API_BASE}/email-templates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_email_template(id: string, data: EmailTemplateUpdate): Promise<EmailTemplate> {
  const res = await fetch(`${API_BASE}/email-templates/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_email_template(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/email-templates/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_rejection_emails(params: RejectionEmailListParams = {}): Promise<RejectionEmailListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/rejection-emails?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_rejection_email(id: string): Promise<RejectionEmail> {
  const res = await fetch(`${API_BASE}/rejection-emails/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_rejection_email(data: RejectionEmailCreate): Promise<RejectionEmail> {
  const res = await fetch(`${API_BASE}/rejection-emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_rejection_email(id: string, data: RejectionEmailUpdate): Promise<RejectionEmail> {
  const res = await fetch(`${API_BASE}/rejection-emails/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_rejection_email(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/rejection-emails/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_rejection_email(id: string, data?: { approval_notes?: string }): Promise<RejectionEmail> {
  const res = await fetch(`${API_BASE}/rejection-emails/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_rejection_email(id: string, data: { rejection_reason: string }): Promise<RejectionEmail> {
  const res = await fetch(`${API_BASE}/rejection-emails/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_rejection_email(id: string): Promise<RejectionEmail> {
  const res = await fetch(`${API_BASE}/rejection-emails/${id}/send`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_audit_log(id: string): Promise<AuditLog> {
  const res = await fetch(`${API_BASE}/audit-logs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit: number = 10): Promise<RecentActivityResponse> {
  const res = await fetch(`${API_BASE}/dashboard/recent-activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}