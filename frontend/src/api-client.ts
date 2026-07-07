import type {
  LoginRequest, LoginResponse, CohortResponse, CourseListResponse, CartResponse,
  AddCartItemRequest, CartItemResponse, EnrollmentResponse, EnrollmentListResponse,
  FacultyDashboardResponse, CohortListResponse, CreateCohortRequest, UpdateCohortRequest,
  CourseResponse, CreateCourseRequest, UpdateCourseRequest, UserListResponse,
  CreateUserRequest, UserResponse, ReviewEnrollmentRequest, CohortCoursesParams,
  StudentEnrollmentsParams, FacultyEnrollmentsParams, CohortsParams, AdminCoursesParams,
  UsersParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_cohort(): Promise<CohortResponse> {
  const res = await fetch(`${BASE}/api/v1/students/me/cohort`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cohort_courses(cohort_id: string, params: CohortCoursesParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/cohorts/${cohort_id}/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_cart(): Promise<CartResponse> {
  const res = await fetch(`${BASE}/api/v1/students/me/cart`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_cart_item(data: AddCartItemRequest): Promise<CartItemResponse> {
  const res = await fetch(`${BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_cart_item(item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/cart/items/${item_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_enrollment(): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/submit`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_enrollments(params: StudentEnrollmentsParams = {}): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students/me/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_faculty_dashboard(): Promise<FacultyDashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/faculty/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_faculty_enrollments(params: FacultyEnrollmentsParams = {}): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/faculty/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function review_enrollment(enrollment_id: string, data: ReviewEnrollmentRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}/review`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cohorts(params: CohortsParams = {}): Promise<CohortListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/cohorts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_cohort(data: CreateCohortRequest): Promise<CohortResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/cohorts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cohort(cohort_id: string): Promise<CohortResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/cohorts/${cohort_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_cohort(cohort_id: string, data: UpdateCohortRequest): Promise<CohortResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/cohorts/${cohort_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_courses(params: AdminCoursesParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_course(data: CreateCourseRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_course(course_id: string, data: UpdateCourseRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/courses/${course_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_users(params: UsersParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}