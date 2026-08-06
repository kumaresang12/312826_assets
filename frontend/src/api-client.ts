import type {
  Worker, WorkerCreate, WorkerUpdate, WorkerListParams, WorkerListResponse, WorkerProgress,
  Document, DocumentCreate, DocumentUpdate, DocumentListParams, DocumentListResponse,
  EquipmentRequest, EquipmentRequestCreate, EquipmentRequestUpdate, EquipmentRequestListParams, EquipmentRequestListResponse,
  OrientationTask, OrientationTaskCreate, OrientationTaskUpdate, OrientationTaskListParams, OrientationTaskListResponse,
  DashboardStats, AlertListParams, AlertListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function buildParams(params: Record<string, unknown>): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q;
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_workers(params: WorkerListParams = {}): Promise<WorkerListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/workers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_worker(data: WorkerCreate): Promise<Worker> {
  const res = await fetch(`${API_BASE}/workers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worker(worker_id: string): Promise<Worker> {
  const res = await fetch(`${API_BASE}/workers/${worker_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_worker(worker_id: string, data: WorkerUpdate): Promise<Worker> {
  const res = await fetch(`${API_BASE}/workers/${worker_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_worker(worker_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/workers/${worker_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_worker_progress(worker_id: string): Promise<WorkerProgress> {
  const res = await fetch(`${API_BASE}/workers/${worker_id}/progress`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreate): Promise<Document> {
  const res = await fetch(`${API_BASE}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<Document> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_document(document_id: string, data: DocumentUpdate): Promise<Document> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_equipment_requests(params: EquipmentRequestListParams = {}): Promise<EquipmentRequestListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/equipment-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_equipment_request(data: EquipmentRequestCreate): Promise<EquipmentRequest> {
  const res = await fetch(`${API_BASE}/equipment-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_equipment_request(request_id: string): Promise<EquipmentRequest> {
  const res = await fetch(`${API_BASE}/equipment-requests/${request_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_equipment_request(request_id: string, data: EquipmentRequestUpdate): Promise<EquipmentRequest> {
  const res = await fetch(`${API_BASE}/equipment-requests/${request_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_equipment_request(request_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/equipment-requests/${request_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_orientation_tasks(params: OrientationTaskListParams = {}): Promise<OrientationTaskListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/orientation-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_orientation_task(data: OrientationTaskCreate): Promise<OrientationTask> {
  const res = await fetch(`${API_BASE}/orientation-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_orientation_task(task_id: string): Promise<OrientationTask> {
  const res = await fetch(`${API_BASE}/orientation-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_orientation_task(task_id: string, data: OrientationTaskUpdate): Promise<OrientationTask> {
  const res = await fetch(`${API_BASE}/orientation-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_orientation_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/orientation-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_alerts(params: AlertListParams = {}): Promise<AlertListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/dashboard/alerts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}