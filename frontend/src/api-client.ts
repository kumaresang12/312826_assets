import type { 
  ProjectListParams, 
  ProjectListResponse, 
  ProjectResponse, 
  CreateProjectRequest, 
  UpdateProjectRequest,
  ComponentListParams,
  ComponentListResponse,
  ComponentResponse,
  CreateComponentRequest,
  UpdateComponentRequest,
  TeamMemberListParams,
  TeamMemberResponse,
  CreateTeamMemberRequest,
  UpdateTeamMemberRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(project: CreateProjectRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(project)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, project: UpdateProjectRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(project)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_project_components(project_id: string, params: Omit<ComponentListParams, 'project_id'> = {}): Promise<ComponentResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(component: CreateComponentRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(component)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_component(component_id: string): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_component(component_id: string, component: UpdateComponentRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(component)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_team_member(member: CreateTeamMemberRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(member)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_team_member(member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_team_member(member_id: string, member: UpdateTeamMemberRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(member)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_team_member(member_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}