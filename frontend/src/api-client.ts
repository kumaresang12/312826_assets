import type {
  IncidentRequest,
  IncidentResponse,
  AnomalyResponse,
  RecommendationResponse,
  AgentDecisionResponse,
  ExecutiveDashboardResponse,
  OperationsDashboardResponse,
  PaginatedResponse,
  IncidentListParams,
  AnomalyListParams,
  RecommendationListParams,
  AgentDecisionListParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incidents(params: IncidentListParams = {}): Promise<PaginatedResponse<IncidentResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_incident(data: IncidentRequest): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incident(id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_incident(id: string, data: IncidentRequest): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_anomalies(params: AnomalyListParams = {}): Promise<PaginatedResponse<AnomalyResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/anomalies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function acknowledge_anomaly(id: string): Promise<AnomalyResponse> {
  const res = await fetch(`${BASE}/api/v1/anomalies/${id}/acknowledge`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recommendations(params: RecommendationListParams = {}): Promise<PaginatedResponse<RecommendationResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/recommendations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_recommendation(id: string, data: { comment: string }): Promise<RecommendationResponse> {
  const res = await fetch(`${BASE}/api/v1/recommendations/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_recommendation(id: string, data: { reason: string }): Promise<RecommendationResponse> {
  const res = await fetch(`${BASE}/api/v1/recommendations/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent_decisions(params: AgentDecisionListParams = {}): Promise<PaginatedResponse<AgentDecisionResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/agent-decisions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_executive_dashboard(time_range: '7d' | '30d' | '90d' = '30d'): Promise<ExecutiveDashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/executive?time_range=${time_range}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_operations_dashboard(): Promise<OperationsDashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/operations`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}