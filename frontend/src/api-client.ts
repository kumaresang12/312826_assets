import type {
  InitiateRegistrationRequest,
  VerifyEmailRequest,
  PersonalInfoRequest,
  EducationRequest,
  ProgramInterestRequest,
  RegistrationSessionResponse,
  StudentResponse,
  StudentListResponse,
  StudentDetailResponse,
  StudentListParams,
  ProgramResponse,
  ProgramCreateRequest,
  ProgramUpdateRequest,
  ProgramListParams,
  DashboardStatsResponse,
  DashboardStatsParams,
  AdmissionsPushResponse,
  FailedSubmissionListResponse,
  FailedSubmissionParams,
  ExportParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function initiate_registration(data: InitiateRegistrationRequest): Promise<RegistrationSessionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/registrations/initiate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function verify_email(data: VerifyEmailRequest): Promise<RegistrationSessionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/registrations/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_personal_info(session_id: string, data: PersonalInfoRequest): Promise<RegistrationSessionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/registrations/${session_id}/personal-info`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_education(session_id: string, data: EducationRequest): Promise<RegistrationSessionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/registrations/${session_id}/education`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program_interest(session_id: string, data: ProgramInterestRequest): Promise<RegistrationSessionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/registrations/${session_id}/program-interest`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_registration(session_id: string): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/registrations/${session_id}/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_registration_session(session_id: string): Promise<RegistrationSessionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/registrations/${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_programs(params: ProgramListParams = {}): Promise<ProgramResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_program(data: ProgramCreateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${API_BASE}/api/v1/programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_program(program_id: string): Promise<ProgramResponse> {
  const res = await fetch(`${API_BASE}/api/v1/programs/${program_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program(program_id: string, data: ProgramUpdateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${API_BASE}/api/v1/programs/${program_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_program(program_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/programs/${program_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/admin/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentDetailResponse> {
  const res = await fetch(`${API_BASE}/api/v1/admin/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/admin/students/${student_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function retry_admissions_push(student_id: string): Promise<AdmissionsPushResponse> {
  const res = await fetch(`${API_BASE}/api/v1/admin/students/${student_id}/retry-push`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/admin/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_failed_submissions(params: FailedSubmissionParams = {}): Promise<FailedSubmissionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/admin/failed-submissions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_students(params: ExportParams = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/admin/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}