import type { TicketResponse, TicketCreate, TicketUpdate, TicketListParams, TicketListResponse, CommentResponse, CommentCreate, CommentListResponse, SupervisorReviewCreate, SupervisorReviewListParams, SupervisorReviewListResponse, AgentResponse, AgentCreate, AgentUpdate, AgentListParams, AgentListResponse, ProductResponse, ProductCreate, ProductUpdate, ProductListParams, ProductListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
export async function update_ticket(ticket_id: string, data: TicketUpdate): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_ticket(ticket_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_ticket(ticket_id: string, agent_id: string): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agent_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function transition_ticket_status(ticket_id: string, new_status: string, resolution_summary?: string): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${ticket_id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ new_status, resolution_summary })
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_supervisor_reviews(params: SupervisorReviewListParams = {}): Promise<SupervisorReviewListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/supervisor/reviews?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_supervisor_review(ticket_id: string, data: SupervisorReviewCreate): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/supervisor/reviews/${ticket_id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
export async function update_agent(agent_id: string, data: AgentUpdate): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_products(params: ProductListParams = {}): Promise<ProductListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/products?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_product(data: ProductCreate): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_product(product_id: string): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_product(product_id: string, data: ProductUpdate): Promise<ProductResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_product(product_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}