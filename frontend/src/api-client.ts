import type {
  StudentResponse,
  StudentCreate,
  StudentUpdate,
  StudentListParams,
  StudentListResponse,
  ValidationErrorResponse,
  ValidationErrorUpdate,
  ValidationErrorListParams,
  ValidationErrorListResponse,
  ValidationResultResponse,
  ExportBatchResponse,
  ExportBatchCreate,
  ExportBatchListParams,
  ExportBatchListResponse,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function validate_student(student_id: string): Promise<ValidationResultResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/validate`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_validation_errors(params: ValidationErrorListParams = {}): Promise<ValidationErrorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validation-errors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation_error(error_id: string): Promise<ValidationErrorResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-errors/${error_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation_error(error_id: string, data: ValidationErrorUpdate): Promise<ValidationErrorResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-errors/${error_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_export_batches(params: ExportBatchListParams = {}): Promise<ExportBatchListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/export-batches?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_export_batch(batch_id: string): Promise<ExportBatchResponse> {
  const res = await fetch(`${BASE}/api/v1/export-batches/${batch_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_export_batch(data?: ExportBatchCreate): Promise<ExportBatchResponse> {
  const res = await fetch(`${BASE}/api/v1/export-batches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function retry_export_batch(batch_id: string): Promise<ExportBatchResponse> {
  const res = await fetch(`${BASE}/api/v1/export-batches/${batch_id}/retry`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}