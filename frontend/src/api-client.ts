import type { 
  LoginResponse, 
  UserRegistrationRequest, 
  UserResponse, 
  UserUpdateRequest,
  ApplicationCreateRequest,
  ApplicationUpdateRequest,
  ApplicationResponse,
  ApplicationListParams,
  ApplicationListResponse,
  DocumentResponse,
  DocumentListParams,
  DocumentListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(credentials: { email: string; password: string }): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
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

export async function get_user_profile(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_profile(data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_application(data: ApplicationCreateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application(id: string, data: ApplicationUpdateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_application(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(formData: FormData): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_document(id: string): Promise<{ download_url: string; expires_at: string }> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}