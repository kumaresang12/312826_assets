import type {
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  ProfileResponse, ProfileCreate, ProfileUpdate, ProfileListParams, ProfileListResponse,
  EmergencyContactResponse, EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactListParams, EmergencyContactListResponse,
  DocumentResponse, DocumentCreate, DocumentListParams, DocumentListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_student(student_id: string, token: string): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_profiles(params: ProfileListParams = {}): Promise<ProfileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/profiles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_profile(profile_id: string): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_profile(data: ProfileCreate): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_profile(profile_id: string, data: ProfileUpdate): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_profile(profile_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_profile(profile_id: string, terms_accepted: boolean): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ terms_accepted }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function review_profile(profile_id: string, decision: 'approved' | 'rejected', rejection_reason?: string): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, rejection_reason }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_emergency_contacts(params: EmergencyContactListParams = {}): Promise<EmergencyContactListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/emergency-contacts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_emergency_contact(contact_id: string): Promise<EmergencyContactResponse> {
  const res = await fetch(`${API_BASE}/emergency-contacts/${contact_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_emergency_contact(data: EmergencyContactCreate): Promise<EmergencyContactResponse> {
  const res = await fetch(`${API_BASE}/emergency-contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_emergency_contact(contact_id: string, data: EmergencyContactUpdate): Promise<EmergencyContactResponse> {
  const res = await fetch(`${API_BASE}/emergency-contacts/${contact_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_emergency_contact(contact_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/emergency-contacts/${contact_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_document(document_id: string, status: 'verified' | 'rejected', rejection_reason?: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents/${document_id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, rejection_reason }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}