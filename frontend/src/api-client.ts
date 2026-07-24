import type {
  HealthCheckResponse,
  CreateUserRequest,
  UserResponse,
  EmailVerificationRequest,
  EmailVerificationResponse,
  EmailCheckRequest,
  EmailCheckResponse,
  PasswordResetRequest,
  PasswordResetResponse,
  AddressRequest,
  AddressResponse,
  GuardianRegistrationRequest,
  GuardianResponse,
  DependentRequest,
  DependentResponse,
  GuardianDashboardResponse,
  UsersListParams,
  UsersListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: EmailVerificationRequest): Promise<EmailVerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function check_email_availability(data: EmailCheckRequest): Promise<EmailCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/check-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function request_password_reset(data: PasswordResetRequest): Promise<PasswordResetResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/password-reset-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user_address(user_id: string, data: AddressRequest): Promise<AddressResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}/address`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_addresses(user_id: string): Promise<AddressResponse[]> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}/addresses`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_guardian(data: GuardianRegistrationRequest): Promise<GuardianResponse> {
  const res = await fetch(`${BASE}/api/v1/guardians/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_dependent(guardian_id: string, data: DependentRequest): Promise<DependentResponse> {
  const res = await fetch(`${BASE}/api/v1/guardians/${guardian_id}/dependents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_guardian_dashboard(guardian_id: string): Promise<GuardianDashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/guardians/${guardian_id}/dashboard`);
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