import type { 
  LoginRequest, 
  AuthResponse, 
  MemberResponse, 
  MemberListResponse, 
  MemberListParams,
  CreateMemberRequest,
  UpdateMemberRequest,
  DependentResponse,
  DependentListResponse,
  DependentListParams,
  CreateDependentRequest,
  UpdateDependentRequest,
  CoverageResponse,
  ClaimListResponse,
  ClaimListParams,
  PlanResponse,
  PlanListResponse,
  PlanListParams,
  CreatePlanRequest,
  UpdatePlanRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_members(params: MemberListParams = {}): Promise<MemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_member(data: CreateMemberRequest): Promise<MemberResponse> {
  const res = await fetch(`${BASE}/api/v1/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_member(id: string): Promise<MemberResponse> {
  const res = await fetch(`${BASE}/api/v1/members/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_member(id: string, data: UpdateMemberRequest): Promise<MemberResponse> {
  const res = await fetch(`${BASE}/api/v1/members/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_member(): Promise<MemberResponse> {
  const res = await fetch(`${BASE}/api/v1/members/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_member_dependents(id: string): Promise<DependentResponse[]> {
  const res = await fetch(`${BASE}/api/v1/members/${id}/dependents`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_member_coverage(id: string): Promise<CoverageResponse> {
  const res = await fetch(`${BASE}/api/v1/members/${id}/coverage`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_member_claims(id: string, params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/members/${id}/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dependents(params: DependentListParams = {}): Promise<DependentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dependents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_dependent(data: CreateDependentRequest): Promise<DependentResponse> {
  const res = await fetch(`${BASE}/api/v1/dependents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dependent(id: string): Promise<DependentResponse> {
  const res = await fetch(`${BASE}/api/v1/dependents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_dependent(id: string, data: UpdateDependentRequest): Promise<DependentResponse> {
  const res = await fetch(`${BASE}/api/v1/dependents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_dependent(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/dependents/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_plans(params: PlanListParams = {}): Promise<PlanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/plans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_plan(data: CreatePlanRequest): Promise<PlanResponse> {
  const res = await fetch(`${BASE}/api/v1/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_plan(id: string): Promise<PlanResponse> {
  const res = await fetch(`${BASE}/api/v1/plans/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_plan(id: string, data: UpdatePlanRequest): Promise<PlanResponse> {
  const res = await fetch(`${BASE}/api/v1/plans/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}