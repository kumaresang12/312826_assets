export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  CandidateRequest,
  CandidateResponse,
  CandidateListParams,
  CandidateListResponse,
  PositionRequest,
  PositionResponse,
  PositionListParams,
  PositionListResponse,
  InterviewRequest,
  InterviewResponse,
  InterviewListParams,
  InterviewListResponse,
  DashboardMetrics
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_candidates(params: CandidateListParams = {}): Promise<CandidateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/candidates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_candidate(data: CandidateRequest): Promise<CandidateResponse> {
  const res = await fetch(`${BASE}/api/v1/candidates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_candidate(id: string): Promise<CandidateResponse> {
  const res = await fetch(`${BASE}/api/v1/candidates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_candidate(id: string, data: CandidateRequest): Promise<CandidateResponse> {
  const res = await fetch(`${BASE}/api/v1/candidates/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_candidate(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/candidates/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_positions(params: PositionListParams = {}): Promise<PositionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/positions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_position(data: PositionRequest): Promise<PositionResponse> {
  const res = await fetch(`${BASE}/api/v1/positions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_position(id: string): Promise<PositionResponse> {
  const res = await fetch(`${BASE}/api/v1/positions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_position(id: string, data: PositionRequest): Promise<PositionResponse> {
  const res = await fetch(`${BASE}/api/v1/positions/${id}`, {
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

export async function get_dashboard_metrics(): Promise<DashboardMetrics> {
  const res = await fetch(`${BASE}/api/v1/dashboard/metrics`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}