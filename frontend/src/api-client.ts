export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  EmployeeListParams,
  EmployeeListResponse,
  EmployeeRequest,
  EmployeeResponse,
  TrainingCourseListParams,
  TrainingCourseListResponse,
  TrainingCourseRequest,
  TrainingCourseResponse,
  AssignmentListParams,
  AssignmentListResponse,
  AssignmentRequest,
  AssignmentResponse,
  AssignmentRuleListParams,
  AssignmentRuleListResponse,
  AssignmentRuleRequest,
  AssignmentRuleResponse,
  DashboardOverviewParams,
  DashboardOverviewResponse
} from './types';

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

export async function create_employee(data: EmployeeRequest): Promise<EmployeeResponse> {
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

export async function update_employee(id: string, data: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_training_courses(params: TrainingCourseListParams = {}): Promise<TrainingCourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/training-courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_training_course(data: TrainingCourseRequest): Promise<TrainingCourseResponse> {
  const res = await fetch(`${BASE}/api/v1/training-courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_training_course(id: string): Promise<TrainingCourseResponse> {
  const res = await fetch(`${BASE}/api/v1/training-courses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_training_course(id: string, data: TrainingCourseRequest): Promise<TrainingCourseResponse> {
  const res = await fetch(`${BASE}/api/v1/training-courses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_training_course(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/training-courses/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_assignments(params: AssignmentListParams = {}): Promise<AssignmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/assignments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_assignment(data: AssignmentRequest): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assignment(id: string): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_assignment(id: string, data: AssignmentRequest): Promise<AssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_assignment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/assignments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_assignment_rules(params: AssignmentRuleListParams = {}): Promise<AssignmentRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/assignment-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_assignment_rule(data: AssignmentRuleRequest): Promise<AssignmentRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/assignment-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assignment_rule(id: string): Promise<AssignmentRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/assignment-rules/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_assignment_rule(id: string, data: AssignmentRuleRequest): Promise<AssignmentRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/assignment-rules/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_assignment_rule(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/assignment-rules/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_overview(params: DashboardOverviewParams = {}): Promise<DashboardOverviewResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/overview?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}