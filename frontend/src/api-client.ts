import type {
  ApplicationResponse,
  ApplicationCreate,
  ApplicationUpdate,
  ApplicationListParams,
  ApplicationListResponse,
  TestCaseResponse,
  TestCaseCreate,
  TestCaseUpdate,
  TestCaseListParams,
  TestCaseListResponse,
  SupportTicketResponse,
  SupportTicketCreate,
  SupportTicketUpdate,
  SupportTicketListParams,
  SupportTicketListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(application_id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_cases(params: TestCaseListParams = {}): Promise<TestCaseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_case(test_case_id: string): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${test_case_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_case(data: TestCaseCreate): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_case(test_case_id: string, data: TestCaseUpdate): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${test_case_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_case(test_case_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${test_case_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_support_tickets(params: SupportTicketListParams = {}): Promise<SupportTicketListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/support-tickets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_support_ticket(ticket_id: string): Promise<SupportTicketResponse> {
  const res = await fetch(`${BASE}/api/v1/support-tickets/${ticket_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_support_ticket(data: SupportTicketCreate): Promise<SupportTicketResponse> {
  const res = await fetch(`${BASE}/api/v1/support-tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_support_ticket(ticket_id: string, data: SupportTicketUpdate): Promise<SupportTicketResponse> {
  const res = await fetch(`${BASE}/api/v1/support-tickets/${ticket_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_support_ticket(ticket_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/support-tickets/${ticket_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}