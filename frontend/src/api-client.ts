export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  UserRequest, 
  UserResponse, 
  UsersListResponse, 
  UsersListParams,
  CourseRequest, 
  CourseResponse, 
  CoursesListResponse, 
  CoursesListParams,
  EnrollmentRequest, 
  EnrollmentResponse, 
  EnrollmentsListResponse, 
  EnrollmentsListParams,
  EnrollmentUpdateRequest,
  WishlistItemRequest, 
  WishlistItemResponse, 
  WishlistListResponse, 
  WishlistListParams,
  MessageResponse, 
  MessagesListResponse, 
  MessagesListParams 
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_users(params: UsersListParams = {}): Promise<UsersListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(user: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(user_id: string, user: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_courses(params: CoursesListParams = {}): Promise<CoursesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_course(course: CourseRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(course),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_course(course_id: string): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_course(course_id: string, course: CourseRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(course),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_enrollments(params: EnrollmentsListParams = {}): Promise<EnrollmentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_enrollment(enrollment: EnrollmentRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(enrollment),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_enrollment(enrollment_id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_enrollment(enrollment_id: string, enrollment: EnrollmentUpdateRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(enrollment),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_wishlist(params: WishlistListParams): Promise<WishlistListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/wishlist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_to_wishlist(item: WishlistItemRequest): Promise<WishlistItemResponse> {
  const res = await fetch(`${BASE}/api/v1/wishlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_from_wishlist(item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/wishlist/${item_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_messages(params: MessagesListParams): Promise<MessagesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/messages?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_message_read(message_id: string): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/messages/${message_id}/read`, {
    method: 'PUT',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}