import type { 
  EmployeeResponse, 
  EmployeesListResponse, 
  EmployeeListParams, 
  CreateEmployeeRequest, 
  UpdateEmployeeRequest,
  TrainingModuleResponse,
  TrainingModulesListResponse,
  TrainingModuleListParams,
  CreateTrainingModuleRequest,
  UpdateTrainingModuleRequest,
  OnboardingProgressResponse,
  OnboardingProgressListResponse,
  OnboardingProgressListParams,
  CreateOnboardingProgressRequest,
  UpdateOnboardingProgressRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_employee(data: CreateEmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_employee(id: string, data: UpdateEmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_training_modules(params: TrainingModuleListParams = {}): Promise<TrainingModulesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/training-modules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_training_module(data: CreateTrainingModuleRequest): Promise<TrainingModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/training-modules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_training_module(id: string): Promise<TrainingModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/training-modules/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_training_module(id: string, data: UpdateTrainingModuleRequest): Promise<TrainingModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/training-modules/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_training_module(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/training-modules/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_onboarding_progress(params: OnboardingProgressListParams = {}): Promise<OnboardingProgressListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/onboarding-progress?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_onboarding_progress(data: CreateOnboardingProgressRequest): Promise<OnboardingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_onboarding_progress_by_id(id: string): Promise<OnboardingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-progress/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_onboarding_progress(id: string, data: UpdateOnboardingProgressRequest): Promise<OnboardingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-progress/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}