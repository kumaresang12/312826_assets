import type {
  Student, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  Guardian, GuardianCreate, GuardianUpdate, GuardianListParams, GuardianListResponse,
  Document, DocumentCreate, DocumentUpdate, DocumentListParams, DocumentListResponse,
  ChecklistItem, ChecklistItemCreate, ChecklistItemUpdate, ChecklistItemListParams, ChecklistItemListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: StudentCreate): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(student_id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_guardians(params: GuardianListParams = {}): Promise<GuardianListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/guardians?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_guardian(data: GuardianCreate): Promise<Guardian> {
  const res = await fetch(`${BASE}/api/v1/guardians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_guardian(guardian_id: string): Promise<Guardian> {
  const res = await fetch(`${BASE}/api/v1/guardians/${guardian_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_guardian(guardian_id: string, data: GuardianUpdate): Promise<Guardian> {
  const res = await fetch(`${BASE}/api/v1/guardians/${guardian_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_guardian(guardian_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/guardians/${guardian_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_document(data: DocumentCreate): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(document_id: string): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_document(document_id: string, data: DocumentUpdate): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_checklist_items(params: ChecklistItemListParams): Promise<ChecklistItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/checklist-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_checklist_item(data: ChecklistItemCreate): Promise<ChecklistItem> {
  const res = await fetch(`${BASE}/api/v1/checklist-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_checklist_item(checklist_item_id: string): Promise<ChecklistItem> {
  const res = await fetch(`${BASE}/api/v1/checklist-items/${checklist_item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_checklist_item(checklist_item_id: string, data: ChecklistItemUpdate): Promise<ChecklistItem> {
  const res = await fetch(`${BASE}/api/v1/checklist-items/${checklist_item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_checklist_item(checklist_item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/checklist-items/${checklist_item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}