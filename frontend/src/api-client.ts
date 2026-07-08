export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  StudentRegistrationRequest,
  StudentResponse,
  DocumentUploadRequest,
  DocumentResponse,
  ChecklistResponse,
  SubmissionResponse,
  AdminLoginRequest,
  RefreshTokenRequest,
  AuthResponse,
  SubmissionsListResponse,
  SubmissionsListParams,
  SubmissionDetailResponse,
  ReviewSubmissionRequest,
  DashboardStatsResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_student(data: StudentRegistrationRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(studentId: string, data: DocumentUploadRequest): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', data.file);
  formData.append('document_type', data.document_type);

  const res = await fetch(`${BASE}/api/v1/submissions/${studentId}/upload`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_submission_checklist(studentId: string): Promise<ChecklistResponse> {
  const res = await fetch(`${BASE}/api/v1/submissions/${studentId}/checklist`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function finalize_submission(studentId: string): Promise<SubmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/submissions/${studentId}/finalize`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function admin_login(data: AdminLoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function refresh_token(data: RefreshTokenRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_submissions(params: SubmissionsListParams = {}): Promise<SubmissionsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });

  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/admin/submissions?${q}`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_submission_details(submissionId: string): Promise<SubmissionDetailResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/admin/submissions/${submissionId}`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_review(submissionId: string, data: ReviewSubmissionRequest): Promise<SubmissionResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/admin/submissions/${submissionId}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function download_document(documentId: string): Promise<Blob> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/admin/documents/${documentId}/download`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/admin/dashboard/stats`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}