import type {
  MigrationWaveResponse,
  MigrationWaveCreate,
  MigrationWaveUpdate,
  MigrationWaveListParams,
  MigrationWaveListResponse,
  ComponentResponse,
  ComponentCreate,
  ComponentUpdate,
  ComponentListParams,
  ComponentListResponse,
  DefectResponse,
  DefectCreate,
  DefectUpdate,
  DefectListParams,
  DefectListResponse,
  DashboardSummary
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_migration_waves(params: MigrationWaveListParams = {}): Promise<MigrationWaveListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/migration-waves?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration_wave(wave_id: string): Promise<MigrationWaveResponse> {
  const res = await fetch(`${API_BASE}/migration-waves/${wave_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_migration_wave(data: MigrationWaveCreate): Promise<MigrationWaveResponse> {
  const res = await fetch(`${API_BASE}/migration-waves`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration_wave(wave_id: string, data: MigrationWaveUpdate): Promise<MigrationWaveResponse> {
  const res = await fetch(`${API_BASE}/migration-waves/${wave_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration_wave(wave_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/migration-waves/${wave_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_component(component_id: string): Promise<ComponentResponse> {
  const res = await fetch(`${API_BASE}/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_component(data: ComponentCreate): Promise<ComponentResponse> {
  const res = await fetch(`${API_BASE}/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_component(component_id: string, data: ComponentUpdate): Promise<ComponentResponse> {
  const res = await fetch(`${API_BASE}/components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect(defect_id: string): Promise<DefectResponse> {
  const res = await fetch(`${API_BASE}/defects/${defect_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_defect(data: DefectCreate): Promise<DefectResponse> {
  const res = await fetch(`${API_BASE}/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect(defect_id: string, data: DefectUpdate): Promise<DefectResponse> {
  const res = await fetch(`${API_BASE}/defects/${defect_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_defect(defect_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/defects/${defect_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}