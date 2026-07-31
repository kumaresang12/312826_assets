import type {
  WorkOrderResponse, WorkOrderCreate, WorkOrderUpdate, WorkOrderListParams, WorkOrderListResponse,
  StationSignoffResponse, StationSignoffCreate, StationSignoffUpdate, StationSignoffListParams, StationSignoffListResponse,
  QualityCheckResponse, QualityCheckCreate, QualityCheckUpdate, QualityCheckListParams, QualityCheckListResponse,
  MaterialIssueResponse, MaterialIssueCreate, MaterialIssueUpdate, MaterialIssueListParams, MaterialIssueListResponse,
  DefectCodeResponse, DefectCodeCreate, DefectCodeUpdate, DefectCodeListParams, DefectCodeListResponse,
  DashboardSummary
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_work_orders(params: WorkOrderListParams = {}): Promise<WorkOrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/work-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_work_order(data: WorkOrderCreate): Promise<WorkOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/work-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_work_order(work_order_id: string): Promise<WorkOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${work_order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_work_order(work_order_id: string, data: WorkOrderUpdate): Promise<WorkOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${work_order_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_work_order(work_order_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${work_order_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function start_work_order(work_order_id: string, operator_id: string): Promise<WorkOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${work_order_id}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operator_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function complete_work_order(work_order_id: string, operator_id: string, quantity_good: number, quantity_scrap: number): Promise<WorkOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${work_order_id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operator_id, quantity_good, quantity_scrap })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function hold_work_order(work_order_id: string, supervisor_id: string, hold_reason: string): Promise<WorkOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${work_order_id}/hold`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ supervisor_id, hold_reason })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resume_work_order(work_order_id: string, supervisor_id: string): Promise<WorkOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${work_order_id}/resume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ supervisor_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_station_signoffs(params: StationSignoffListParams = {}): Promise<StationSignoffListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/station-signoffs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_station_signoff(data: StationSignoffCreate): Promise<StationSignoffResponse> {
  const res = await fetch(`${BASE}/api/v1/station-signoffs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_station_signoff(signoff_id: string): Promise<StationSignoffResponse> {
  const res = await fetch(`${BASE}/api/v1/station-signoffs/${signoff_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_station_signoff(signoff_id: string, data: StationSignoffUpdate): Promise<StationSignoffResponse> {
  const res = await fetch(`${BASE}/api/v1/station-signoffs/${signoff_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_station_signoff(signoff_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/station-signoffs/${signoff_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_quality_checks(params: QualityCheckListParams = {}): Promise<QualityCheckListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/quality-checks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_quality_check(data: QualityCheckCreate): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quality_check(quality_check_id: string): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks/${quality_check_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_quality_check(quality_check_id: string, data: QualityCheckUpdate): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks/${quality_check_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_quality_check(quality_check_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-checks/${quality_check_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_material_issues(params: MaterialIssueListParams = {}): Promise<MaterialIssueListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/material-issues?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_material_issue(data: MaterialIssueCreate): Promise<MaterialIssueResponse> {
  const res = await fetch(`${BASE}/api/v1/material-issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_material_issue(issue_id: string): Promise<MaterialIssueResponse> {
  const res = await fetch(`${BASE}/api/v1/material-issues/${issue_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_material_issue(issue_id: string, data: MaterialIssueUpdate): Promise<MaterialIssueResponse> {
  const res = await fetch(`${BASE}/api/v1/material-issues/${issue_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_material_issue(issue_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/material-issues/${issue_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function resolve_material_issue(issue_id: string, resolved_by: string, resolution_notes: string): Promise<MaterialIssueResponse> {
  const res = await fetch(`${BASE}/api/v1/material-issues/${issue_id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resolved_by, resolution_notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_defect_codes(params: DefectCodeListParams = {}): Promise<DefectCodeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/defect-codes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_defect_code(data: DefectCodeCreate): Promise<DefectCodeResponse> {
  const res = await fetch(`${BASE}/api/v1/defect-codes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_defect_code(defect_code_id: string): Promise<DefectCodeResponse> {
  const res = await fetch(`${BASE}/api/v1/defect-codes/${defect_code_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_defect_code(defect_code_id: string, data: DefectCodeUpdate): Promise<DefectCodeResponse> {
  const res = await fetch(`${BASE}/api/v1/defect-codes/${defect_code_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_defect_code(defect_code_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defect-codes/${defect_code_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}