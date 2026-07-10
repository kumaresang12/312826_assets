import type {
  TicketRequest,
  TicketUpdateRequest,
  TicketResponse,
  TicketListResponse,
  TicketListParams,
  AgentRequest,
  AgentUpdateRequest,
  AgentResponse,
  AgentListResponse,
  AgentListParams,
  CustomerRequest,
  CustomerUpdateRequest,
  CustomerResponse,
  CustomerListResponse,
  CustomerListParams,
  DashboardStatsResponse,
  DashboardParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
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

export async function create_ticket(data: TicketRequest): Promise<TicketResponse> {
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

export async function delete_ticket(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tickets/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_agent(data: AgentRequest): Promise<AgentResponse> {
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

export async function get_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_customer(data: CustomerRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(params: DashboardParams = {}): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}