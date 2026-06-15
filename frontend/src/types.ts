export const CATEGORY_OPTIONS = ['authentication', 'core_workflow', 'data_entry_validation', 'search_filtering', 'error_handling'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const PRIORITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated', 'failed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['base_page', 'form_component', 'navigation_component', 'table_component', 'modal_component', 'custom_component'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const PAGE_OBJECT_STATUS_OPTIONS = ['draft', 'implemented', 'tested', 'deprecated'] as const;
export type PageObjectStatus = typeof PAGE_OBJECT_STATUS_OPTIONS[number];
export const FRAMEWORK_OPTIONS = ['playwright', 'selenium'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];
export const EXECUTION_RESULT_OPTIONS = ['passed', 'failed', 'skipped', 'error'] as const;
export type ExecutionResult = typeof EXECUTION_RESULT_OPTIONS[number];
export const BROWSER_OPTIONS = ['chrome', 'firefox', 'edge'] as const;
export type Browser = typeof BROWSER_OPTIONS[number];
export const EXECUTION_MODE_OPTIONS = ['headed', 'headless'] as const;
export type ExecutionMode = typeof EXECUTION_MODE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['p0', 'p1', 'p2'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const DEFECT_TYPE_OPTIONS = ['locator_issue', 'timing_issue', 'assertion_mismatch', 'framework_bug', 'environment_issue', 'other'] as const;
export type DefectType = typeof DEFECT_TYPE_OPTIONS[number];
export const VALIDATION_RESULT_OPTIONS = ['match', 'mismatch', 'pending'] as const;
export type ValidationResult = typeof VALIDATION_RESULT_OPTIONS[number];
export const ROLE_OPTIONS = ['lead', 'senior_developer', 'developer', 'tester', 'trainee'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const PROFICIENCY_LEVEL_OPTIONS = ['foundational', 'intermediate', 'advanced'] as const;
export type ProficiencyLevel = typeof PROFICIENCY_LEVEL_OPTIONS[number];
export const SESSION_TYPE_OPTIONS = ['walkthrough', 'hands_on', 'video', 'documentation_review'] as const;
export type SessionType = typeof SESSION_TYPE_OPTIONS[number];
export const SESSION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export const DOC_TYPE_OPTIONS = ['framework_architecture', 'page_object_guide', 'execution_guide', 'api_reference', 'troubleshooting'] as const;
export type DocType = typeof DOC_TYPE_OPTIONS[number];
export const DOC_STATUS_OPTIONS = ['draft', 'review', 'published', 'archived'] as const;
export type DocStatus = typeof DOC_STATUS_OPTIONS[number];
export const MEETING_TYPE_OPTIONS = ['technical_deep_dive', 'status_review', 'steering_committee', 'defect_triage', 'ad_hoc'] as const;
export type MeetingType = typeof MEETING_TYPE_OPTIONS[number];
export const MEETING_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type MeetingStatus = typeof MEETING_STATUS_OPTIONS[number];
export interface DashboardStatsResponse {
  total_tests?: number;
  migrated_tests?: number;
  validated_tests?: number;
  pending_tests?: number;
  migration_progress_percent?: number;
  parity_pass_rate?: number;
  open_defects_p0?: number;
  open_defects_p1?: number;
  open_defects_p2?: number;
  page_objects_implemented?: number;
  component_reuse_percent?: number;
  avg_execution_time_diff_percent?: number;
  flakiness_rate?: number;
  team_foundational_proficiency?: number;
  team_intermediate_proficiency?: number;
}
export interface TestCase {
  id: string;
  test_id: string;
  name: string;
  description: string | null;
  category: Category;
  priority: Priority;
  migration_status: MigrationStatus;
  playwright_file_path: string | null;
  selenium_file_path: string | null;
  assigned_to: string | null;
  page_objects_used: string[];
  estimated_effort_hours: number | null;
  actual_effort_hours: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  name: string;
  description?: string | null;
  category: Category;
  priority: Priority;
  migration_status?: MigrationStatus;
  playwright_file_path?: string | null;
  selenium_file_path?: string | null;
  assigned_to?: string | null;
  page_objects_used?: string[];
  estimated_effort_hours?: number | null;
  notes?: string | null;
}
export interface TestCaseUpdate {
  name?: string;
  description?: string | null;
  category?: Category;
  priority?: Priority;
  migration_status?: MigrationStatus;
  playwright_file_path?: string | null;
  selenium_file_path?: string | null;
  assigned_to?: string | null;
  page_objects_used?: string[];
  estimated_effort_hours?: number | null;
  actual_effort_hours?: number | null;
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
  description: string | null;
  component_type: ComponentType;
  file_path: string | null;
  status: PageObjectStatus;
  parent_component_id: string | null;
  locators: Record<string, string> | null;
  methods: string[] | null;
  wait_strategies: string[] | null;
  reuse_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PageObjectCreate {
  name: string;
  class_name: string;
  description?: string | null;
  component_type: ComponentType;
  file_path?: string | null;
  status?: PageObjectStatus;
  parent_component_id?: string | null;
  locators?: Record<string, string> | null;
  methods?: string[] | null;
  wait_strategies?: string[] | null;
  notes?: string | null;
}
export interface PageObjectUpdate {
  name?: string;
  class_name?: string;
  description?: string | null;
  component_type?: ComponentType;
  file_path?: string | null;
  status?: PageObjectStatus;
  parent_component_id?: string | null;
  locators?: Record<string, string> | null;
  methods?: string[] | null;
  wait_strategies?: string[] | null;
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
  component_type?: ComponentType;
  status?: PageObjectStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestExecution {
  id: string;
  test_case_id: string;
  framework: Framework;
  result: ExecutionResult;
  browser: Browser;
  execution_mode: ExecutionMode;
  duration_ms: number;
  error_message: string | null;
  stack_trace: string | null;
  screenshot_path: string | null;
  executed_by: string | null;
  executed_at: string;
  created_at: string;
}
export interface TestExecutionCreate {
  test_case_id: string;
  framework: Framework;
  result: ExecutionResult;
  browser: Browser;
  execution_mode: ExecutionMode;
  duration_ms: number;
  error_message?: string | null;
  stack_trace?: string | null;
  screenshot_path?: string | null;
  executed_by?: string | null;
  executed_at: string;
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
  result?: ExecutionResult;
  browser?: Browser;
  execution_mode?: ExecutionMode;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Defect {
  id: string;
  defect_id: string;
  title: string;
  description: string;
  severity: Severity;
  status: DefectStatus;
  defect_type: DefectType;
  test_case_id: string | null;
  test_execution_id: string | null;
  assigned_to: string | null;
  reported_by: string;
  resolution_notes: string | null;
  sla_due_at: string;
  is_sla_breached: boolean;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description: string;
  severity: Severity;
  status?: DefectStatus;
  defect_type: DefectType;
  test_case_id?: string | null;
  test_execution_id?: string | null;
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
  resolution_notes?: string | null;
  resolved_at?: string | null;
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
  severity?: Severity;
  status?: DefectStatus;
  defect_type?: DefectType;
  test_case_id?: string;
  assigned_to?: string;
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
  validation_result: ValidationResult;
  playwright_result: ExecutionResult;
  selenium_result: ExecutionResult;
  playwright_duration_ms: number;
  selenium_duration_ms: number;
  execution_time_diff_percent: number;
  mismatch_details: string | null;
  validated_by: string | null;
  validated_at: string;
  created_at: string;
}
export interface ParityValidationCreate {
  test_case_id: string;
  playwright_execution_id: string;
  selenium_execution_id: string;
  validation_result: ValidationResult;
  playwright_result: ExecutionResult;
  selenium_result: ExecutionResult;
  playwright_duration_ms: number;
  selenium_duration_ms: number;
  mismatch_details?: string | null;
  validated_by?: string | null;
  validated_at: string;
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
  validation_result?: ValidationResult;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ParitySummaryResponse {
  total_validations?: number;
  match_count?: number;
  mismatch_count?: number;
  pending_count?: number;
  parity_rate_percent?: number;
  avg_execution_time_diff_percent?: number;
  tests_within_15_percent_threshold?: number;
  tests_exceeding_threshold?: number;
}
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  proficiency_level: ProficiencyLevel;
  tests_migrated: number;
  defects_resolved: number;
  training_sessions_completed: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  proficiency_level?: ProficiencyLevel;
  notes?: string | null;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  proficiency_level?: ProficiencyLevel;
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
  proficiency_level?: ProficiencyLevel;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TrainingSession {
  id: string;
  title: string;
  description: string | null;
  session_type: SessionType;
  status: SessionStatus;
  scheduled_at: string;
  duration_minutes: number;
  presenter: string | null;
  attendees: string[];
  recording_url: string | null;
  materials_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TrainingSessionCreate {
  title: string;
  description?: string | null;
  session_type: SessionType;
  status?: SessionStatus;
  scheduled_at: string;
  duration_minutes: number;
  presenter?: string | null;
  attendees?: string[];
  recording_url?: string | null;
  materials_url?: string | null;
  notes?: string | null;
}
export interface TrainingSessionUpdate {
  title?: string;
  description?: string | null;
  session_type?: SessionType;
  status?: SessionStatus;
  scheduled_at?: string;
  duration_minutes?: number;
  presenter?: string | null;
  attendees?: string[];
  recording_url?: string | null;
  materials_url?: string | null;
  notes?: string | null;
}
export interface TrainingSessionListResponse {
  items: TrainingSession[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TrainingSessionListParams {
  search?: string;
  session_type?: SessionType;
  status?: SessionStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Documentation {
  id: string;
  title: string;
  doc_type: DocType;
  status: DocStatus;
  content: string;
  file_path: string | null;
  version: string;
  author: string;
  reviewer: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface DocumentationCreate {
  title: string;
  doc_type: DocType;
  status?: DocStatus;
  content: string;
  file_path?: string | null;
  version: string;
  author: string;
  reviewer?: string | null;
  tags?: string[];
}
export interface DocumentationUpdate {
  title?: string;
  doc_type?: DocType;
  status?: DocStatus;
  content?: string;
  file_path?: string | null;
  version?: string;
  author?: string;
  reviewer?: string | null;
  tags?: string[];
}
export interface DocumentationListResponse {
  items: Documentation[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentationListParams {
  search?: string;
  doc_type?: DocType;
  status?: DocStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Meeting {
  id: string;
  title: string;
  description: string | null;
  meeting_type: MeetingType;
  status: MeetingStatus;
  scheduled_at: string;
  duration_minutes: number;
  organizer: string;
  attendees: string[];
  agenda: string | null;
  meeting_notes: string | null;
  action_items: string[];
  meeting_link: string | null;
  created_at: string;
  updated_at: string;
}
export interface MeetingCreate {
  title: string;
  description?: string | null;
  meeting_type: MeetingType;
  status?: MeetingStatus;
  scheduled_at: string;
  duration_minutes: number;
  organizer: string;
  attendees?: string[];
  agenda?: string | null;
  meeting_link?: string | null;
}
export interface MeetingUpdate {
  title?: string;
  description?: string | null;
  meeting_type?: MeetingType;
  status?: MeetingStatus;
  scheduled_at?: string;
  duration_minutes?: number;
  organizer?: string;
  attendees?: string[];
  agenda?: string | null;
  meeting_notes?: string | null;
  action_items?: string[];
  meeting_link?: string | null;
}
export interface MeetingListResponse {
  items: Meeting[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MeetingListParams {
  search?: string;
  meeting_type?: MeetingType;
  status?: MeetingStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}