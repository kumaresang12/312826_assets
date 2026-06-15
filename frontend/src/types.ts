export const CATEGORY_OPTIONS = ['authentication', 'core_workflow', 'data_entry', 'search_filtering', 'error_handling'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const PRIORITY_OPTIONS = ['high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const ESTIMATED_COMPLEXITY_OPTIONS = ['simple', 'moderate', 'complex'] as const;
export type EstimatedComplexity = typeof ESTIMATED_COMPLEXITY_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['base', 'form', 'navigation', 'table', 'modal', 'custom'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const PAGE_OBJECT_STATUS_OPTIONS = ['draft', 'implemented', 'tested', 'approved'] as const;
export type PageObjectStatus = typeof PAGE_OBJECT_STATUS_OPTIONS[number];
export const WAIT_STRATEGY_OPTIONS = ['explicit', 'fluent', 'custom'] as const;
export type WaitStrategy = typeof WAIT_STRATEGY_OPTIONS[number];
export const SELENIUM_TEST_STATUS_OPTIONS = ['draft', 'implemented', 'passing', 'failing', 'validated'] as const;
export type SeleniumTestStatus = typeof SELENIUM_TEST_STATUS_OPTIONS[number];
export const BROWSER_OPTIONS = ['chrome', 'firefox', 'edge'] as const;
export type Browser = typeof BROWSER_OPTIONS[number];
export const EXECUTION_MODE_OPTIONS = ['headed', 'headless'] as const;
export type ExecutionMode = typeof EXECUTION_MODE_OPTIONS[number];
export const RESULT_OPTIONS = ['passed', 'failed', 'skipped', 'error'] as const;
export type Result = typeof RESULT_OPTIONS[number];
export const DEFECT_PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'deferred'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const DEFECT_TYPE_OPTIONS = ['migration_bug', 'flakiness', 'assertion_mismatch', 'timing_issue', 'locator_issue', 'framework_bug'] as const;
export type DefectType = typeof DEFECT_TYPE_OPTIONS[number];
export const VALIDATION_RESULT_OPTIONS = ['matched', 'mismatched', 'partial'] as const;
export type ValidationResult = typeof VALIDATION_RESULT_OPTIONS[number];
export const ROLE_OPTIONS = ['developer', 'qa_engineer', 'tech_lead', 'project_manager'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const PROFICIENCY_LEVEL_OPTIONS = ['beginner', 'foundational', 'intermediate', 'advanced'] as const;
export type ProficiencyLevel = typeof PROFICIENCY_LEVEL_OPTIONS[number];
export const DOC_TYPE_OPTIONS = ['framework_architecture', 'page_object_guide', 'execution_guide', 'training_material', 'api_reference'] as const;
export type DocType = typeof DOC_TYPE_OPTIONS[number];

export interface PlaywrightTestResponse {
  id: string;
  name: string;
  description: string | null;
  category: Category;
  priority: Priority;
  source_file_path: string;
  source_code: string;
  assertions_count: number;
  has_async_await: boolean;
  estimated_complexity: EstimatedComplexity;
  migration_status: MigrationStatus;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface PlaywrightTestCreate {
  name: string;
  description?: string;
  category: Category;
  priority?: Priority;
  source_file_path: string;
  source_code: string;
  assertions_count?: number;
  has_async_await?: boolean;
  estimated_complexity?: EstimatedComplexity;
  tags?: string[];
}
export interface PlaywrightTestUpdate {
  name?: string;
  description?: string;
  category?: Category;
  priority?: Priority;
  source_code?: string;
  assertions_count?: number;
  has_async_await?: boolean;
  estimated_complexity?: EstimatedComplexity;
  migration_status?: MigrationStatus;
  tags?: string[];
}
export interface PlaywrightTestListParams {
  category?: Category;
  priority?: Priority;
  migration_status?: MigrationStatus;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PlaywrightTestListResponse {
  items: PlaywrightTestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PageObjectResponse {
  id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  class_name: string;
  package_path: string | null;
  source_code: string | null;
  locators: Record<string, string>;
  methods: string[];
  dependencies: string[];
  status: PageObjectStatus;
  reuse_count: number;
  created_at: string;
  updated_at: string;
}
export interface PageObjectCreate {
  name: string;
  description?: string;
  component_type: ComponentType;
  class_name: string;
  package_path?: string;
  source_code?: string;
  locators?: Record<string, string>;
  methods?: string[];
  dependencies?: string[];
}
export interface PageObjectUpdate {
  name?: string;
  description?: string;
  component_type?: ComponentType;
  class_name?: string;
  package_path?: string;
  source_code?: string;
  locators?: Record<string, string>;
  methods?: string[];
  dependencies?: string[];
  status?: PageObjectStatus;
}
export interface PageObjectListParams {
  component_type?: ComponentType;
  status?: PageObjectStatus;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PageObjectListResponse {
  items: PageObjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SeleniumTestResponse {
  id: string;
  name: string;
  description: string | null;
  category: Category;
  class_name: string;
  method_name: string | null;
  package_path: string | null;
  source_code: string | null;
  playwright_test_id: string;
  playwright_test_name: string;
  page_objects_used: string[];
  wait_strategy: WaitStrategy;
  retry_enabled: boolean;
  status: SeleniumTestStatus;
  execution_time_ms: number | null;
  created_at: string;
  updated_at: string;
}
export interface SeleniumTestCreate {
  name: string;
  description?: string;
  category: Category;
  class_name: string;
  method_name?: string;
  package_path?: string;
  source_code?: string;
  playwright_test_id: string;
  page_objects_used?: string[];
  wait_strategy?: WaitStrategy;
  retry_enabled?: boolean;
}
export interface SeleniumTestUpdate {
  name?: string;
  description?: string;
  category?: Category;
  class_name?: string;
  method_name?: string;
  package_path?: string;
  source_code?: string;
  page_objects_used?: string[];
  wait_strategy?: WaitStrategy;
  retry_enabled?: boolean;
  status?: SeleniumTestStatus;
  execution_time_ms?: number;
}
export interface SeleniumTestListParams {
  category?: Category;
  status?: SeleniumTestStatus;
  playwright_test_id?: string;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SeleniumTestListResponse {
  items: SeleniumTestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestExecutionResponse {
  id: string;
  selenium_test_id: string;
  selenium_test_name: string;
  browser: Browser;
  execution_mode: ExecutionMode;
  result: Result;
  duration_ms: number | null;
  error_message: string | null;
  stack_trace: string | null;
  screenshot_url: string | null;
  logs: string | null;
  executed_at: string;
}
export interface TestExecutionCreate {
  selenium_test_id: string;
  browser: Browser;
  execution_mode: ExecutionMode;
  result: Result;
  duration_ms?: number;
  error_message?: string;
  stack_trace?: string;
  screenshot_url?: string;
  logs?: string;
}
export interface TestExecutionListParams {
  selenium_test_id?: string;
  browser?: Browser;
  execution_mode?: ExecutionMode;
  result?: Result;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestExecutionListResponse {
  items: TestExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  priority: DefectPriority;
  status: DefectStatus;
  defect_type: DefectType;
  selenium_test_id: string | null;
  selenium_test_name: string | null;
  test_execution_id: string | null;
  assigned_to: string | null;
  root_cause: string | null;
  resolution_notes: string | null;
  sla_due_at: string | null;
  sla_breached: boolean;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}
export interface DefectCreate {
  title: string;
  description?: string;
  priority: DefectPriority;
  defect_type: DefectType;
  selenium_test_id?: string;
  test_execution_id?: string;
  assigned_to?: string;
  root_cause?: string;
  resolution_notes?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  defect_type?: DefectType;
  assigned_to?: string;
  root_cause?: string;
  resolution_notes?: string;
}
export interface DefectListParams {
  priority?: DefectPriority;
  status?: DefectStatus;
  defect_type?: DefectType;
  selenium_test_id?: string;
  assigned_to?: string;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ParityValidationResponse {
  id: string;
  playwright_tests_run: number;
  playwright_tests_passed: number;
  playwright_pass_rate: number;
  selenium_tests_run: number;
  selenium_tests_passed: number;
  selenium_pass_rate: number;
  parity_percentage: number;
  validation_result: ValidationResult;
  mismatched_tests: string[];
  notes: string | null;
  validated_at: string;
}
export interface ParityValidationCreate {
  playwright_tests_run: number;
  playwright_tests_passed?: number;
  selenium_tests_run: number;
  selenium_tests_passed?: number;
  mismatched_tests?: string[];
  notes?: string;
}
export interface ParityValidationListParams {
  validation_result?: ValidationResult;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ParityValidationListResponse {
  items: ParityValidationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  proficiency_level: ProficiencyLevel;
  training_completed: boolean;
  tests_migrated: number;
  specializations: string[];
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  proficiency_level?: ProficiencyLevel;
  training_completed?: boolean;
  specializations?: string[];
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  proficiency_level?: ProficiencyLevel;
  training_completed?: boolean;
  tests_migrated?: number;
  specializations?: string[];
}
export interface TeamMemberListParams {
  role?: Role;
  proficiency_level?: ProficiencyLevel;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentationResponse {
  id: string;
  title: string;
  doc_type: DocType;
  content: string;
  version: string;
  author: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface DocumentationCreate {
  title: string;
  doc_type: DocType;
  content: string;
  version?: string;
  author?: string;
  tags?: string[];
}
export interface DocumentationUpdate {
  title?: string;
  doc_type?: DocType;
  content?: string;
  version?: string;
  author?: string;
  tags?: string[];
}
export interface DocumentationListParams {
  doc_type?: DocType;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DocumentationListResponse {
  items: DocumentationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_playwright_tests: number;
  total_selenium_tests: number;
  migration_percentage: number;
  tests_pending: number;
  tests_in_progress: number;
  tests_migrated: number;
  tests_validated: number;
  page_objects_count: number;
  component_reuse_percentage: number;
  open_defects_count: number;
  p0_defects_count: number;
  latest_parity_percentage: number | null;
  average_execution_time_ms: number | null;
  flakiness_rate: number;
  team_members_trained: number;
  team_members_total: number;
}
export interface CategoryProgress {
  category: string;
  total_tests: number;
  migrated_tests: number;
  validated_tests: number;
  progress_percentage: number;
}
export interface MigrationProgressResponse {
  categories: CategoryProgress[];
}
export interface TrendDataPoint {
  date: string;
  value: number;
}
export interface QualityMetricsResponse {
  pass_rate_trend: TrendDataPoint[];
  flakiness_trend: TrendDataPoint[];
  execution_time_trend: TrendDataPoint[];
  defects_trend: TrendDataPoint[];
}
export interface BatchImportResponse {
  imported_count: number;
  failed_count: number;
  errors: string[];
}