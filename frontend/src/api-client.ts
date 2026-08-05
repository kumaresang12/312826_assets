import type {
  LoginRequest,
  LoginResponse,
  UserResponse,
  UserListResponse,
  UserListParams,
  CreateUserRequest,
  UpdateUserRequest,
  RequestResponse,
  RequestListResponse,
  RequestListParams,
  CreateRequestRequest,
  CancelRequestRequest,
  RequestDetailResponse,
  PendingApprovalsParams,
  ApprovalDecisionRequest,
  AuditRequestListParams,
  AuditRequestListResponse,
  ApprovalRuleResponse,
  ApprovalRuleListResponse,
  ApprovalRuleListParams,
  CreateApprovalRuleRequest,
  UpdateApprovalRuleRequest,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function getToken(): string | null {
  return localStorage.getItem('token');
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UpdateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_requests(params: RequestListParams = {}): Promise<RequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/requests?${q}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_request(data: CreateRequestRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_request(id: string): Promise<RequestDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_request(id: string, data: CancelRequestRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}/cancel`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_pending_approvals(params: PendingApprovalsParams = {}): Promise<RequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals/pending?${q}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_request(request_id: string, data: ApprovalDecisionRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${request_id}/approve`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_request(request_id: string, data: ApprovalDecisionRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${request_id}/reject`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_all_requests_audit(params: AuditRequestListParams = {}): Promise<AuditRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit/requests?${q}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_request_audit(id: string): Promise<RequestDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/audit/requests/${id}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_approval_rules(params: ApprovalRuleListParams = {}): Promise<ApprovalRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approval-rules?${q}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_approval_rule(data: CreateApprovalRuleRequest): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/approval-rules`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_approval_rule(id: string): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/approval-rules/${id}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_approval_rule(id: string, data: UpdateApprovalRuleRequest): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/approval-rules/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_approval_rule(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/approval-rules/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
}