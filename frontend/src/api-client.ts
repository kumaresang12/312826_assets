import type { StudentProfileCreate, StudentProfileUpdate, StudentProfileResponse, StudentProfileList, StudentProfileListParams, RegistrationStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_student_profile(data: StudentProfileCreate): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_student_profiles(params: StudentProfileListParams = {}): Promise<StudentProfileList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/student-profiles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student_profile(id: string): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/student-profiles/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student_profile(id: string, data: StudentProfileUpdate): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/student-profiles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student_profile(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/student-profiles/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_registration_stats(): Promise<RegistrationStats> {
  const res = await fetch(`${BASE}/api/v1/student-profiles/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}