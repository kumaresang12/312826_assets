import type {
  DashboardStats,
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  ProfileResponse, ProfileUpdate,
  OnboardingStepResponse, OnboardingStepCreate, OnboardingStepUpdate, OnboardingStepsListResponse,
  OnboardingProgressResponse, OnboardingProgressUpdate, OnboardingProgressListResponse,
  CourseResponse, CourseCreate, CourseUpdate, CourseListParams, CourseListResponse,
  EnrollmentResponse, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, EnrollmentListResponse,
  DocumentResponse, DocumentCreate, DocumentUpdate, DocumentListParams, DocumentListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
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
export async function get_student(student_id: string): Promise<StudentResponse> {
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
export async function get_student_profile(student_id: string): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student_profile(student_id: string, data: ProfileUpdate): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_onboarding_steps(): Promise<OnboardingStepsListResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-steps`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_onboarding_step(step_id: string): Promise<OnboardingStepResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-steps/${step_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_onboarding_step(data: OnboardingStepCreate): Promise<OnboardingStepResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-steps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_onboarding_step(step_id: string, data: OnboardingStepUpdate): Promise<OnboardingStepResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-steps/${step_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_onboarding_step(step_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/onboarding-steps/${step_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_student_onboarding_progress(student_id: string): Promise<OnboardingProgressListResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/onboarding-progress`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student_onboarding_progress(student_id: string, step_id: string, data: OnboardingProgressUpdate): Promise<OnboardingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/onboarding-progress/${step_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreate): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdate): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment(enrollment_id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: EnrollmentCreate): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdate): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_document(document_id: string, data: DocumentUpdate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}