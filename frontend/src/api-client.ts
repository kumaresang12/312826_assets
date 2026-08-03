import type { 
  UserRegistrationRequest, 
  LoginRequest, 
  LoginResponse, 
  EmailVerificationRequest, 
  UserResponse,
  StudentProfileRequest, 
  StudentProfileResponse, 
  ApplicationRequest, 
  ApplicationResponse, 
  ApplicationDecisionRequest,
  DocumentResponse, 
  ProgramRequest, 
  ProgramResponse, 
  AnalyticsResponse,
  ApplicationListResponse,
  AdminApplicationResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: UserRegistrationRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: EmailVerificationRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_profile(): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/students/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student_profile(data: StudentProfileRequest): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/students/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student_profile(data: StudentProfileRequest): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/students/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_applications(params: { status?: string } = {}): Promise<ApplicationResponse[]> {
  const q = new URLSearchParams();
  if (params.status) q.set('status', params.status);
  const res = await fetch(`${BASE}/api/v1/students/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_application(data: ApplicationRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/students/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/students/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application(id: string, data: ApplicationRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/students/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/students/applications/${id}/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_documents(): Promise<DocumentResponse[]> {
  const res = await fetch(`${BASE}/api/v1/students/documents`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(file: File, document_type: string): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('document_type', document_type);
  
  const res = await fetch(`${BASE}/api/v1/students/documents`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/documents/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_programs(params: { category?: string; duration_months?: number; search?: string } = {}): Promise<ProgramResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_program(id: string): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_applications(params: { status?: string; program_id?: string; page?: number; page_size?: number } = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_application(id: string): Promise<AdminApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function make_application_decision(id: string, data: ApplicationDecisionRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/applications/${id}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_programs(): Promise<ProgramResponse[]> {
  const res = await fetch(`${BASE}/api/v1/admin/programs`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_program(data: ProgramRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_program(id: string, data: ProgramRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/programs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_program(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/admin/programs/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_analytics(params: { start_date?: string; end_date?: string } = {}): Promise<AnalyticsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/analytics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}