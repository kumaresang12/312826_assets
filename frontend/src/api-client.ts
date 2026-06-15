import type {
  WaveResponse, WaveListResponse, WaveCreateRequest, WaveUpdateRequest, WaveListParams,
  ComponentResponse, ComponentListResponse, ComponentCreateRequest, ComponentUpdateRequest, ComponentListParams,
  TestSuiteResponse, TestSuiteListResponse, TestSuiteCreateRequest, TestSuiteUpdateRequest, TestSuiteListParams,
  TestRunResponse, TestRunListResponse, TestRunListParams,
  DefectResponse, DefectListResponse, DefectCreateRequest, DefectUpdateRequest, DefectListParams,
  MetricResponse, MetricListResponse, MetricCreateRequest, MetricListParams,
  DashboardSummaryResponse,
  TeamMemberResponse, TeamMemberListResponse, TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamMemberListParams,
  RollbackResponse, RollbackListResponse, RollbackCreateRequest, RollbackUpdateRequest, RollbackListParams,
  BudgetItemResponse, BudgetItemListResponse, BudgetItemCreateRequest, BudgetItemUpdateRequest, BudgetItemListParams,
  BudgetSummaryResponse,
  ValidationGateResponse, ValidationGateListResponse, ValidationGateCreateRequest, ValidationGateUpdateRequest, ValidationGateListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams(params: object): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_waves(params: WaveListParams = {}): Promise<WaveListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/waves?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_wave(data: WaveCreateRequest): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_wave(wave_id: string): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_wave(wave_id: string, data: WaveUpdateRequest): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_wave(wave_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_component(data: ComponentCreateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_component(component_id: string): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_component(component_id: string, data: ComponentUpdateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_suites(params: TestSuiteListParams = {}): Promise<TestSuiteListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/test-suites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_suite(data: TestSuiteCreateRequest): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_suite(test_suite_id: string): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_suite(test_suite_id: string, data: TestSuiteUpdateRequest): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_suite(test_suite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function run_test_suite(test_suite_id: string): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}/run`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_test_runs(params: TestRunListParams = {}): Promise<TestRunListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/test-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_run(test_run_id: string): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${test_run_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_defect(data: DefectCreateRequest): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect(defect_id: string): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect(defect_id: string, data: DefectUpdateRequest): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_defect(defect_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_metrics(params: MetricListParams = {}): Promise<MetricListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_metric(data: MetricCreateRequest): Promise<MetricResponse> {
  const res = await fetch(`${BASE}/api/v1/metrics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_metric(metric_id: string): Promise<MetricResponse> {
  const res = await fetch(`${BASE}/api/v1/metrics/${metric_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_metric(metric_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/metrics/${metric_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_team_member(data: TeamMemberCreateRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_member(team_member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_team_member(team_member_id: string, data: TeamMemberUpdateRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_team_member(team_member_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_rollbacks(params: RollbackListParams = {}): Promise<RollbackListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/rollbacks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_rollback(data: RollbackCreateRequest): Promise<RollbackResponse> {
  const res = await fetch(`${BASE}/api/v1/rollbacks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_rollback(rollback_id: string): Promise<RollbackResponse> {
  const res = await fetch(`${BASE}/api/v1/rollbacks/${rollback_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_rollback(rollback_id: string, data: RollbackUpdateRequest): Promise<RollbackResponse> {
  const res = await fetch(`${BASE}/api/v1/rollbacks/${rollback_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_budget_items(params: BudgetItemListParams = {}): Promise<BudgetItemListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/budget-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_budget_item(data: BudgetItemCreateRequest): Promise<BudgetItemResponse> {
  const res = await fetch(`${BASE}/api/v1/budget-items`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_budget_item(budget_item_id: string): Promise<BudgetItemResponse> {
  const res = await fetch(`${BASE}/api/v1/budget-items/${budget_item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_budget_item(budget_item_id: string, data: BudgetItemUpdateRequest): Promise<BudgetItemResponse> {
  const res = await fetch(`${BASE}/api/v1/budget-items/${budget_item_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_budget_item(budget_item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/budget-items/${budget_item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_budget_summary(): Promise<BudgetSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/budget/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_validation_gates(params: ValidationGateListParams = {}): Promise<ValidationGateListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/validation-gates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation_gate(data: ValidationGateCreateRequest): Promise<ValidationGateResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-gates`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation_gate(validation_gate_id: string): Promise<ValidationGateResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-gates/${validation_gate_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation_gate(validation_gate_id: string, data: ValidationGateUpdateRequest): Promise<ValidationGateResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-gates/${validation_gate_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function evaluate_validation_gate(validation_gate_id: string): Promise<ValidationGateResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-gates/${validation_gate_id}/evaluate`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}