import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseListParams, FeatureResponse, FeatureCreate, FeatureUpdate, FeatureListResponse, FeatureListParams, QualityMetricResponse, QualityMetricCreate, QualityMetricUpdate, QualityMetricListResponse, QualityMetricListParams, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_phases(params: PhaseListParams = {}): Promise<PhaseResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/phases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_phase(data: PhaseCreate): Promise<PhaseResponse> {
  const res = await fetch(`${API_BASE}/phases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_phase(phase_id: string): Promise<PhaseResponse> {
  const res = await fetch(`${API_BASE}/phases/${phase_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_phase(phase_id: string, data: PhaseUpdate): Promise<PhaseResponse> {
  const res = await fetch(`${API_BASE}/phases/${phase_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_phase(phase_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/phases/${phase_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_features(params: FeatureListParams = {}): Promise<FeatureListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/features?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_feature(data: FeatureCreate): Promise<FeatureResponse> {
  const res = await fetch(`${API_BASE}/features`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_feature(feature_id: string): Promise<FeatureResponse> {
  const res = await fetch(`${API_BASE}/features/${feature_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_feature(feature_id: string, data: FeatureUpdate): Promise<FeatureResponse> {
  const res = await fetch(`${API_BASE}/features/${feature_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_feature(feature_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/features/${feature_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_quality_metrics(params: QualityMetricListParams = {}): Promise<QualityMetricListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/quality-metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_quality_metric(data: QualityMetricCreate): Promise<QualityMetricResponse> {
  const res = await fetch(`${API_BASE}/quality-metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_quality_metric(metric_id: string): Promise<QualityMetricResponse> {
  const res = await fetch(`${API_BASE}/quality-metrics/${metric_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_quality_metric(metric_id: string, data: QualityMetricUpdate): Promise<QualityMetricResponse> {
  const res = await fetch(`${API_BASE}/quality-metrics/${metric_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_quality_metric(metric_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/quality-metrics/${metric_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}