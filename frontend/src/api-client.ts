import type {
  AuthResponse,
  StudentDashboard,
  GradesList,
  Transcript,
  StudentsList,
  Student,
  UpdateStudentRequest,
  UploadsList,
  Upload,
  UploadResult,
  AdminDashboard,
  PublicationReport,
  StudentGradesParams,
  AdminStudentsParams,
  UploadHistoryParams,
  PublicationHistoryParams,
  LoginRequest,
  ResetPasswordRequest,
  PublishRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function reset_password(request: ResetPasswordRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_dashboard(): Promise<StudentDashboard> {
  const res = await fetch(`${BASE}/api/v1/students/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_grades(params: StudentGradesParams = {}): Promise<GradesList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students/grades?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_transcript(): Promise<Transcript> {
  const res = await fetch(`${BASE}/api/v1/students/transcript`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function download_transcript_pdf(): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/students/transcript/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_admin_students(params: AdminStudentsParams = {}): Promise<StudentsList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_student_detail(id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/admin/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_admin_student(id: string, request: UpdateStudentRequest): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/admin/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function admin_reset_student_password(id: string): Promise<{ message: string; temporary_password: string }> {
  const res = await fetch(`${BASE}/api/v1/admin/students/${id}/reset-password`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_results_file(formData: FormData): Promise<UploadResult> {
  const res = await fetch(`${BASE}/api/v1/admin/uploads`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_upload_history(params: UploadHistoryParams = {}): Promise<UploadsList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/uploads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_upload_detail(id: string): Promise<Upload> {
  const res = await fetch(`${BASE}/api/v1/admin/uploads/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function publish_upload(id: string, request: PublishRequest): Promise<Upload> {
  const res = await fetch(`${BASE}/api/v1/admin/uploads/${id}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_dashboard(): Promise<AdminDashboard> {
  const res = await fetch(`${BASE}/api/v1/admin/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_publication_history_report(params: PublicationHistoryParams = {}): Promise<PublicationReport> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/reports/publication-history?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}