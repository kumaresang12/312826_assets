import type {
  ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceListResponse,
  MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, MigrationTaskListResponse,
  ApiContractResponse, ApiContractCreate, ApiContractUpdate, ApiContractListParams, ApiContractListResponse,
  DashboardStats, HealthResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<HealthResponse> {
  return request<HealthResponse>(`${API}/health`);
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  return request<DashboardStats>(`${API}/dashboard/stats`);
}
export async function list_services(params: ServiceListParams = {}): Promise<ServiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request<ServiceListResponse>(`${API}/services?${q}`);
}
export async function get_service(service_id: string): Promise<ServiceResponse> {
  return request<ServiceResponse>(`${API}/services/${service_id}`);
}
export async function create_service(data: ServiceCreate): Promise<ServiceResponse> {
  return request<ServiceResponse>(`${API}/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function update_service(service_id: string, data: ServiceUpdate): Promise<ServiceResponse> {
  return request<ServiceResponse>(`${API}/services/${service_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_service(service_id: string): Promise<void> {
  return request<void>(`${API}/services/${service_id}`, { method: 'DELETE' });
}
export async function list_migration_tasks(params: MigrationTaskListParams = {}): Promise<MigrationTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request<MigrationTaskListResponse>(`${API}/migration-tasks?${q}`);
}
export async function get_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  return request<MigrationTaskResponse>(`${API}/migration-tasks/${task_id}`);
}
export async function create_migration_task(data: MigrationTaskCreate): Promise<MigrationTaskResponse> {
  return request<MigrationTaskResponse>(`${API}/migration-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function update_migration_task(task_id: string, data: MigrationTaskUpdate): Promise<MigrationTaskResponse> {
  return request<MigrationTaskResponse>(`${API}/migration-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_migration_task(task_id: string): Promise<void> {
  return request<void>(`${API}/migration-tasks/${task_id}`, { method: 'DELETE' });
}
export async function execute_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  return request<MigrationTaskResponse>(`${API}/migration-tasks/${task_id}/execute`, { method: 'POST' });
}
export async function cancel_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  return request<MigrationTaskResponse>(`${API}/migration-tasks/${task_id}/cancel`, { method: 'POST' });
}
export async function list_api_contracts(params: ApiContractListParams = {}): Promise<ApiContractListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request<ApiContractListResponse>(`${API}/api-contracts?${q}`);
}
export async function get_api_contract(contract_id: string): Promise<ApiContractResponse> {
  return request<ApiContractResponse>(`${API}/api-contracts/${contract_id}`);
}
export async function create_api_contract(data: ApiContractCreate): Promise<ApiContractResponse> {
  return request<ApiContractResponse>(`${API}/api-contracts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function update_api_contract(contract_id: string, data: ApiContractUpdate): Promise<ApiContractResponse> {
  return request<ApiContractResponse>(`${API}/api-contracts/${contract_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_api_contract(contract_id: string): Promise<void> {
  return request<void>(`${API}/api-contracts/${contract_id}`, { method: 'DELETE' });
}
export async function verify_api_contract(contract_id: string): Promise<ApiContractResponse> {
  return request<ApiContractResponse>(`${API}/api-contracts/${contract_id}/verify`, { method: 'POST' });
}