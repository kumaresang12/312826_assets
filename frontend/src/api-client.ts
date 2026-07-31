import type { ScenarioResponse, ScenarioListParams, ScenarioListResponse, ExecutionResponse, ExecutionListParams, ExecutionListResponse, MetricsResponse, EndpointMetric, ValidationResult, DashboardSummary, UpdateScenarioInput, CreateExecutionInput } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_scenarios(params: ScenarioListParams = {}): Promise<ScenarioListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/scenarios?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_scenario(formData: FormData): Promise<ScenarioResponse> {
  const res = await fetch(`${BASE}/api/v1/scenarios`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_scenario(scenario_id: string): Promise<ScenarioResponse> {
  const res = await fetch(`${BASE}/api/v1/scenarios/${scenario_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_scenario(scenario_id: string, data: UpdateScenarioInput): Promise<ScenarioResponse> {
  const res = await fetch(`${BASE}/api/v1/scenarios/${scenario_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_scenario(scenario_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/scenarios/${scenario_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function validate_scenario(scenario_id: string): Promise<ValidationResult> {
  const res = await fetch(`${BASE}/api/v1/scenarios/${scenario_id}/validate`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_execution(data: CreateExecutionInput): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_execution(execution_id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_execution(execution_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function cancel_execution(execution_id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_execution_metrics(execution_id: string, window_seconds?: number): Promise<MetricsResponse> {
  const q = new URLSearchParams();
  if (window_seconds !== undefined) q.set('window_seconds', String(window_seconds));
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_endpoint_metrics(execution_id: string): Promise<{ endpoints: EndpointMetric[] }> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}/metrics/endpoints`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}