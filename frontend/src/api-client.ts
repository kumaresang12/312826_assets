import type { 
  VendorCreateRequest, 
  VendorUpdateRequest, 
  VendorResponse, 
  VendorListParams, 
  VendorListResponse,
  DocumentUpdateRequest,
  DocumentResponse,
  DocumentListParams,
  DocumentListResponse,
  ComplianceStatusResponse,
  ComplianceStatusParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vendors(params: VendorListParams = {}): Promise<VendorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/vendors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_vendor(data: VendorCreateRequest): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vendor(id: string): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_vendor(id: string, data: VendorUpdateRequest): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_vendor(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_vendor_status(id: string, status: string, notes?: string): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes })
  });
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

export async function upload_document(formData: FormData): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_document(id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function update_document_status(id: string, status: string, notes?: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_compliance_status(params: ComplianceStatusParams = {}): Promise<ComplianceStatusResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/compliance-status?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}