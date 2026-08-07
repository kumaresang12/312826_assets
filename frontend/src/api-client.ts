import type { LeadResponse, LeadCreate, LeadUpdate, LeadListParams, LeadListResponse, CampaignResponse, CampaignCreate, CampaignUpdate, CampaignListParams, CampaignListResponse, EnrollmentResponse, EmailTemplateResponse, EmailTemplateCreate, EmailTemplateUpdate, EmailTemplateListParams, EmailTemplateListResponse, DashboardStats, SegmentDistribution } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_leads(params: LeadListParams = {}): Promise<LeadListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_lead(data: LeadCreate): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_lead(lead_id: string): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_lead(lead_id: string, data: LeadUpdate): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_lead(lead_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function recalculate_lead_score(lead_id: string): Promise<LeadResponse> {
  const res = await fetch(`${BASE}/api/v1/leads/${lead_id}/recalculate-score`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_campaigns(params: CampaignListParams = {}): Promise<CampaignListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/campaigns?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_campaign(data: CampaignCreate): Promise<CampaignResponse> {
  const res = await fetch(`${BASE}/api/v1/campaigns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_campaign(campaign_id: string): Promise<CampaignResponse> {
  const res = await fetch(`${BASE}/api/v1/campaigns/${campaign_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_campaign(campaign_id: string, data: CampaignUpdate): Promise<CampaignResponse> {
  const res = await fetch(`${BASE}/api/v1/campaigns/${campaign_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_campaign(campaign_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/campaigns/${campaign_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function enroll_lead_in_campaign(campaign_id: string, lead_id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/campaigns/${campaign_id}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lead_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_email_templates(params: EmailTemplateListParams = {}): Promise<EmailTemplateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/email-templates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_email_template(data: EmailTemplateCreate): Promise<EmailTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/email-templates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_email_template(template_id: string): Promise<EmailTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/email-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_email_template(template_id: string, data: EmailTemplateUpdate): Promise<EmailTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/email-templates/${template_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_email_template(template_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/email-templates/${template_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_segment_distribution(): Promise<SegmentDistribution[]> {
  const res = await fetch(`${BASE}/api/v1/dashboard/segment-distribution`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_leads(limit: number = 5): Promise<LeadResponse[]> {
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-leads?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}