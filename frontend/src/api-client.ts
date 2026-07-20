import type { 
  TicketListParams, 
  TicketListResponse, 
  CreateTicketRequest, 
  UpdateTicketRequest, 
  TicketResponse,
  AgentListParams,
  AgentListResponse,
  CreateAgentRequest,
  UpdateAgentRequest,
  AgentResponse,
  WorkloadResponse,
  QueuesResponse,
  SLAMetricsResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_tickets(params: TicketListParams = {}): Promise<TicketListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/tickets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_ticket(data: CreateTicketRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_ticket(ticket_id: string): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_ticket(ticket_id: string, data: UpdateTicketRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_ticket_status(ticket_id: string, status: string, resolution_notes?: string): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, resolution_notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent(data: CreateAgentRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(agent_id: string, data: UpdateAgentRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent_workload(agent_id: string): Promise<WorkloadResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}/workload`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_queues(): Promise<QueuesResponse> {
  const res = await fetch(`${BASE}/api/v1/queues`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_sla_metrics(period: 'day' | 'week' | 'month' = 'day', tier?: string): Promise<SLAMetricsResponse> {
  const q = new URLSearchParams({ period });
  if (tier && tier !== 'all') q.set('tier', tier);
  const res = await fetch(`${BASE}/api/v1/sla/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}