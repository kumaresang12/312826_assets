import type { 
  PipelineResponse, 
  PipelineRequest, 
  PipelineListParams, 
  PipelineListResponse,
  ExecutionResponse, 
  ExecutionRequest, 
  ExecutionListParams, 
  ExecutionListResponse,
  DeploymentResponse, 
  DeploymentListParams, 
  DeploymentListResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/pipelines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_pipeline(data: PipelineRequest): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_pipeline(id: string): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_pipeline(id: string, data: PipelineRequest): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_pipeline(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_execution(data: ExecutionRequest): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_execution(id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_execution(id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${id}/cancel`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_deployments(params: DeploymentListParams = {}): Promise<DeploymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/deployments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_deployment(id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function rollback_deployment(id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${id}/rollback`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}