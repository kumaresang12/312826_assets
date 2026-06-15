export const CATEGORY_OPTIONS = ['login_authentication', 'core_workflow', 'data_entry_validation', 'search_filtering', 'error_handling', 'reporting_export', 'third_party_integrations'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated', 'failed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const PAGE_OBJECT_STATUS_OPTIONS = ['draft', 'implemented', 'tested', 'deprecated'] as const;
export type PageObjectStatus = typeof PAGE_OBJECT_STATUS_OPTIONS[number];
export const LOCATOR_TYPE_OPTIONS = ['css', 'xpath', 'id', 'name', 'class_name', 'test_id'] as const;
export type LocatorType = typeof LOCATOR_TYPE_OPTIONS[number];
export const STABILITY_STATUS_OPTIONS = ['stable', 'unstable', 'needs_review'] as const;
export type StabilityStatus = typeof STABILITY_STATUS_OPTIONS[number];
export const FRAMEWORK_OPTIONS = ['playwright', 'selenium'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['passed', 'failed', 'skipped', 'error'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export const BROWSER_OPTIONS = ['chrome', 'firefox', 'edge'] as const;
export type Browser = typeof BROWSER_OPTIONS[number];
export const EXECUTION_MODE_OPTIONS = ['headed', 'headless'] as const;
export type ExecutionMode = typeof EXECUTION_MODE_OPTIONS[number];
export const PARITY_STATUS_OPTIONS = ['matched', 'mismatched', 'pending'] as const;
export type ParityStatus = typeof PARITY_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const DEFECT_TYPE_OPTIONS = ['timing', 'locator', 'data', 'environment', 'logic', 'flaky'] as const;
export type DefectType = typeof DEFECT_TYPE_OPTIONS[number];
export const MILESTONE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'at_risk', 'blocked'] as const;
export type MilestoneStatus = typeof MILESTONE_STATUS_OPTIONS[number];
export const ROLE_OPTIONS = ['tech_lead', 'qa_engineer', 'qa_manager', 'developer'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const COMPETENCY_LEVEL_OPTIONS = ['foundational', 'intermediate', 'advanced'] as const;
export type CompetencyLevel = typeof COMPETENCY_LEVEL_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['parity', 'execution_performance', 'defect_summary', 'migration_status'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const EXPORT_FORMAT_OPTIONS = ['csv', 'json', 'pdf'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];
export interface TestCase {
  id: string;
  test_id: string;
  name: string;
  description: string;
  category: Category;
  priority: Priority;
  migration_status: MigrationStatus;
  playwright_file_path: string;
  selenium_file_path: string | null;
  assertion_count: number;
  tags: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  name: string;
  description?: string;
  category: Category;
  priority: Priority;
  playwright_file_path: string;
  assertion_count: number;
  tags?: string[];
  notes?: string | null;
}
export interface TestCaseUpdate {
  name?: string;
  description?: string;
  category?: Category;
  priority?: Priority;
  migration_status?: MigrationStatus;
  selenium_file_path?: string | null;
  assertion_count?: number;
  tags?: string[];
  notes?: string | null;
}
export interface TestCaseListResponse {
  items: TestCase[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestCaseListParams {
  search?: string;
  category?: Category;
  migration_status?: MigrationStatus;
  priority?: Priority;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PageObject {
  id: string;
  name: string;
  class_name: string;
  description: string;
  page_url_pattern: string;
  extends_base_page: boolean;
  status: PageObjectStatus;
  locator_count: number;
  method_count: number;
  file_path: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PageObjectCreate {
  name: string;
  class_name: string;
  description?: string;
  page_url_pattern: string;
  extends_base_page?: boolean;
  method_count?: number;
  file_path?: string | null;
  notes?: string | null;
}
export interface PageObjectUpdate {
  name?: string;
  class_name?: string;
  description?: string;
  page_url_pattern?: string;
  extends_base_page?: boolean;
  status?: PageObjectStatus;
  method_count?: number;
  file_path?: string | null;
  notes?: string | null;
}
export interface PageObjectListResponse {
  items: PageObject[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PageObjectListParams {
  search?: string;
  status?: PageObjectStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Locator {
  id: string;
  page_object_id: string;
  name: string;
  locator_type: LocatorType;
  locator_value: string;
  element_description: string;
  stability_status: StabilityStatus;
  last_validated_at: string | null;
  failure_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface LocatorCreate {
  page_object_id: string;
  name: string;
  locator_type: LocatorType;
  locator_value: string;
  element_description?: string;
  notes?: string | null;
}
export interface LocatorUpdate {
  name?: string;
  locator_type?: LocatorType;
  locator_value?: string;
  element_description?: string;
  stability_status?: StabilityStatus;
  notes?: string | null;
}
export interface LocatorListResponse {
  items: Locator[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LocatorListParams {
  search?: string;
  page_object_id?: string;
  locator_type?: LocatorType;
  stability_status?: StabilityStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestExecution {
  id: string;
  execution_number: string;
  test_case_id: string;
  framework: Framework;
  status: ExecutionStatus;
  browser: Browser;
  browser_version: string;
  execution_mode: ExecutionMode;
  duration_ms: number;
  assertion_results: number;
  error_message: string | null;
  stack_trace: string | null;
  screenshot_path: string | null;
  executed_at: string;
  executed_by: string;
  created_at: string;
}
export interface TestExecutionCreate {
  test_case_id: string;
  framework: Framework;
  status: ExecutionStatus;
  browser: Browser;
  browser_version?: string;
  execution_mode: ExecutionMode;
  duration_ms: number;
  assertion_results: number;
  error_message?: string | null;
  stack_trace?: string | null;
  screenshot_path?: string | null;
  executed_at: string;
  executed_by: string;
}
export interface TestExecutionListResponse {
  items: TestExecution[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestExecutionListParams {
  test_case_id?: string;
  framework?: Framework;
  status?: ExecutionStatus;
  browser?: Browser;
  execution_mode?: ExecutionMode;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ParityValidation {
  id: string;
  test_case_id: string;
  playwright_execution_id: string;
  selenium_execution_id: string;
  parity_status: ParityStatus;
  status_match: boolean;
  assertion_match: boolean;
  duration_variance_percent: number;
  duration_within_tolerance: boolean;
  mismatch_details: string | null;
  validated_at: string;
  validated_by: string;
  created_at: string;
}
export interface ParityValidationCreate {
  test_case_id: string;
  playwright_execution_id: string;
  selenium_execution_id: string;
  mismatch_details?: string | null;
  validated_by: string;
}
export interface ParityValidationListResponse {
  items: ParityValidation[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ParityValidationListParams {
  test_case_id?: string;
  parity_status?: ParityStatus;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Defect {
  id: string;
  defect_number: string;
  title: string;
  description: string;
  test_case_id: string | null;
  severity: Severity;
  status: DefectStatus;
  defect_type: DefectType;
  assigned_to: string | null;
  root_cause: string | null;
  resolution: string | null;
  reported_by: string;
  resolved_at: string | null;
  sla_due_at: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description: string;
  test_case_id?: string | null;
  severity: Severity;
  defect_type: DefectType;
  assigned_to?: string | null;
  reported_by: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  defect_type?: DefectType;
  assigned_to?: string | null;
  root_cause?: string | null;
  resolution?: string | null;
}
export interface DefectListResponse {
  items: Defect[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectListParams {
  search?: string;
  test_case_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  defect_type?: DefectType;
  assigned_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Milestone {
  id: string;
  name: string;
  description: string;
  week_number: number;
  status: MilestoneStatus;
  due_date: string;
  completion_percentage: number;
  deliverables: string[];
  blockers: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface MilestoneCreate {
  name: string;
  description?: string;
  week_number: number;
  due_date: string;
  deliverables?: string[];
  notes?: string | null;
}
export interface MilestoneUpdate {
  name?: string;
  description?: string;
  status?: MilestoneStatus;
  due_date?: string;
  completion_percentage?: number;
  deliverables?: string[];
  blockers?: string | null;
  notes?: string | null;
}
export interface MilestoneListResponse {
  items: Milestone[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MilestoneListParams {
  week_number?: number;
  status?: MilestoneStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  competency_level: CompetencyLevel;
  training_completed: boolean;
  training_completed_at: string | null;
  assigned_test_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  competency_level?: CompetencyLevel;
  notes?: string | null;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  competency_level?: CompetencyLevel;
  training_completed?: boolean;
  notes?: string | null;
}
export interface TeamMemberListResponse {
  items: TeamMember[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  competency_level?: CompetencyLevel;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CategoryStats {
  category: string;
  total: number;
  migrated: number;
  validated: number;
}
export interface MigrationStats {
  total_tests: number;
  pending_count: number;
  in_progress_count: number;
  migrated_count: number;
  validated_count: number;
  failed_count: number;
  migration_percentage: number;
  validation_percentage: number;
  by_category: CategoryStats[];
}
export interface ParitySummary {
  total_validations: number;
  matched_count: number;
  mismatched_count: number;
  pending_count: number;
  parity_rate: number;
  avg_duration_variance_percent: number;
  within_tolerance_count: number;
}
export interface SeverityCount {
  severity: string;
  count: number;
}
export interface TypeCount {
  type: string;
  count: number;
}
export interface DefectSummary {
  total_defects: number;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  by_severity: SeverityCount[];
  by_type: TypeCount[];
  overdue_count: number;
}
export interface ParityTestResult {
  test_case_id: string;
  test_name: string;
  category: string;
  parity_status: string;
  playwright_status: string;
  selenium_status: string;
  playwright_duration_ms: number;
  selenium_duration_ms: number;
  duration_variance_percent: number;
}
export interface ParityReport {
  generated_at: string;
  date_range: { from: string; to: string };
  summary: ParitySummary;
  test_results: ParityTestResult[];
}
export interface FrameworkStats {
  total_executions: number;
  pass_rate: number;
  avg_duration_ms: number;
  min_duration_ms: number;
  max_duration_ms: number;
}
export interface PerformanceComparison {
  avg_duration_diff_percent: number;
  pass_rate_diff: number;
  within_tolerance: boolean;
}
export interface ExecutionPerformanceReport {
  generated_at: string;
  date_range: { from: string; to: string };
  playwright_stats: FrameworkStats;
  selenium_stats: FrameworkStats;
  comparison: PerformanceComparison;
}
export interface ReportExportRequest {
  report_type: ReportType;
  format: ExportFormat;
  from_date?: string | null;
  to_date?: string | null;
  filters?: Record<string, unknown> | null;
}
export interface ReportExportResponse {
  export_id: string;
  download_url: string;
  expires_at: string;
  file_name: string;
}