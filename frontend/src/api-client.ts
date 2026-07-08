import type { 
  ServiceListParams, 
  ServiceListResponse, 
  ServiceRequest, 
  ServiceResponse,
  ValidationTestListParams,
  ValidationTestListResponse,
  ValidationTestRequest,
  ValidationTestResponse,
  ChecklistItemListParams,
  ChecklistItemRequest,
  ChecklistItemResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_services(params: ServiceListParams = {}): Promise<ServiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/services?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_service(data: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_service(id: string): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_service(id: string, data: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_service(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_validation_tests(params: ValidationTestListParams = {}): Promise<ValidationTestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/validation-tests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_validation_test(data: ValidationTestRequest): Promise<ValidationTestResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-tests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_validation_test(id: string): Promise<ValidationTestResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-tests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_validation_test(id: string, data: ValidationTestRequest): Promise<ValidationTestResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-tests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_validation_test(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validation-tests/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function execute_validation_test(id: string): Promise<ValidationTestResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-tests/${id}/execute`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_checklist(params: ChecklistItemListParams = {}): Promise<ChecklistItemResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/migration-checklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_checklist_item(data: ChecklistItemRequest): Promise<ChecklistItemResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-checklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_checklist_item(id: string, data: ChecklistItemRequest): Promise<ChecklistItemResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-checklist/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}