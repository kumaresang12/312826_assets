import type {
  MemberRegistrationRequest,
  LoginRequest,
  ChangePasswordRequest,
  AuthResponse,
  MemberResponse,
  MemberUpdateRequest,
  BorrowingResponse,
  BorrowingListResponse,
  BorrowingListParams,
  NotificationResponse,
  NotificationListResponse,
  NotificationListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_member(data: MemberRegistrationRequest): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login_member(data: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout_member(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
}
export async function change_password(data: ChangePasswordRequest): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/api/v1/auth/change-password`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_member(): Promise<MemberResponse> {
  const res = await fetch(`${API_BASE}/api/v1/members/me`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_current_member(data: MemberUpdateRequest): Promise<MemberResponse> {
  const res = await fetch(`${API_BASE}/api/v1/members/me`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_member(member_id: string): Promise<MemberResponse> {
  const res = await fetch(`${API_BASE}/api/v1/members/${member_id}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_borrowings(params: BorrowingListParams = {}): Promise<BorrowingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/borrowings?${q}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_borrowing(borrowing_id: string): Promise<BorrowingResponse> {
  const res = await fetch(`${API_BASE}/api/v1/borrowings/${borrowing_id}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function renew_borrowing(borrowing_id: string): Promise<BorrowingResponse> {
  const res = await fetch(`${API_BASE}/api/v1/borrowings/${borrowing_id}/renew`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/notifications?${q}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/read-all`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}