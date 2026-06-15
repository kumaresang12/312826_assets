import type {
  WorklistResponse,
  WorklistListParams,
  GroupedWorklistResponse,
  GroupedWorklistListParams,
  WorklistTask,
  TaskCompletionRequest,
  WorklistTaskDetail,
  WorklistFilterOptions,
  SidebarDataResponse,
  Chat,
  ChatCreateRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist(params: WorklistListParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_grouped(params: GroupedWorklistListParams = {}): Promise<GroupedWorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function toggle_task_completion(task_id: string, body: TaskCompletionRequest): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/worklist/tasks/${task_id}/complete`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_task(task_id: string): Promise<WorklistTaskDetail> {
  const res = await fetch(`${API_BASE}/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_filter_options(): Promise<WorklistFilterOptions> {
  const res = await fetch(`${API_BASE}/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_sidebar_data(): Promise<SidebarDataResponse> {
  const res = await fetch(`${API_BASE}/sidebar`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(body: ChatCreateRequest): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}