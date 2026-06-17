import type {
  Project, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectListResponse,
  Pipeline, PipelineCreate, PipelineListParams, PipelineListResponse,
  Environment, EnvironmentCreate, EnvironmentUpdate, EnvironmentListParams, EnvironmentListResponse,
  DeployRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/pipelines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_pipeline(data: PipelineCreate): Promise<Pipeline> {
  const res = await fetch(`${BASE}/api/v1/pipelines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_pipeline(pipeline_id: string): Promise<Pipeline> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_pipeline(pipeline_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function cancel_pipeline(pipeline_id: string): Promise<Pipeline> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function retry_pipeline(pipeline_id: string): Promise<Pipeline> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/retry`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_environments(params: EnvironmentListParams = {}): Promise<EnvironmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/environments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_environment(data: EnvironmentCreate): Promise<Environment> {
  const res = await fetch(`${BASE}/api/v1/environments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_environment(environment_id: string): Promise<Environment> {
  const res = await fetch(`${BASE}/api/v1/environments/${environment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_environment(environment_id: string, data: EnvironmentUpdate): Promise<Environment> {
  const res = await fetch(`${BASE}/api/v1/environments/${environment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_environment(environment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/environments/${environment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function deploy_to_environment(environment_id: string, data: DeployRequest): Promise<Environment> {
  const res = await fetch(`${BASE}/api/v1/environments/${environment_id}/deploy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}