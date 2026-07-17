import type { StudentResponse, StudentListParams, StudentListResponse, CreateStudentRequest, UpdateStudentRequest, CourseResponse, CourseListParams, CourseListResponse, CreateCourseRequest, UpdateCourseRequest, EnrollmentResponse, EnrollmentListParams, EnrollmentListResponse, CreateEnrollmentRequest, UpdateEnrollmentRequest, DocumentResponse, DocumentListParams, DocumentListResponse, UploadDocumentRequest, UpdateDocumentRequest } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: CreateStudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, data: UpdateStudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_student_email(id: string): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/verify-email`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
    body: JSON.stringify(data)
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

export async function upload_document(data: UploadDocumentRequest): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('student_id', data.student_id);
  formData.append('document_type', data.document_type);
  formData.append('file', data.file);
  if (data.description) formData.append('description', data.description);
  
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_document_status(id: string, data: UpdateDocumentRequest): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}