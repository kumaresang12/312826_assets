import type {
  ApplicationCreateRequest,
  ApplicationUpdateRequest,
  ApplicationResponse,
  ApplicationListResponse,
  ApplicationListParams,
  PaginatedResponse,
  ReviewActionRequest,
  ProgramCreateRequest,
  ProgramUpdateRequest,
  ProgramResponse,
  ProgramListParams,
  DocumentCreateRequest,
  DocumentResponse,
  DocumentListParams,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: ApplicationListParams = {}): Promise<PaginatedResponse<ApplicationListResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${API}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${API}/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(id: string, data: ApplicationUpdateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${API}/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(id: string): Promise<void> {
  const res = await fetch(`${API}/applications/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${API}/applications/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function review_application(id: string, data: ReviewActionRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${API}/applications/${id}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_programs(params: ProgramListParams = {}): Promise<PaginatedResponse<ProgramResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_program(data: ProgramCreateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${API}/programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_program(id: string): Promise<ProgramResponse> {
  const res = await fetch(`${API}/programs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program(id: string, data: ProgramUpdateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${API}/programs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_program(id: string): Promise<void> {
  const res = await fetch(`${API}/programs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_documents(params: DocumentListParams): Promise<PaginatedResponse<DocumentResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(data: DocumentCreateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${API}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API}/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${API}/documents/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}