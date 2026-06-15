export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const MODULE_OPTIONS = ['settings', 'search', 'dashboard', 'reports', 'admin', 'legacy'] as const;
export type Module = typeof MODULE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated', 'failed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'performance', 'security'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['bundle_size', 'fcp', 'tti', 'memory', 'load_time', 'state_sync'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const ROLE_OPTIONS = ['migration_director', 'react_lead', 'qa_lead', 'devops_lead', 'security_lead', 'developer', 'tester'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ROLLBACK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type RollbackStatus = typeof ROLLBACK_STATUS_OPTIONS[number];
export const BUDGET_CATEGORY_OPTIONS = ['personnel', 'infrastructure', 'tooling', 'training', 'contingency'] as const;
export type BudgetCategory = typeof BUDGET_CATEGORY_OPTIONS[number];
export const GATE_TYPE_OPTIONS = ['test_pass_rate', 'performance', 'security', 'code_review', 'manual_approval'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export const GATE_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'bypassed'] as const;
export type GateStatus = typeof GATE_STATUS_OPTIONS[number];
export interface WaveResponse {
  id: string;
  wave_number: number;
  name: string;
  module: Module;
  description: string | null;
  status: WaveStatus;
  start_week: number;
  end_week: number;
  component_count: number;
  components_migrated: number;
  target_bundle_reduction_kb: number | null;
  actual_bundle_reduction_kb: number | null;
  target_fcp_improvement_ms: number | null;
  actual_fcp_improvement_ms: number | null;
  target_tti_improvement_ms: number | null;
  actual_tti_improvement_ms: number | null;
  progress_percentage: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WaveCreateRequest {
  wave_number: number;
  name: string;
  module: Module;
  description?: string;
  start_week: number;
  end_week: number;
  component_count: number;
  target_bundle_reduction_kb?: number;
  target_fcp_improvement_ms?: number;
  target_tti_improvement_ms?: number;
}
export interface WaveUpdateRequest {
  name?: string;
  description?: string;
  status?: WaveStatus;
  start_week?: number;
  end_week?: number;
  actual_bundle_reduction_kb?: number;
  actual_fcp_improvement_ms?: number;
  actual_tti_improvement_ms?: number;
  notes?: string;
}
export interface ComponentResponse {
  id: string;
  wave_id: string | null;
  wave_name: string | null;
  name: string;
  module: Module;
  angular_path: string;
  react_path: string | null;
  status: ComponentStatus;
  complexity: Complexity;
  dependencies: string[];
  has_websocket: boolean;
  has_redux_state: boolean;
  estimated_hours: number | null;
  actual_hours: number | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentCreateRequest {
  wave_id?: string;
  name: string;
  module: Module;
  angular_path: string;
  react_path?: string;
  complexity: Complexity;
  dependencies?: string[];
  has_websocket?: boolean;
  has_redux_state?: boolean;
  estimated_hours?: number;
  notes?: string;
}
export interface ComponentUpdateRequest {
  wave_id?: string;
  name?: string;
  react_path?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  dependencies?: string[];
  has_websocket?: boolean;
  has_redux_state?: boolean;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_to_id?: string;
  notes?: string;
}
export interface TestSuiteResponse {
  id: string;
  wave_id: string | null;
  wave_name: string | null;
  name: string;
  description: string | null;
  type: TestType;
  status: TestStatus;
  test_count: number;
  pass_count: number;
  fail_count: number;
  pass_rate: number;
  last_run_at: string | null;
  config: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
export interface TestSuiteListResponse {
  items: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestSuiteCreateRequest {
  wave_id?: string;
  name: string;
  description?: string;
  type: TestType;
  test_count?: number;
  config?: Record<string, unknown>;
}
export interface TestSuiteUpdateRequest {
  name?: string;
  description?: string;
  type?: TestType;
  test_count?: number;
  config?: Record<string, unknown>;
}
export interface TestRunResponse {
  id: string;
  test_suite_id: string;
  test_suite_name: string;
  status: TestStatus;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  tests_run: number;
  tests_passed: number;
  tests_failed: number;
  pass_rate: number;
  error_log: string | null;
  created_at: string;
}
export interface TestRunListResponse {
  items: TestRunResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  component_id: string | null;
  component_name: string | null;
  wave_id: string | null;
  wave_name: string | null;
  title: string;
  description: string | null;
  severity: Severity;
  status: DefectStatus;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  resolution: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectCreateRequest {
  component_id?: string;
  wave_id?: string;
  title: string;
  description?: string;
  severity: Severity;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  assigned_to_id?: string;
}
export interface DefectUpdateRequest {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  resolution?: string;
  assigned_to_id?: string;
}
export interface MetricResponse {
  id: string;
  wave_id: string | null;
  wave_name: string | null;
  metric_type: MetricType;
  value: number;
  unit: string | null;
  recorded_at: string;
  notes: string | null;
  created_at: string;
}
export interface MetricListResponse {
  items: MetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MetricCreateRequest {
  wave_id?: string;
  metric_type: MetricType;
  value: number;
  unit?: string;
  recorded_at?: string;
  notes?: string;
}
export interface DashboardSummaryResponse {
  total_components: number;
  components_migrated: number;
  components_in_progress: number;
  components_pending: number;
  migration_progress_percentage: number;
  current_wave: number;
  current_wave_name: string;
  current_wave_progress: number;
  open_defects_critical: number;
  open_defects_high: number;
  open_defects_total: number;
  test_pass_rate: number;
  current_bundle_size_kb: number;
  target_bundle_size_kb: number;
  current_fcp_ms: number;
  target_fcp_ms: number;
  current_tti_ms: number;
  target_tti_ms: number;
  budget_spent: number;
  budget_total: number;
  budget_percentage: number;
  days_remaining: number;
  on_track: boolean;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar_url: string | null;
  skills: string[];
  availability_hours_per_week: number | null;
  assigned_components_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberCreateRequest {
  name: string;
  email: string;
  role: Role;
  avatar_url?: string;
  skills?: string[];
  availability_hours_per_week?: number;
}
export interface TeamMemberUpdateRequest {
  name?: string;
  email?: string;
  role?: Role;
  avatar_url?: string;
  skills?: string[];
  availability_hours_per_week?: number;
  is_active?: boolean;
}
export interface RollbackResponse {
  id: string;
  rollback_number: string;
  wave_id: string;
  wave_name: string;
  status: RollbackStatus;
  reason: string;
  affected_components: string[];
  affected_components_count: number;
  initiated_by_id: string | null;
  initiated_by_name: string | null;
  completion_notes: string | null;
  duration_minutes: number | null;
  created_at: string;
  updated_at: string;
}
export interface RollbackListResponse {
  items: RollbackResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RollbackCreateRequest {
  wave_id: string;
  reason: string;
  affected_components?: string[];
  initiated_by_id?: string;
}
export interface RollbackUpdateRequest {
  status?: RollbackStatus;
  completion_notes?: string;
  duration_minutes?: number;
}
export interface BudgetItemResponse {
  id: string;
  wave_id: string | null;
  wave_name: string | null;
  name: string;
  description: string | null;
  category: BudgetCategory;
  amount: number;
  spent: number;
  remaining: number;
  utilization_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface BudgetItemListResponse {
  items: BudgetItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BudgetItemCreateRequest {
  wave_id?: string;
  name: string;
  description?: string;
  category: BudgetCategory;
  amount: number;
  spent?: number;
}
export interface BudgetItemUpdateRequest {
  name?: string;
  description?: string;
  category?: BudgetCategory;
  amount?: number;
  spent?: number;
}
export interface BudgetSummaryResponse {
  total_budget: number;
  total_spent: number;
  total_remaining: number;
  utilization_percentage: number;
  by_category: { category: string; budget: number; spent: number; remaining: number }[];
  by_wave: { wave_id: string; wave_name: string; budget: number; spent: number }[];
}
export interface ValidationGateResponse {
  id: string;
  wave_id: string;
  wave_name: string;
  name: string;
  description: string | null;
  gate_type: GateType;
  status: GateStatus;
  criteria: Record<string, unknown>;
  is_blocking: boolean;
  evaluation_result: Record<string, unknown> | null;
  evaluated_at: string | null;
  bypass_reason: string | null;
  approved_by_id: string | null;
  approved_by_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface ValidationGateListResponse {
  items: ValidationGateResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationGateCreateRequest {
  wave_id: string;
  name: string;
  description?: string;
  gate_type: GateType;
  criteria: Record<string, unknown>;
  is_blocking?: boolean;
}
export interface ValidationGateUpdateRequest {
  name?: string;
  description?: string;
  status?: GateStatus;
  criteria?: Record<string, unknown>;
  is_blocking?: boolean;
  evaluation_result?: Record<string, unknown>;
  bypass_reason?: string;
  approved_by_id?: string;
}
export interface WaveListParams {
  status?: WaveStatus;
  page?: number;
  page_size?: number;
}
export interface ComponentListParams {
  wave_id?: string;
  module?: Module;
  status?: ComponentStatus;
  complexity?: Complexity;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TestSuiteListParams {
  wave_id?: string;
  type?: TestType;
  status?: TestStatus;
  page?: number;
  page_size?: number;
}
export interface TestRunListParams {
  test_suite_id?: string;
  status?: TestStatus;
  page?: number;
  page_size?: number;
}
export interface DefectListParams {
  component_id?: string;
  wave_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface MetricListParams {
  wave_id?: string;
  metric_type?: MetricType;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}
export interface TeamMemberListParams {
  role?: Role;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface RollbackListParams {
  wave_id?: string;
  status?: RollbackStatus;
  page?: number;
  page_size?: number;
}
export interface BudgetItemListParams {
  wave_id?: string;
  category?: BudgetCategory;
  page?: number;
  page_size?: number;
}
export interface ValidationGateListParams {
  wave_id?: string;
  status?: GateStatus;
  page?: number;
  page_size?: number;
}