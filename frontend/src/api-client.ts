import type {
  DashboardSummaryResponse,
  WaveResponse, WaveCreateRequest, WaveUpdateRequest, WaveListResponse,
  ComponentResponse, ComponentCreateRequest, ComponentUpdateRequest, ComponentListResponse, ComponentListParams,
  QualityGateResponse, QualityGateCreateRequest, QualityGateUpdateRequest, QualityGateListResponse, QualityGateListParams,
  TeamMemberResponse, TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamMemberListResponse, TeamMemberListParams,
  DefectResponse, DefectCreateRequest, DefectUpdateRequest, DefectListResponse, DefectListParams,
  PerformanceMetricResponse, PerformanceMetricCreateRequest, PerformanceMetricListResponse, PerformanceMetricListParams,
  TestResultResponse, TestResultCreateRequest, TestResultListResponse, TestResultListParams,
  RollbackResponse, RollbackCreateRequest, RollbackUpdateRequest, RollbackListResponse, RollbackListParams,
  BudgetAllocationResponse, BudgetAllocationCreateRequest, BudgetAllocationUpdateRequest, BudgetAllocationListResponse, BudgetAllocationListParams,
  EscalationResponse, EscalationCreateRequest, EscalationUpdateRequest, EscalationListResponse, EscalationListParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_waves(params: { status?: string; sort_by?: string; order?: string } = {}): Promise<WaveListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/waves?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_wave(wave_id: string): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_wave(data: WaveCreateRequest): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_wave(wave_id: string, data: WaveUpdateRequest): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_wave(wave_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_component(component_id: string): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(data: ComponentCreateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_component(component_id: string, data: ComponentUpdateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_quality_gates(params: QualityGateListParams = {}): Promise<QualityGateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/quality-gates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quality_gate(quality_gate_id: string): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${quality_gate_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_quality_gate(data: QualityGateCreateRequest): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_quality_gate(quality_gate_id: string, data: QualityGateUpdateRequest): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${quality_gate_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_quality_gate(quality_gate_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${quality_gate_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_team_member(team_member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_team_member(data: TeamMemberCreateRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_team_member(team_member_id: string, data: TeamMemberUpdateRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_team_member(team_member_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_defect(defect_id: string): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_defect(data: DefectCreateRequest): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_defect(defect_id: string, data: DefectUpdateRequest): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_defect(defect_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_performance_metrics(params: PerformanceMetricListParams = {}): Promise<PerformanceMetricListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/performance-metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_performance_metric(metric_id: string): Promise<PerformanceMetricResponse> {
  const res = await fetch(`${BASE}/api/v1/performance-metrics/${metric_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_performance_metric(data: PerformanceMetricCreateRequest): Promise<PerformanceMetricResponse> {
  const res = await fetch(`${BASE}/api/v1/performance-metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_performance_metric(metric_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/performance-metrics/${metric_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_test_results(params: TestResultListParams = {}): Promise<TestResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/test-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_result(test_result_id: string): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_result(data: TestResultCreateRequest): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_result(test_result_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_rollbacks(params: RollbackListParams = {}): Promise<RollbackListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/rollbacks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_rollback(rollback_id: string): Promise<RollbackResponse> {
  const res = await fetch(`${BASE}/api/v1/rollbacks/${rollback_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_rollback(data: RollbackCreateRequest): Promise<RollbackResponse> {
  const res = await fetch(`${BASE}/api/v1/rollbacks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_rollback(rollback_id: string, data: RollbackUpdateRequest): Promise<RollbackResponse> {
  const res = await fetch(`${BASE}/api/v1/rollbacks/${rollback_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_budget_allocations(params: BudgetAllocationListParams = {}): Promise<BudgetAllocationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/budget-allocations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_budget_allocation(allocation_id: string): Promise<BudgetAllocationResponse> {
  const res = await fetch(`${BASE}/api/v1/budget-allocations/${allocation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_budget_allocation(data: BudgetAllocationCreateRequest): Promise<BudgetAllocationResponse> {
  const res = await fetch(`${BASE}/api/v1/budget-allocations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_budget_allocation(allocation_id: string, data: BudgetAllocationUpdateRequest): Promise<BudgetAllocationResponse> {
  const res = await fetch(`${BASE}/api/v1/budget-allocations/${allocation_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_budget_allocation(allocation_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/budget-allocations/${allocation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_escalations(params: EscalationListParams = {}): Promise<EscalationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/escalations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_escalation(escalation_id: string): Promise<EscalationResponse> {
  const res = await fetch(`${BASE}/api/v1/escalations/${escalation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_escalation(data: EscalationCreateRequest): Promise<EscalationResponse> {
  const res = await fetch(`${BASE}/api/v1/escalations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_escalation(escalation_id: string, data: EscalationUpdateRequest): Promise<EscalationResponse> {
  const res = await fetch(`${BASE}/api/v1/escalations/${escalation_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_escalation(escalation_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/escalations/${escalation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}