import type { Service, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceListResponse, Endpoint, EndpointCreate, EndpointUpdate, EndpointListParams, EndpointListResponse, TestResult, TestResultCreate, TestResultUpdate, TestResultListParams, TestResultListResponse, HealthResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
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

export async function create_service(data: ServiceCreate): Promise<Service> {
  const res = await fetch(`${BASE}/api/v1/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_service(id: string): Promise<Service> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_service(id: string, data: ServiceUpdate): Promise<Service> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_service(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_endpoints(params: EndpointListParams = {}): Promise<EndpointListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/endpoints?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_endpoint(data: EndpointCreate): Promise<Endpoint> {
  const res = await fetch(`${BASE}/api/v1/endpoints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_endpoint(id: string): Promise<Endpoint> {
  const res = await fetch(`${BASE}/api/v1/endpoints/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_endpoint(id: string, data: EndpointUpdate): Promise<Endpoint> {
  const res = await fetch(`${BASE}/api/v1/endpoints/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_endpoint(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/endpoints/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_test_results(params: TestResultListParams = {}): Promise<TestResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/test-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_result(data: TestResultCreate): Promise<TestResult> {
  const res = await fetch(`${BASE}/api/v1/test-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_result(id: string): Promise<TestResult> {
  const res = await fetch(`${BASE}/api/v1/test-results/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_result(id: string, data: TestResultUpdate): Promise<TestResult> {
  const res = await fetch(`${BASE}/api/v1/test-results/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_result(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-results/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}