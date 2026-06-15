import type {
  TaskCreateRequest,
  TaskUpdateRequest,
  TaskBulkUpdateRequest,
  TaskAssignRequest,
  TaskStatusUpdateRequest,
  TaskResponse,
  TaskDetailResponse,
  TaskListResponse,
  BulkUpdateResponse,
  CommentCreateRequest,
  CommentUpdateRequest,
  CommentResponse,
  CommentListResponse,
  AttachmentResponse,
  AttachmentListResponse,
  TaskHistoryListResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ProjectResponse,
  ProjectDetailResponse,
  ProjectListResponse,
  UserResponse,
  UserListResponse,
  TagCreateRequest,
  TagResponse,
  TagListResponse,
  TaskViewCreateRequest,
  TaskViewUpdateRequest,
  TaskViewResponse,
  TaskViewListResponse,
  DashboardStatsResponse,
  ActivityListResponse,
  TaskListParams,
  ProjectListParams,
  UserListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_update_tasks(data: TaskBulkUpdateRequest): Promise<BulkUpdateResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/bulk`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(id: string): Promise<TaskDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(id: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_task(id: string, data: TaskAssignRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function unassign_task(id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/unassign`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_status(id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task_history(id: string, page = 1, limit = 20): Promise<TaskHistoryListResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/history?page=${page}&limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_task_comments(id: string, page = 1, limit = 20): Promise<CommentListResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/comments?page=${page}&limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task_comment(id: string, data: CommentCreateRequest): Promise<CommentResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_task_attachments(id: string): Promise<AttachmentListResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/attachments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_task_attachment(id: string, file: File, description?: string): Promise<AttachmentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (description) formData.append('description', description);
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/attachments`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attachment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attachments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_comment(id: string, data: CommentUpdateRequest): Promise<CommentResponse> {
  const res = await fetch(`${BASE}/api/v1/comments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_comment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/comments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(id: string): Promise<ProjectDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(id: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tags(search?: string): Promise<TagListResponse> {
  const q = search ? `?search=${encodeURIComponent(search)}` : '';
  const res = await fetch(`${BASE}/api/v1/tags${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_tag(data: TagCreateRequest): Promise<TagResponse> {
  const res = await fetch(`${BASE}/api/v1/tags`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_tag(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tags/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_task_views(): Promise<TaskViewListResponse> {
  const res = await fetch(`${BASE}/api/v1/task-views`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task_view(data: TaskViewCreateRequest): Promise<TaskViewResponse> {
  const res = await fetch(`${BASE}/api/v1/task-views`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_view(id: string, data: TaskViewUpdateRequest): Promise<TaskViewResponse> {
  const res = await fetch(`${BASE}/api/v1/task-views/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task_view(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/task-views/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(project_id?: string): Promise<DashboardStatsResponse> {
  const q = project_id ? `?project_id=${project_id}` : '';
  const res = await fetch(`${BASE}/api/v1/dashboard/stats${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_my_tasks(limit = 10): Promise<TaskListResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/my-tasks?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_overdue_tasks(limit = 10): Promise<TaskListResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/overdue-tasks?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit = 20): Promise<ActivityListResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}