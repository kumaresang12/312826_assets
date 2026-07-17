import type {
  ProjectListResponse,
  ProjectDetail,
  CreateProjectRequest,
  UpdateProjectRequest,
  UserListResponse,
  UserDetail,
  InviteUserRequest,
  UpdateUserRequest,
} from './types';

const API_BASE = '';

export interface ProjectListParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
}

export interface UserListParams {
  page?: number;
  page_size?: number;
  search?: string;
  role?: string;
  status?: string;
  sort_by?: string;
  order?: string;
}

export interface TaskListParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  priority?: string;
  project_id?: string;
  assignee_id?: string;
  sort_by?: string;
  order?: string;
}

export interface TaskListResponse {
  items: TaskDetail[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  project_id: string;
  assignee_id: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  project_id: string;
  assignee_id?: string;
  due_date?: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  assignee_id?: string;
  due_date?: string;
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const queryString = q.toString();
  const res = await fetch(`${API_BASE}/api/v1/projects${queryString ? `?${queryString}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectDetail> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: CreateProjectRequest): Promise<ProjectDetail> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: UpdateProjectRequest): Promise<ProjectDetail> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function add_project_member(project_id: string, user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/members/${user_id}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function remove_project_member(project_id: string, user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/members/${user_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const queryString = q.toString();
  const res = await fetch(`${API_BASE}/api/v1/users${queryString ? `?${queryString}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(user_id: string): Promise<UserDetail> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function invite_user(data: InviteUserRequest): Promise<UserDetail> {
  const res = await fetch(`${API_BASE}/api/v1/users/invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(user_id: string, data: UpdateUserRequest): Promise<UserDetail> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_user(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function resend_user_invitation(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}/resend-invitation`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function revoke_user_invitation(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}/revoke-invitation`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const queryString = q.toString();
  const res = await fetch(`${API_BASE}/api/v1/tasks${queryString ? `?${queryString}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(task_id: string): Promise<TaskDetail> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_task(data: CreateTaskRequest): Promise<TaskDetail> {
  const res = await fetch(`${API_BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task(task_id: string, data: UpdateTaskRequest): Promise<TaskDetail> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}