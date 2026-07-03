export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  VehicleListParams,
  VehicleListResponse,
  PartSearchParams,
  PartSearchResponse,
  RequestListParams,
  RequestListResponse,
  RequestResponse,
  CreateRequestRequest,
  UpdateRequestRequest,
  QuoteListParams,
  QuoteListResponse,
  QuoteResponse,
  CreateQuoteRequest,
  UpdateQuoteRequest,
  DashboardAnalyticsParams,
  DashboardAnalyticsResponse,
  ImageUploadResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vehicles(params: VehicleListParams = {}): Promise<VehicleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/vehicles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function search_parts(params: PartSearchParams): Promise<PartSearchResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/parts/search?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_requests(params: RequestListParams = {}): Promise<RequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_request(data: CreateRequestRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_request(id: string): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_request(id: string, data: UpdateRequestRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quotes(params: QuoteListParams = {}): Promise<QuoteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/quotes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_quote(data: CreateQuoteRequest): Promise<QuoteResponse> {
  const res = await fetch(`${BASE}/api/v1/quotes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quote(id: string): Promise<QuoteResponse> {
  const res = await fetch(`${BASE}/api/v1/quotes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_quote(id: string, data: UpdateQuoteRequest): Promise<QuoteResponse> {
  const res = await fetch(`${BASE}/api/v1/quotes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_analytics(params: DashboardAnalyticsParams = {}): Promise<DashboardAnalyticsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_image(file: File, request_id?: string): Promise<ImageUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (request_id) {
    formData.append('request_id', request_id);
  }
  const res = await fetch(`${BASE}/api/v1/uploads/images`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}