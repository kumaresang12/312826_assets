import type {
  ProjectListResponse,
  ProjectListParams,
  ClientListResponse,
  ClientListParams,
  UserResponse,
  ArchiveSuccessResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const API_BASE = `${BASE}/api/v1`;

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${API_BASE}/projects?${queryString}` : `${API_BASE}/projects`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_clients(params: ClientListParams = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${API_BASE}/clients?${queryString}` : `${API_BASE}/clients`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function archive_project(project_id: string): Promise<ArchiveSuccessResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}/archive`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}