import type { 
  HealthResponse,
  IdentitySubmissionResponse,
  IdentitySubmissionDetailResponse,
  SubmissionHistoryResponse,
  ComplianceQueueResponse,
  NotificationListResponse,
  NotificationResponse,
  CreateVerificationInput,
  CreateBulkApprovalInput,
  BulkApprovalResponse,
  HistoryListParams,
  ComplianceQueueParams,
  NotificationListParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(formData: FormData): Promise<IdentitySubmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/identity/upload`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_submission_status(uploadId: string): Promise<IdentitySubmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/identity/status/${uploadId}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_submission_history(params: HistoryListParams = {}): Promise<SubmissionHistoryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/identity/history?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_submission_details(id: string): Promise<IdentitySubmissionDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/identity/submissions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_document(uploadId: string, data: CreateVerificationInput): Promise<IdentitySubmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance/verify/${uploadId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_compliance_queue(params: ComplianceQueueParams = {}): Promise<ComplianceQueueResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/compliance/queue?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_approve_documents(data: CreateBulkApprovalInput): Promise<BulkApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance/bulk-approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${id}/mark-read`, {
    method: 'PATCH'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}