export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
import type { 
  TicketCreateRequest, 
  TicketUpdateRequest, 
  TicketResponse, 
  TicketListParams, 
  TicketListResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  AgentResponse,
  AgentListParams,
  AgentListResponse,
  CategoryResponse,
  TeamCreateRequest,
  TeamUpdateRequest,
  TeamResponse
} from './types';

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_tickets(params: TicketListParams = {}): Promise<TicketListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tickets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_ticket(data: TicketCreateRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_ticket(id: string): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_ticket(id: string, data: TicketUpdateRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function assign_ticket(id: string, agent_id: string): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agent_id }),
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

export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(id: string): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_teams(): Promise<TeamResponse[]> {
  const res = await fetch(`${BASE}/api/v1/teams`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_team(data: TeamCreateRequest): Promise<TeamResponse> {
  const res = await fetch(`${BASE}/api/v1/teams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_team(id: string): Promise<TeamResponse> {
  const res = await fetch(`${BASE}/api/v1/teams/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_team(id: string, data: TeamUpdateRequest): Promise<TeamResponse> {
  const res = await fetch(`${BASE}/api/v1/teams/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}