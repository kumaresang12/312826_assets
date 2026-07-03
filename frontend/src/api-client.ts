import type { 
  RegisterRequest, 
  EmailVerifyRequest, 
  LoginRequest, 
  LoginResponse, 
  User, 
  UserProfile, 
  UpdateProfileRequest, 
  UserPreferences, 
  UpdatePreferencesRequest,
  Course,
  CoursesResponse,
  Enrollment,
  CreateEnrollmentRequest,
  EnrollmentsResponse,
  DashboardData
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: RegisterRequest): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: EmailVerifyRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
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

export async function get_user_profile(id: string): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/v1/users/${id}/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_profile(id: string, data: UpdateProfileRequest): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/v1/users/${id}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_preferences(id: string): Promise<UserPreferences> {
  const res = await fetch(`${BASE}/api/v1/users/${id}/preferences`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_preferences(id: string, data: UpdatePreferencesRequest): Promise<UserPreferences> {
  const res = await fetch(`${BASE}/api/v1/users/${id}/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface CourseListParams {
  department?: string;
  semester?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export async function get_courses(params: CourseListParams = {}): Promise<CoursesResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_course(id: string): Promise<Course> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface EnrollmentListParams {
  user_id: string;
  status?: string[];
}

export async function get_user_enrollments(params: EnrollmentListParams): Promise<EnrollmentsResponse> {
  const q = new URLSearchParams();
  q.set('user_id', params.user_id);
  if (params.status) {
    params.status.forEach(s => q.append('status', s));
  }
  const res = await fetch(`${BASE}/api/v1/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_enrollment(data: CreateEnrollmentRequest): Promise<Enrollment> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_enrollment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_data(user_id: string): Promise<DashboardData> {
  const q = new URLSearchParams();
  q.set('user_id', user_id);
  const res = await fetch(`${BASE}/api/v1/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}