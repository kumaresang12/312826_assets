import type {
  UploadBatchResponse,
  UploadBatchListResponse,
  UploadBatchListParams,
  StudentResponse,
  StudentDetailResponse,
  StudentListResponse,
  StudentListParams,
  StudentUpdateRequest,
  ApprovalRequest,
  RejectionRequest,
  ValidationListResponse,
  ValidationResponse,
  ValidationOverrideRequest,
  ProgramResponse,
  ProgramListResponse,
  ProgramListParams,
  ProgramCreateRequest,
  ProgramUpdateRequest,
  EnrollmentTermResponse,
  EnrollmentTermListResponse,
  EnrollmentTermListParams,
  EnrollmentTermCreateRequest,
  EnrollmentTermUpdateRequest,
  DashboardStatsResponse,
  RecentUploadsResponse,
  PendingReviewsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_upload_batches(params: UploadBatchListParams = {}): Promise<UploadBatchListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/upload-batches?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_upload_batch(file: File, uploaded_by?: string): Promise<UploadBatchResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (uploaded_by) formData.append('uploaded_by', uploaded_by);
  const res = await fetch(`${BASE}/api/v1/upload-batches`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_upload_batch(id: string): Promise<UploadBatchResponse> {
  const res = await fetch(`${BASE}/api/v1/upload-batches/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_upload_batch(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/upload-batches/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function reprocess_upload_batch(id: string): Promise<UploadBatchResponse> {
  const res = await fetch(`${BASE}/api/v1/upload-batches/${id}/reprocess`, { method: 'POST' });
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
export async function get_student(id: string): Promise<StudentDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(id: string, data: StudentUpdateRequest): Promise<StudentDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_student(id: string, data: ApprovalRequest): Promise<StudentDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_student(id: string, data: RejectionRequest): Promise<StudentDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student_validations(id: string): Promise<ValidationListResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/validations`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function override_validation(studentId: string, validationId: string, data: ValidationOverrideRequest): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${studentId}/validations/${validationId}/override`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_programs(params: ProgramListParams = {}): Promise<ProgramListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_program(data: ProgramCreateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_program(id: string): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program(id: string, data: ProgramUpdateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_program(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_enrollment_terms(params: EnrollmentTermListParams = {}): Promise<EnrollmentTermListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/enrollment-terms?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment_term(data: EnrollmentTermCreateRequest): Promise<EnrollmentTermResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollment-terms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment_term(id: string): Promise<EnrollmentTermResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollment-terms/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment_term(id: string, data: EnrollmentTermUpdateRequest): Promise<EnrollmentTermResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollment-terms/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment_term(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollment-terms/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_uploads(limit?: number): Promise<RecentUploadsResponse> {
  const q = new URLSearchParams();
  if (limit) q.set('limit', String(limit));
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-uploads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pending_reviews(limit?: number): Promise<PendingReviewsResponse> {
  const q = new URLSearchParams();
  if (limit) q.set('limit', String(limit));
  const res = await fetch(`${BASE}/api/v1/dashboard/pending-reviews?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}