import type {
  OnboardingSessionResponse,
  OnboardingUpdateRequest,
  OtpSentResponse,
  OtpVerifyRequest,
  OtpVerifyResponse,
  CustomerProfileResponse,
  CustomerListResponse,
  CustomerListParams,
  CustomerUpdateRequest,
  WelcomeMessageResponse,
  SettingsResponse,
  SettingsUpdateRequest,
  CountryListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function start_onboarding(): Promise<OnboardingSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_onboarding_session(session_id: string): Promise<OnboardingSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_onboarding_session(session_id: string, data: OnboardingUpdateRequest): Promise<OnboardingSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/${session_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_email_otp(session_id: string): Promise<OtpSentResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/${session_id}/send-email-otp`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email_otp(session_id: string, data: OtpVerifyRequest): Promise<OtpVerifyResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/${session_id}/verify-email-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_sms_otp(session_id: string): Promise<OtpSentResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/${session_id}/send-sms-otp`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_sms_otp(session_id: string, data: OtpVerifyRequest): Promise<OtpVerifyResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/${session_id}/verify-sms-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function complete_onboarding(session_id: string): Promise<CustomerProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/${session_id}/complete`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(customer_id: string): Promise<CustomerProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(customer_id: string, data: CustomerUpdateRequest): Promise<CustomerProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function resend_welcome_messages(customer_id: string): Promise<WelcomeMessageResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}/resend-welcome`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_settings(): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_settings(data: SettingsUpdateRequest): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_countries(): Promise<CountryListResponse> {
  const res = await fetch(`${BASE}/api/v1/countries`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}