import type { TicketResponse, TicketCreate, TicketUpdate, TicketListParams, TicketListResponse, CommentResponse, CommentCreate, CommentListResponse, AgentResponse, AgentCreate, AgentUpdate, AgentListParams, AgentListResponse, DashboardStats, AssignRequest, EscalateRequest, ResolveRequest } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tickets(params: TicketListParams = {}): Promise<TicketListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tickets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_ticket(data: TicketCreate): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_ticket(ticket_id: string): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_ticket(ticket_id: string, data: TicketUpdate): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_ticket(ticket_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_ticket(ticket_id: string, data: AssignRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function escalate_ticket(ticket_id: string, data: EscalateRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/escalate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resolve_ticket(ticket_id: string, data: ResolveRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_ticket_comments(ticket_id: string): Promise<CommentListResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/comments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_ticket_comment(ticket_id: string, data: CommentCreate): Promise<CommentResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_agent(data: AgentCreate): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_agent(agent_id: string, data: AgentUpdate): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}