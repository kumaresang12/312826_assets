import type {
  StudentResponse,
  StudentDetailResponse,
  StudentCreate,
  StudentUpdate,
  StudentListParams,
  StudentListResponse,
  EmergencyContactResponse,
  EmergencyContactCreate,
  EmergencyContactUpdate,
  AddressResponse,
  AddressCreate,
  AddressUpdate,
  AuditLogListParams,
  AuditLogListResponse,
  ImportJobResponse,
  ImportJobCreate,
  ImportJobListParams,
  ImportJobListResponse,
  DashboardStatsResponse,
  DuplicateCheckRequest,
  DuplicateCheckResponse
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
export async function get_student(student_id: string): Promise<StudentDetailResponse> {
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
export async function list_student_emergency_contacts(student_id: string): Promise<EmergencyContactResponse[]> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/emergency-contacts`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_emergency_contact(student_id: string, data: EmergencyContactCreate): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/emergency-contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_emergency_contact(contact_id: string, data: EmergencyContactUpdate): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${contact_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_emergency_contact(contact_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${contact_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_student_addresses(student_id: string): Promise<AddressResponse[]> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/addresses`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_address(student_id: string, data: AddressCreate): Promise<AddressResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/addresses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_address(address_id: string, data: AddressUpdate): Promise<AddressResponse> {
  const res = await fetch(`${BASE}/api/v1/addresses/${address_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_address(address_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/addresses/${address_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_import_jobs(params: ImportJobListParams = {}): Promise<ImportJobListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/import-jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_import_job(job_id: string): Promise<ImportJobResponse> {
  const res = await fetch(`${BASE}/api/v1/import-jobs/${job_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_import_job(data: ImportJobCreate): Promise<ImportJobResponse> {
  const res = await fetch(`${BASE}/api/v1/import-jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_students(params: { status?: string; grade_level?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function check_duplicate_student(data: DuplicateCheckRequest): Promise<DuplicateCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/students/check-duplicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}