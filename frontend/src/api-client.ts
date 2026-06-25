import type { SyncJob, SyncJobCreate, SyncJobUpdate, SyncJobListResponse, SyncJobListParams, Exception, ExceptionCreate, ExceptionUpdate, ExceptionApproval, ExceptionRejection, ExceptionListResponse, ExceptionListParams, AuditLog, AuditLogListResponse, AuditLogListParams, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_sync_jobs(params: SyncJobListParams = {}): Promise<SyncJobListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/sync-jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_sync_job(data: SyncJobCreate): Promise<SyncJob> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sync_job(sync_job_id: string): Promise<SyncJob> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs/${sync_job_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_sync_job(sync_job_id: string, data: SyncJobUpdate): Promise<SyncJob> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs/${sync_job_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_sync_job(sync_job_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs/${sync_job_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function trigger_sync_job(sync_job_id: string): Promise<SyncJob> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs/${sync_job_id}/trigger`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_exceptions(params: ExceptionListParams = {}): Promise<ExceptionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/exceptions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_exception(data: ExceptionCreate): Promise<Exception> {
  const res = await fetch(`${BASE}/api/v1/exceptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exception(exception_id: string): Promise<Exception> {
  const res = await fetch(`${BASE}/api/v1/exceptions/${exception_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_exception(exception_id: string, data: ExceptionUpdate): Promise<Exception> {
  const res = await fetch(`${BASE}/api/v1/exceptions/${exception_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_exception(exception_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/exceptions/${exception_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_exception(exception_id: string, data: ExceptionApproval): Promise<Exception> {
  const res = await fetch(`${BASE}/api/v1/exceptions/${exception_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_exception(exception_id: string, data: ExceptionRejection): Promise<Exception> {
  const res = await fetch(`${BASE}/api/v1/exceptions/${exception_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_audit_log(audit_log_id: string): Promise<AuditLog> {
  const res = await fetch(`${BASE}/api/v1/audit-logs/${audit_log_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}