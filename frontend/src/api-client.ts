import type { Employee, EmployeeCreate, EmployeeUpdate, EmployeeListParams, EmployeeListResponse, TrainingProgram, TrainingProgramCreate, TrainingProgramUpdate, TrainingProgramListParams, TrainingProgramListResponse, Assignment, AssignmentCreate, AssignmentUpdate, AssignmentCompletion, DueDateExtensionRequest, AssignmentListParams, AssignmentListResponse, Escalation, EscalationCreate, EscalationUpdate, EscalationResolution, EscalationListParams, EscalationListResponse, DashboardSummary, ComplianceByFrameworkResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_employee(employee_id: string): Promise<Employee> {
  const res = await fetch(`${API}/employees/${employee_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_employee(data: EmployeeCreate): Promise<Employee> {
  const res = await fetch(`${API}/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_employee(employee_id: string, data: EmployeeUpdate): Promise<Employee> {
  const res = await fetch(`${API}/employees/${employee_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_employee(employee_id: string): Promise<void> {
  const res = await fetch(`${API}/employees/${employee_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_training_programs(params: TrainingProgramListParams = {}): Promise<TrainingProgramListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/training-programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_training_program(program_id: string): Promise<TrainingProgram> {
  const res = await fetch(`${API}/training-programs/${program_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_training_program(data: TrainingProgramCreate): Promise<TrainingProgram> {
  const res = await fetch(`${API}/training-programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_training_program(program_id: string, data: TrainingProgramUpdate): Promise<TrainingProgram> {
  const res = await fetch(`${API}/training-programs/${program_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_training_program(program_id: string): Promise<void> {
  const res = await fetch(`${API}/training-programs/${program_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_assignments(params: AssignmentListParams = {}): Promise<AssignmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/assignments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_assignment(assignment_id: string): Promise<Assignment> {
  const res = await fetch(`${API}/assignments/${assignment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_assignment(data: AssignmentCreate): Promise<Assignment> {
  const res = await fetch(`${API}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_assignment(assignment_id: string, data: AssignmentUpdate): Promise<Assignment> {
  const res = await fetch(`${API}/assignments/${assignment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_assignment(assignment_id: string): Promise<void> {
  const res = await fetch(`${API}/assignments/${assignment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_assignment(assignment_id: string, data: AssignmentCompletion): Promise<Assignment> {
  const res = await fetch(`${API}/assignments/${assignment_id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function extend_assignment_due_date(assignment_id: string, data: DueDateExtensionRequest): Promise<Assignment> {
  const res = await fetch(`${API}/assignments/${assignment_id}/extend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_escalations(params: EscalationListParams = {}): Promise<EscalationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/escalations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_escalation(escalation_id: string): Promise<Escalation> {
  const res = await fetch(`${API}/escalations/${escalation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_escalation(data: EscalationCreate): Promise<Escalation> {
  const res = await fetch(`${API}/escalations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_escalation(escalation_id: string, data: EscalationUpdate): Promise<Escalation> {
  const res = await fetch(`${API}/escalations/${escalation_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resolve_escalation(escalation_id: string, data: EscalationResolution): Promise<Escalation> {
  const res = await fetch(`${API}/escalations/${escalation_id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_compliance_by_framework(): Promise<ComplianceByFrameworkResponse> {
  const res = await fetch(`${API}/dashboard/compliance-by-framework`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}