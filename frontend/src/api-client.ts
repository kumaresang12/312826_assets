import type {
  StudentLookupRequest,
  StudentResultResponse,
  ResultsListParams,
  ResultsListResponse,
  ResultPublicationRequest,
  ResultPublicationResponse,
  ValidationResponse,
  PublishRequest,
  AuditLogsParams,
  AuditLogsResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function lookup_student_result(data: StudentLookupRequest): Promise<StudentResultResponse> {
  const res = await fetch(`${BASE}/api/v1/students/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_results(params: ResultsListParams = {}): Promise<ResultsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_result_publication(data: ResultPublicationRequest): Promise<ResultPublicationResponse> {
  const res = await fetch(`${BASE}/api/v1/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_result_publication(id: string): Promise<ResultPublicationResponse> {
  const res = await fetch(`${BASE}/api/v1/results/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_result_publication(id: string, data: ResultPublicationRequest): Promise<ResultPublicationResponse> {
  const res = await fetch(`${BASE}/api/v1/results/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_result_publication(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/results/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function upload_csv_file(id: string, file: File): Promise<ValidationResponse> {
  const formData = new FormData();
  formData.append('file', file);
  
  const res = await fetch(`${BASE}/api/v1/results/${id}/upload`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function validate_result_data(id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/results/${id}/validate`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function publish_results(id: string, data?: PublishRequest): Promise<ResultPublicationResponse> {
  const res = await fetch(`${BASE}/api/v1/results/${id}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function unpublish_results(id: string): Promise<ResultPublicationResponse> {
  const res = await fetch(`${BASE}/api/v1/results/${id}/unpublish`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogsParams = {}): Promise<AuditLogsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}