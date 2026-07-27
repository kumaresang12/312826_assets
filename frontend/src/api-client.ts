import type { 
  TicketListParams, 
  TicketListResponse, 
  TicketResponse, 
  TicketCreateRequest, 
  TicketUpdateRequest, 
  CommentCreateRequest, 
  CommentResponse, 
  EscalationRequest, 
  TeamResponse, 
  TeamCreateRequest, 
  TeamUpdateRequest, 
  AnalyticsParams, 
  AnalyticsResponse 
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

export async function create_ticket(data: TicketCreateRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_ticket_comment(id: string, data: CommentCreateRequest): Promise<CommentResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function escalate_ticket(id: string, data: EscalationRequest): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${id}/escalate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_team(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/teams/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_analytics_metrics(params: AnalyticsParams = {}): Promise<AnalyticsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}