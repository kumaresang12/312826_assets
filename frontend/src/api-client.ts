import type {
  WorklistTask,
  WorklistTaskListResponse,
  WorklistGroupedResponse,
  WorklistFilterOptions,
  TaskStatusUpdateRequest,
  WorklistTaskListParams,
  WorklistGroupedParams,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks(params: WorklistTaskListParams = {}): Promise<WorklistTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks_grouped(params: WorklistGroupedParams = {}): Promise<WorklistGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_task(task_id: string): Promise<WorklistTask> {
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_task_status(task_id: string, body: TaskStatusUpdateRequest): Promise<WorklistTask> {
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_filter_options(): Promise<WorklistFilterOptions> {
  const res = await fetch(`${BASE}/api/v1/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}