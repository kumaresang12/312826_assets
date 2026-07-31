import type { DocumentResponse, DocumentCreateRequest, DocumentUpdateRequest, DocumentListParams, DocumentListResponse, EntityResponse, EntityUpdateRequest, EntityListParams, EntityListResponse, BulkValidateRequest, QASearchRequest, QASearchResponse, QASessionCreateRequest, QASessionResponse, QASessionListParams, QASessionListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_document(data: DocumentCreateRequest): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', data.file);
  formData.append('title', data.title);
  if (data.description) formData.append('description', data.description);
  formData.append('regulatory_domain', data.regulatory_domain);
  if (data.tags) {
    data.tags.forEach(tag => formData.append('tags', tag));
  }
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_document(id: string, data: DocumentUpdateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function reprocess_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}/reprocess`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_entities(params: EntityListParams = {}): Promise<EntityListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/entities?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_entity(id: string): Promise<EntityResponse> {
  const res = await fetch(`${BASE}/api/v1/entities/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_entity(id: string, data: EntityUpdateRequest): Promise<EntityResponse> {
  const res = await fetch(`${BASE}/api/v1/entities/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_validate_entities(data: BulkValidateRequest): Promise<{ updated_count: number; failed_ids: string[] }> {
  const res = await fetch(`${BASE}/api/v1/entities/bulk-validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function search_qa(data: QASearchRequest): Promise<QASearchResponse> {
  const res = await fetch(`${BASE}/api/v1/qa/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_qa_sessions(params: QASessionListParams = {}): Promise<QASessionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/qa/sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_qa_session(data: QASessionCreateRequest): Promise<QASessionResponse> {
  const res = await fetch(`${BASE}/api/v1/qa/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_qa_session(id: string): Promise<QASessionResponse> {
  const res = await fetch(`${BASE}/api/v1/qa/sessions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}