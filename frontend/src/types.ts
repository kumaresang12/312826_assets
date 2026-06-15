export const WAVE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const MODULE_OPTIONS = ['settings', 'search', 'dashboard', 'reports', 'admin', 'legacy'] as const;
export type Module = typeof MODULE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'verified', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const GATE_TYPE_OPTIONS = ['test_coverage', 'performance', 'security', 'code_review'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export const QUALITY_GATE_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'waived'] as const;
export type QualityGateStatus = typeof QUALITY_GATE_STATUS_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['migration_director', 'react_platform_lead', 'angular_sme', 'qa_lead', 'devops_lead', 'react_specialist', 'migration_engineer'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['bundle_size', 'fcp', 'tti', 'memory_usage', 'event_bus_throughput', 'websocket_latency'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'performance', 'api_contract'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const ROLLBACK_STATUS_OPTIONS = ['initiated', 'in_progress', 'completed', 'failed'] as const;
export type RollbackStatus = typeof ROLLBACK_STATUS_OPTIONS[number];
export const BUDGET_CATEGORY_OPTIONS = ['personnel', 'infrastructure', 'tools', 'training', 'contingency'] as const;
export type BudgetCategory = typeof BUDGET_CATEGORY_OPTIONS[number];
export const ESCALATION_TYPE_OPTIONS = ['test_coverage', 'performance', 'critical_defect', 'budget', 'timeline'] as const;
export type EscalationType = typeof ESCALATION_TYPE_OPTIONS[number];
export const ESCALATION_STATUS_OPTIONS = ['open', 'acknowledged', 'resolved', 'closed'] as const;
export type EscalationStatus = typeof ESCALATION_STATUS_OPTIONS[number];
export interface DashboardSummaryResponse {
  total_components?: number;
  migrated_components?: number;
  migration_percent?: number;
  current_wave?: number;
  current_wave_progress?: number;
  bundle_size_kb?: number;
  bundle_size_target_kb?: number;
  fcp_seconds?: number;
  fcp_target_seconds?: number;
  tti_seconds?: number;
  tti_target_seconds?: number;
  test_pass_rate?: number;
  test_pass_rate_target?: number;
  technical_debt_score?: number;
  team_react_proficiency?: number;
  open_defects?: number;
  critical_defects?: number;
  active_escalations?: number;
  budget_utilized?: number;
  budget_total?: number;
  days_remaining?: number;
}
export interface WaveResponse {
  id: string;
  wave_number: number;
  name: string;
  module_name: Module;
  description?: string;
  status: WaveStatus;
  planned_start_date: string;
  planned_end_date: string;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  target_component_count: number;
  migrated_component_count: number;
  progress_percent: number;
  target_test_pass_rate: number;
  actual_test_pass_rate?: number | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface WaveCreateRequest {
  wave_number: number;
  name: string;
  module_name: Module;
  description?: string;
  planned_start_date: string;
  planned_end_date: string;
  target_component_count: number;
  target_test_pass_rate: number;
}
export interface WaveUpdateRequest {
  name?: string;
  description?: string;
  status?: WaveStatus;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  migrated_component_count?: number;
  actual_test_pass_rate?: number;
  notes?: string | null;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
}
export interface ComponentResponse {
  id: string;
  wave_id: string;
  name: string;
  angular_path: string;
  react_path?: string | null;
  module: Module;
  complexity: Complexity;
  status: ComponentStatus;
  assigned_to_id?: string | null;
  assigned_to_name?: string | null;
  has_websocket: boolean;
  has_redux_bridge: boolean;
  estimated_hours: number;
  actual_hours?: number | null;
  dependencies: string[];
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreateRequest {
  wave_id: string;
  name: string;
  angular_path: string;
  react_path?: string | null;
  module: Module;
  complexity: Complexity;
  assigned_to_id?: string | null;
  has_websocket?: boolean;
  has_redux_bridge?: boolean;
  estimated_hours: number;
  dependencies?: string[];
  notes?: string | null;
}
export interface ComponentUpdateRequest {
  react_path?: string | null;
  complexity?: Complexity;
  status?: ComponentStatus;
  assigned_to_id?: string | null;
  has_websocket?: boolean;
  has_redux_bridge?: boolean;
  actual_hours?: number | null;
  dependencies?: string[];
  notes?: string | null;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentListParams {
  search?: string;
  wave_id?: string;
  module?: Module;
  status?: ComponentStatus;
  complexity?: Complexity;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityGateResponse {
  id: string;
  wave_id: string;
  gate_type: GateType;
  status: QualityGateStatus;
  threshold_value: number;
  actual_value?: number | null;
  evaluated_by_id?: string | null;
  evaluated_by_name?: string | null;
  evaluated_at?: string | null;
  waiver_reason?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface QualityGateCreateRequest {
  wave_id: string;
  gate_type: GateType;
  threshold_value: number;
  notes?: string | null;
}
export interface QualityGateUpdateRequest {
  status?: QualityGateStatus;
  actual_value?: number | null;
  evaluated_by_id?: string | null;
  waiver_reason?: string | null;
  notes?: string | null;
}
export interface QualityGateListResponse {
  items: QualityGateResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityGateListParams {
  wave_id?: string;
  gate_type?: GateType;
  status?: QualityGateStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  react_proficiency: number;
  angular_proficiency: number;
  availability_percent: number;
  assigned_component_count: number;
  is_active: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreateRequest {
  name: string;
  email: string;
  role: TeamRole;
  react_proficiency: number;
  angular_proficiency: number;
  availability_percent: number;
  notes?: string | null;
}
export interface TeamMemberUpdateRequest {
  name?: string;
  role?: TeamRole;
  react_proficiency?: number;
  angular_proficiency?: number;
  availability_percent?: number;
  is_active?: boolean;
  notes?: string | null;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  component_id?: string | null;
  component_name?: string | null;
  wave_id?: string | null;
  title: string;
  description: string;
  severity: Severity;
  status: DefectStatus;
  assigned_to_id?: string | null;
  assigned_to_name?: string | null;
  reported_by_id?: string | null;
  reported_by_name?: string | null;
  resolution?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreateRequest {
  component_id?: string | null;
  wave_id?: string | null;
  title: string;
  description: string;
  severity: Severity;
  assigned_to_id?: string | null;
  reported_by_id?: string | null;
}
export interface DefectUpdateRequest {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  assigned_to_id?: string | null;
  resolution?: string | null;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectListParams {
  search?: string;
  component_id?: string;
  wave_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PerformanceMetricResponse {
  id: string;
  wave_id?: string | null;
  metric_type: MetricType;
  value: number;
  unit: string;
  target_value?: number | null;
  is_target_met: boolean;
  recorded_at: string;
  notes?: string | null;
  created_at: string;
}
export interface PerformanceMetricCreateRequest {
  wave_id?: string | null;
  metric_type: MetricType;
  value: number;
  unit: string;
  target_value?: number | null;
  recorded_at: string;
  notes?: string | null;
}
export interface PerformanceMetricListResponse {
  items: PerformanceMetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PerformanceMetricListParams {
  wave_id?: string;
  metric_type?: MetricType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestResultResponse {
  id: string;
  wave_id?: string | null;
  component_id?: string | null;
  component_name?: string | null;
  test_type: TestType;
  test_suite_name: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  pass_rate: number;
  status: TestStatus;
  duration_seconds: number;
  executed_at: string;
  failure_summary?: string | null;
  created_at: string;
}
export interface TestResultCreateRequest {
  wave_id?: string | null;
  component_id?: string | null;
  test_type: TestType;
  test_suite_name: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  duration_seconds: number;
  executed_at: string;
  failure_summary?: string | null;
}
export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestResultListParams {
  wave_id?: string;
  component_id?: string;
  test_type?: TestType;
  status?: TestStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RollbackResponse {
  id: string;
  wave_id: string;
  component_id?: string | null;
  component_name?: string | null;
  reason: string;
  status: RollbackStatus;
  initiated_by_id: string;
  initiated_by_name: string;
  initiated_at: string;
  completed_at?: string | null;
  duration_minutes?: number | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface RollbackCreateRequest {
  wave_id: string;
  component_id?: string | null;
  reason: string;
  initiated_by_id: string;
  notes?: string | null;
}
export interface RollbackUpdateRequest {
  status?: RollbackStatus;
  notes?: string | null;
}
export interface RollbackListResponse {
  items: RollbackResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RollbackListParams {
  wave_id?: string;
  component_id?: string;
  status?: RollbackStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BudgetAllocationResponse {
  id: string;
  wave_id?: string | null;
  category: BudgetCategory;
  description: string;
  allocated_amount: number;
  spent_amount: number;
  remaining_amount: number;
  utilization_percent: number;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface BudgetAllocationCreateRequest {
  wave_id?: string | null;
  category: BudgetCategory;
  description: string;
  allocated_amount: number;
  notes?: string | null;
}
export interface BudgetAllocationUpdateRequest {
  description?: string;
  allocated_amount?: number;
  spent_amount?: number;
  notes?: string | null;
}
export interface BudgetAllocationListResponse {
  items: BudgetAllocationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BudgetAllocationListParams {
  wave_id?: string;
  category?: BudgetCategory;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EscalationResponse {
  id: string;
  escalation_number: string;
  wave_id?: string | null;
  escalation_type: EscalationType;
  title: string;
  description: string;
  threshold_breached: string;
  actual_value: string;
  status: EscalationStatus;
  raised_by_id: string;
  raised_by_name: string;
  assigned_to_id?: string | null;
  assigned_to_name?: string | null;
  resolution?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface EscalationCreateRequest {
  wave_id?: string | null;
  escalation_type: EscalationType;
  title: string;
  description: string;
  threshold_breached: string;
  actual_value: string;
  raised_by_id: string;
  assigned_to_id?: string | null;
}
export interface EscalationUpdateRequest {
  status?: EscalationStatus;
  assigned_to_id?: string | null;
  resolution?: string | null;
}
export interface EscalationListResponse {
  items: EscalationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EscalationListParams {
  wave_id?: string;
  escalation_type?: EscalationType;
  status?: EscalationStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}