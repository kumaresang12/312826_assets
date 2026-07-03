import type { 
  EmployeeRequest, 
  EmployeeResponse, 
  EmployeeListParams, 
  EmployeeListResponse,
  OnboardingTaskRequest,
  OnboardingTaskResponse,
  TaskListParams,
  TaskListResponse,
  WorkflowRequest,
  WorkflowResponse,
  WorkflowListParams,
  WorkflowListResponse,
  DashboardStats,
  CompletionRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_employee(employee: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(employee),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_employee(id: string, employee: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(employee),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_onboarding_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/onboarding-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_onboarding_task(task: OnboardingTaskRequest): Promise<OnboardingTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_onboarding_task(id: string): Promise<OnboardingTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_onboarding_task(id: string, task: OnboardingTaskRequest): Promise<OnboardingTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_onboarding_task(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/onboarding-tasks/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function complete_onboarding_task(id: string, completion: CompletionRequest = {}): Promise<OnboardingTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-tasks/${id}/complete`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(completion),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_workflows(params: WorkflowListParams = {}): Promise<WorkflowListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/workflows?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_workflow(workflow: WorkflowRequest): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(workflow),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_workflow(id: string): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_workflow(id: string, workflow: WorkflowRequest): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(workflow),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_workflow(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/workflows/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(period?: 'week' | 'month' | 'quarter' | 'year'): Promise<DashboardStats> {
  const q = new URLSearchParams();
  if (period) q.set('period', period);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}