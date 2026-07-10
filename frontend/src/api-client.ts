import type {
  RegistrationListParams,
  RegistrationListResponse,
  RegistrationCreateRequest,
  RegistrationUpdateRequest,
  RegistrationResponse,
  ProgramListParams,
  ProgramListResponse,
  ProgramCreateRequest,
  ProgramUpdateRequest,
  ProgramResponse,
  DashboardResponse,
  DuplicateCheckRequest,
  DuplicateCheckResponse,
  ApproveRequest,
  RejectRequest,
  DocumentResponse,
  HealthResponse,
  RecommendationRequest,
  RecommendationResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_registrations(params: RegistrationListParams = {}): Promise<RegistrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/registrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_registration(data: RegistrationCreateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_registration(id: string): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_registration(id: string, data: RegistrationUpdateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_registration(id: string, data: ApproveRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_registration(id: string, data: RejectRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function check_duplicate_registration(data: DuplicateCheckRequest): Promise<DuplicateCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/check-duplicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_programs(params: ProgramListParams = {}): Promise<ProgramListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_program(data: ProgramCreateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_program(id: string): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_program(id: string, data: ProgramUpdateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_program(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function recommend_programs(data: RecommendationRequest): Promise<RecommendationResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(file: File, document_type: string, registration_id: string): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('document_type', document_type);
  formData.append('registration_id', registration_id);

  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData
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

export async function get_admin_dashboard(): Promise<DashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}