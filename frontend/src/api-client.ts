import type {
  ApplicationCreate,
  ApplicationUpdate,
  ApplicationResponse,
  ApplicationListParams,
  ApplicationListResponse,
  DocumentCreate,
  DocumentResponse,
  DocumentListParams,
  DocumentListResponse,
  ReviewCreate,
  ReviewUpdate,
  ReviewResponse,
  ReviewListParams,
  ReviewListResponse,
  NotificationCreate,
  NotificationResponse,
  NotificationListParams,
  NotificationListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/applications/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/documents/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function validate_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents/${id}/validate`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_reviews(params: ReviewListParams = {}): Promise<ReviewListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/reviews?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_review(data: ReviewCreate): Promise<ReviewResponse> {
  const res = await fetch(`${API_BASE}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_review(id: string): Promise<ReviewResponse> {
  const res = await fetch(`${API_BASE}/reviews/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_review(id: string, data: ReviewUpdate): Promise<ReviewResponse> {
  const res = await fetch(`${API_BASE}/reviews/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function assign_review(id: string, reviewer_id: string): Promise<ReviewResponse> {
  const res = await fetch(`${API_BASE}/reviews/${id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewer_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_notifications(params: NotificationListParams): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_notification(data: NotificationCreate): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${id}/read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(recipient_id: string): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}