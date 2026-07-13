import type { 
  LinkedListRequest, 
  LinkedListResponse, 
  LinkedListListParams,
  TestCaseRequest, 
  TestCaseResponse, 
  TestCaseListParams,
  ReversalResultResponse,
  TestExecutionResponse,
  OperationResponse,
  OperationListParams,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_lists(params: LinkedListListParams = {}): Promise<LinkedListResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/lists?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_list(data: LinkedListRequest): Promise<LinkedListResponse> {
  const res = await fetch(`${BASE}/api/v1/lists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_list(id: string): Promise<LinkedListResponse> {
  const res = await fetch(`${BASE}/api/v1/lists/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_list(id: string, data: LinkedListRequest): Promise<LinkedListResponse> {
  const res = await fetch(`${BASE}/api/v1/lists/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_list(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/lists/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function reverse_list(id: string): Promise<ReversalResultResponse> {
  const res = await fetch(`${BASE}/api/v1/lists/${id}/reverse`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_cases(params: TestCaseListParams = {}): Promise<TestCaseResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_case(data: TestCaseRequest): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_case(id: string): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_case(id: string, data: TestCaseRequest): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_case(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function run_test_case(id: string): Promise<TestExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}/run`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_operations(params: OperationListParams = {}): Promise<OperationResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/operations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_operation(id: string): Promise<OperationResponse> {
  const res = await fetch(`${BASE}/api/v1/operations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}