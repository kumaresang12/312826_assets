import type {
  TaskResponse, TaskCreateRequest, TaskUpdateRequest, TaskAssignRequest, TaskStatusUpdateRequest, TaskListResponse, TaskListParams,
  PatientResponse, PatientCreateRequest, PatientUpdateRequest, PatientListResponse, PatientListParams,
  MedicationResponse, MedicationCreateRequest, MedicationUpdateRequest, MedicationReviewRequest, MedicationListResponse,
  UserResponse, UserListResponse, UserListParams, WorkloadSummaryResponse, DashboardStatsResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_task(data: TaskCreateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task(task_id: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function assign_task(task_id: string, data: TaskAssignRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientCreateRequest): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(patient_id: string, data: PatientUpdateRequest): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_patient_medications(patient_id: string, active_only: boolean = true): Promise<MedicationListResponse> {
  const q = new URLSearchParams();
  q.set('active_only', String(active_only));
  const res = await fetch(`${API_BASE}/patients/${patient_id}/medications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_patient_medication(patient_id: string, data: MedicationCreateRequest): Promise<MedicationResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}/medications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medication(medication_id: string): Promise<MedicationResponse> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medication(medication_id: string, data: MedicationUpdateRequest): Promise<MedicationResponse> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_medication(medication_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function submit_medication_review(medication_id: string, data: MedicationReviewRequest): Promise<MedicationResponse> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_workload(user_id: string): Promise<WorkloadSummaryResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}/workload`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}