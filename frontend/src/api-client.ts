import type { 
  ResetRequestListParams, 
  ResetRequestListResponse, 
  ResetRequestCreate, 
  ResetRequestResponse, 
  ResetRequestUpdate,
  TicketListParams,
  TicketListResponse,
  TicketCreate,
  TicketResponse,
  TicketUpdate,
  AuditLogListParams,
  AuditLogListResponse,
  RiskAssessmentListParams,
  RiskAssessmentListResponse,
  RiskAssessmentCreate,
  RiskAssessmentResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_reset_requests(params: ResetRequestListParams = {}): Promise<ResetRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reset-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_reset_request(data: ResetRequestCreate): Promise<ResetRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reset-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_reset_request(id: string): Promise<ResetRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reset-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_reset_request(id: string, data: ResetRequestUpdate): Promise<ResetRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reset-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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

export async function create_ticket(data: TicketCreate): Promise<TicketResponse> {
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

export async function update_ticket(id: string, data: TicketUpdate): Promise<TicketResponse> {
  const res = await fetch(`${BASE}/api/v1/tickets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_risk_assessments(params: RiskAssessmentListParams = {}): Promise<RiskAssessmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/risk-assessments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_risk_assessment(data: RiskAssessmentCreate): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/risk-assessments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}