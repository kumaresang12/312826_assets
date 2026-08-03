import type { 
  CloudAccountRequest, 
  CloudAccountResponse, 
  CloudAccountListResponse, 
  CloudAccountListParams,
  CostDataListResponse,
  CostDataListParams,
  CostAlertRequest,
  CostAlertResponse,
  CostAlertListResponse,
  CostAlertListParams,
  ExportCostDataParams,
  ResolveAlertRequest,
  DashboardSummaryResponse,
  HealthCheckResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cloud_accounts(params: CloudAccountListParams = {}): Promise<CloudAccountListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/cloud-accounts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_cloud_account(data: CloudAccountRequest): Promise<CloudAccountResponse> {
  const res = await fetch(`${BASE}/api/v1/cloud-accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cloud_account(id: string): Promise<CloudAccountResponse> {
  const res = await fetch(`${BASE}/api/v1/cloud-accounts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_cloud_account(id: string, data: CloudAccountRequest): Promise<CloudAccountResponse> {
  const res = await fetch(`${BASE}/api/v1/cloud-accounts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_cloud_account(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/cloud-accounts/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_cost_data(params: CostDataListParams = {}): Promise<CostDataListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/cost-data?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_cost_data(params: ExportCostDataParams = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/cost-data/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_cost_alerts(params: CostAlertListParams = {}): Promise<CostAlertListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/cost-alerts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_cost_alert(data: CostAlertRequest): Promise<CostAlertResponse> {
  const res = await fetch(`${BASE}/api/v1/cost-alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cost_alert(id: string): Promise<CostAlertResponse> {
  const res = await fetch(`${BASE}/api/v1/cost-alerts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_cost_alert(id: string, data: CostAlertRequest): Promise<CostAlertResponse> {
  const res = await fetch(`${BASE}/api/v1/cost-alerts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_cost_alert(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/cost-alerts/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function resolve_cost_alert(id: string, data: ResolveAlertRequest): Promise<CostAlertResponse> {
  const res = await fetch(`${BASE}/api/v1/cost-alerts/${id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(period: string = 'current_month'): Promise<DashboardSummaryResponse> {
  const q = new URLSearchParams({ period });
  const res = await fetch(`${BASE}/api/v1/dashboard/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}