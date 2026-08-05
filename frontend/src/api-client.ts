import type { 
  JobRequisitionRequest, JobRequisitionResponse, JobRequisitionListParams, JobRequisitionListResponse,
  ApplicationRequest, ApplicationResponse, ApplicationListParams, ApplicationListResponse,
  InterviewRequest, InterviewResponse, InterviewListParams, InterviewListResponse,
  OfferRequest, OfferResponse, OfferListParams, OfferListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_job_requisitions(params: JobRequisitionListParams = {}): Promise<JobRequisitionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/job-requisitions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_job_requisition(data: JobRequisitionRequest): Promise<JobRequisitionResponse> {
  const res = await fetch(`${BASE}/api/v1/job-requisitions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_job_requisition(id: string): Promise<JobRequisitionResponse> {
  const res = await fetch(`${BASE}/api/v1/job-requisitions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_job_requisition(id: string, data: JobRequisitionRequest): Promise<JobRequisitionResponse> {
  const res = await fetch(`${BASE}/api/v1/job-requisitions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_job_requisition(id: string, data: { comments: string }): Promise<JobRequisitionResponse> {
  const res = await fetch(`${BASE}/api/v1/job-requisitions/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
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

export async function update_application(id: string, data: ApplicationRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function screen_application(id: string, data: { screening_status: 'APPROVED' | 'REJECTED' | 'PENDING_INFO'; screening_score: number; screening_comments: string }): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}/screening`, {
    method: 'POST',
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

export async function submit_interview_feedback(id: string, data: { technical_rating?: number; communication_rating?: number; problem_solving_rating?: number; cultural_fit_rating?: number; overall_rating: number; recommendation: 'STRONG_PASS' | 'PASS' | 'BORDERLINE' | 'WEAK' | 'STRONG_REJECT'; comments: string; evidence?: string }): Promise<InterviewResponse> {
  const res = await fetch(`${BASE}/api/v1/interviews/${id}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_offers(params: OfferListParams = {}): Promise<OfferListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/offers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_offer(data: OfferRequest): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_offer(id: string): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_offer(id: string, data: OfferRequest): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_offer(id: string, data: { decision: 'APPROVED' | 'REJECTED' | 'CONDITIONAL'; comments: string; conditions?: string }): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function respond_to_offer(id: string, data: { response: 'ACCEPTED' | 'DECLINED'; comments?: string }): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${id}/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}