import type {
  DocumentListParams,
  DocumentListResponse,
  DocumentResponse,
  DocumentCreateRequest,
  DocumentUpdateRequest,
  DocumentDownloadResponse,
  DocumentViewResponse,
  FAQListParams,
  FAQListResponse,
  FAQResponse,
  FAQCreateRequest,
  FAQUpdateRequest,
  FAQCategoryListResponse,
  NotificationListResponse,
  NotificationResponse,
  SupportContactsResponse,
  GlobalSearchResponse,
  SearchType
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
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

export async function create_document(data: DocumentCreateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_document(document_id: string, data: DocumentUpdateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_document(document_id: string): Promise<DocumentDownloadResponse> {
  const res = await fetch(`${API_BASE}/documents/${document_id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function view_document(document_id: string): Promise<DocumentViewResponse> {
  const res = await fetch(`${API_BASE}/documents/${document_id}/view`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_faqs(params: FAQListParams = {}): Promise<FAQListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/faqs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_faq(data: FAQCreateRequest): Promise<FAQResponse> {
  const res = await fetch(`${API_BASE}/faqs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_faq(faq_id: string): Promise<FAQResponse> {
  const res = await fetch(`${API_BASE}/faqs/${faq_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_faq(faq_id: string, data: FAQUpdateRequest): Promise<FAQResponse> {
  const res = await fetch(`${API_BASE}/faqs/${faq_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_faq(faq_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/faqs/${faq_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_faq_categories(): Promise<FAQCategoryListResponse> {
  const res = await fetch(`${API_BASE}/faq-categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, {
    method: 'PATCH'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, {
    method: 'PATCH'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_unread_notification_count(): Promise<{ unread_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/unread-count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_support_contacts(): Promise<SupportContactsResponse> {
  const res = await fetch(`${API_BASE}/support-contacts`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function global_search(q: string, type?: SearchType, limit?: number): Promise<GlobalSearchResponse> {
  const params = new URLSearchParams();
  params.set('q', q);
  if (type) params.set('type', type);
  if (limit !== undefined) params.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/search?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}