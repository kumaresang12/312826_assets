import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, DepartmentResponse, DepartmentCreate, DepartmentUpdate, DepartmentListParams, DepartmentListResponse, ClinicalNoteResponse, ClinicalNoteCreate, ClinicalNoteUpdate, ClinicalNoteListParams, ClinicalNoteListResponse, TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskListResponse, MedicationResponse, MedicationCreate, MedicationUpdate, MedicationListParams, MedicationListResponse, MedicationAdministrationResponse, MedicationAdministrationCreate, MedicationAdministrationUpdate, MedicationAdministrationListParams, MedicationAdministrationListResponse, StaffResponse, StaffCreate, StaffUpdate, StaffListParams, StaffListResponse, DashboardSummary, TaskStatus } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_departments(params: DepartmentListParams = {}): Promise<DepartmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/departments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_department(department_id: string): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${department_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_department(data: DepartmentCreate): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_department(department_id: string, data: DepartmentUpdate): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${department_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_department(department_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/departments/${department_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_clinical_notes(params: ClinicalNoteListParams = {}): Promise<ClinicalNoteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/clinical-notes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_clinical_note(note_id: string): Promise<ClinicalNoteResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes/${note_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_clinical_note(data: ClinicalNoteCreate): Promise<ClinicalNoteResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_clinical_note(note_id: string, data: ClinicalNoteUpdate): Promise<ClinicalNoteResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes/${note_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_clinical_note(note_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes/${note_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreate): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(task_id: string, data: TaskUpdate): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_task_status(task_id: string, status: TaskStatus): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medications(params: MedicationListParams = {}): Promise<MedicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/medications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medication(medication_id: string): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${medication_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medication(data: MedicationCreate): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medication(medication_id: string, data: MedicationUpdate): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${medication_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_medication(medication_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/medications/${medication_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_medication_administrations(params: MedicationAdministrationListParams = {}): Promise<MedicationAdministrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/medication-administrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medication_administration(administration_id: string): Promise<MedicationAdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-administrations/${administration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medication_administration(data: MedicationAdministrationCreate): Promise<MedicationAdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-administrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medication_administration(administration_id: string, data: MedicationAdministrationUpdate): Promise<MedicationAdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-administrations/${administration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_staff(params: StaffListParams = {}): Promise<StaffListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/staff?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_staff_member(staff_id: string): Promise<StaffResponse> {
  const res = await fetch(`${BASE}/api/v1/staff/${staff_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_staff(data: StaffCreate): Promise<StaffResponse> {
  const res = await fetch(`${BASE}/api/v1/staff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_staff(staff_id: string, data: StaffUpdate): Promise<StaffResponse> {
  const res = await fetch(`${BASE}/api/v1/staff/${staff_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_staff(staff_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/staff/${staff_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(department_id?: string): Promise<DashboardSummary> {
  const q = new URLSearchParams();
  if (department_id) q.set('department_id', department_id);
  const res = await fetch(`${BASE}/api/v1/dashboard/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}