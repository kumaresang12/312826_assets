import type { StudentListParams, StudentListResponse, StudentRequest, StudentResponse, CompanyListParams, CompanyListResponse, CompanyRequest, CompanyResponse, JobListParams, JobListResponse, JobRequest, JobResponse, ApplicationListParams, ApplicationListResponse, ApplicationRequest, ApplicationResponse, ApplicationUpdateRequest, InterviewListParams, InterviewListResponse, InterviewRequest, InterviewResponse } from './types';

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

export async function create_student(data: StudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, data: StudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_companies(params: CompanyListParams = {}): Promise<CompanyListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/companies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_company(data: CompanyRequest): Promise<CompanyResponse> {
  const res = await fetch(`${BASE}/api/v1/companies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_company(id: string): Promise<CompanyResponse> {
  const res = await fetch(`${BASE}/api/v1/companies/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_company(id: string, data: CompanyRequest): Promise<CompanyResponse> {
  const res = await fetch(`${BASE}/api/v1/companies/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_jobs(params: JobListParams = {}): Promise<JobListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_job(data: JobRequest): Promise<JobResponse> {
  const res = await fetch(`${BASE}/api/v1/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_job(id: string): Promise<JobResponse> {
  const res = await fetch(`${BASE}/api/v1/jobs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_job(id: string, data: JobRequest): Promise<JobResponse> {
  const res = await fetch(`${BASE}/api/v1/jobs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_job(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/jobs/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_application(data: ApplicationRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application(id: string, data: ApplicationUpdateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_interviews(params: InterviewListParams = {}): Promise<InterviewListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/interviews?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_interview(data: InterviewRequest): Promise<InterviewResponse> {
  const res = await fetch(`${BASE}/api/v1/interviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_interview(id: string): Promise<InterviewResponse> {
  const res = await fetch(`${BASE}/api/v1/interviews/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_interview(id: string, data: InterviewRequest): Promise<InterviewResponse> {
  const res = await fetch(`${BASE}/api/v1/interviews/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_interview(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/interviews/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}