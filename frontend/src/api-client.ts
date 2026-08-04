import type { 
  DashboardListParams, 
  DashboardListResponse, 
  Dashboard, 
  DashboardCreate, 
  DashboardUpdate,
  IncidentListParams,
  IncidentListResponse,
  Incident,
  IncidentCreate,
  IncidentUpdate,
  AgentListParams,
  AgentListResponse,
  Agent,
  AgentCreate,
  AgentUpdate
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboards(params: DashboardListParams = {}): Promise<DashboardListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboards?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_dashboard(data: DashboardCreate): Promise<Dashboard> {
  const res = await fetch(`${BASE}/api/v1/dashboards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard(id: string): Promise<Dashboard> {
  const res = await fetch(`${BASE}/api/v1/dashboards/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_dashboard(id: string, data: DashboardUpdate): Promise<Dashboard> {
  const res = await fetch(`${BASE}/api/v1/dashboards/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_dashboard(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/dashboards/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_incident(data: IncidentCreate): Promise<Incident> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incident(id: string): Promise<Incident> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_incident(id: string, data: IncidentUpdate): Promise<Incident> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_incident(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent(data: AgentCreate): Promise<Agent> {
  const res = await fetch(`${BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(id: string): Promise<Agent> {
  const res = await fetch(`${BASE}/api/v1/agents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(id: string, data: AgentUpdate): Promise<Agent> {
  const res = await fetch(`${BASE}/api/v1/agents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/agents/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function start_agent(id: string): Promise<Agent> {
  const res = await fetch(`${BASE}/api/v1/agents/${id}/start`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function stop_agent(id: string): Promise<Agent> {
  const res = await fetch(`${BASE}/api/v1/agents/${id}/stop`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}