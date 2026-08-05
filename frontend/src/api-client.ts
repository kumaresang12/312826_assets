import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams, VendorListResponse, DocumentResponse, DocumentCreate, DocumentUpdate, DocumentListParams, DocumentListResponse, ApprovalResponse, ApprovalDecision, ApprovalListParams, ApprovalListResponse, AuditLogListParams, AuditLogListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_vendors(params: VendorListParams = {}): Promise<VendorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/vendors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_vendor(data: VendorCreate): Promise<VendorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/vendors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_vendor(vendor_id: string): Promise<VendorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/vendors/${vendor_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_vendor(vendor_id: string, data: VendorUpdate): Promise<VendorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/vendors/${vendor_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_vendor(vendor_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/vendors/${vendor_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_vendor_for_review(vendor_id: string): Promise<VendorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/vendors/${vendor_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_document(document_id: string, data: DocumentUpdate): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval(approval_id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/api/v1/approvals/${approval_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function decide_approval(approval_id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/api/v1/approvals/${approval_id}/decide`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}