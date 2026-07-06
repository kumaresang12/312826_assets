import type { UserResponse, CreateUserRequest, UpdateUserRequest, UserListParams, UserListResponse, DocumentResponse, CreateDocumentRequest, UpdateDocumentRequest, DocumentListParams, DocumentListResponse, CourseResponse, CreateCourseRequest, UpdateCourseRequest, CourseListParams, CourseListResponse, EnrollmentResponse, CreateEnrollmentRequest, UpdateEnrollmentRequest, EnrollmentListParams, EnrollmentListResponse, PaymentResponse, CreatePaymentRequest, UpdatePaymentRequest, PaymentListParams, PaymentListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UpdateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_document(data: CreateDocumentRequest): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('user_id', data.user_id);
  formData.append('document_type', data.document_type);
  formData.append('file', data.file);
  if (data.expiry_date) {
    formData.append('expiry_date', data.expiry_date);
  }
  
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_document(id: string, data: UpdateDocumentRequest): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_course(data: CreateCourseRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_course(id: string): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_course(id: string, data: UpdateCourseRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_course(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_enrollment(data: CreateEnrollmentRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_enrollment(id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_enrollment(id: string, data: UpdateEnrollmentRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_enrollment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(data: CreatePaymentRequest): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment(id: string): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_payment(id: string, data: UpdatePaymentRequest): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}