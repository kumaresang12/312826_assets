export interface DashboardSummaryResponse {
  total_applications?: number;
  total_components?: number;
  migrated_components?: number;
  migration_progress_percent?: number;
  lines_of_code_migrated?: number;
  total_lines_of_code?: number;
  current_wave?: string;
  days_until_wave_end?: number;
  test_coverage_percent?: number;
  uptime_percent?: number;
  team_training_progress_percent?: number;
  active_feature_flags?: number;
  blocking_issues?: number;
}
export interface VelocityDataPoint {
  date?: string;
  components_migrated?: number;
  lines_of_code_migrated?: number;
}
export interface VelocityResponse {
  period?: 'week' | 'month' | 'quarter';
  data_points?: VelocityDataPoint[];
}
export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export interface WaveResponse {
  id: string;
  name: string;
  description?: string;
  wave_number: number;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  target_migration_percent: number;
  actual_migration_percent: number;
  objectives?: string[];
  created_at: string;
  updated_at: string;
}
export interface WaveCreateRequest {
  name: string;
  description?: string;
  wave_number: number;
  start_date: string;
  end_date: string;
  target_migration_percent: number;
  objectives?: string[];
}
export interface WaveUpdateRequest {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
  target_migration_percent?: number;
  actual_migration_percent?: number;
  objectives?: string[];
}
export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'migrated', 'decommissioned'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description?: string;
  repository_url?: string;
  wave_id?: string | null;
  wave_name?: string | null;
  status: ApplicationStatus;
  priority: Priority;
  lines_of_code: number;
  component_count: number;
  migrated_component_count: number;
  progress_percent: number;
  owner_name?: string;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApplicationCreateRequest {
  name: string;
  description?: string;
  repository_url?: string;
  wave_id?: string | null;
  priority: Priority;
  lines_of_code?: number;
  owner_name?: string;
}
export interface ApplicationUpdateRequest {
  name?: string;
  description?: string;
  repository_url?: string;
  wave_id?: string | null;
  status?: ApplicationStatus;
  priority?: Priority;
  lines_of_code?: number;
  owner_name?: string;
}
export const FRAMEWORK_OPTIONS = ['angular', 'react'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['shared', 'feature', 'page', 'utility'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['active', 'migrating', 'migrated', 'deprecated', 'decommissioned'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  application_id: string;
  application_name: string;
  framework: Framework;
  component_type: ComponentType;
  status: ComponentStatus;
  file_path?: string;
  lines_of_code: number;
  complexity_score: number;
  test_coverage_percent: number;
  react_equivalent_id?: string | null;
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
  name: string;
  description?: string;
  application_id: string;
  framework: Framework;
  component_type: ComponentType;
  file_path?: string;
  lines_of_code?: number;
  complexity_score?: number;
  react_equivalent_id?: string | null;
}
export interface ComponentUpdateRequest {
  name?: string;
  description?: string;
  status?: ComponentStatus;
  file_path?: string;
  lines_of_code?: number;
  complexity_score?: number;
  test_coverage_percent?: number;
  react_equivalent_id?: string | null;
}
export interface MigrationStartRequest {
  assignee_id: string;
  target_wave_id?: string | null;
  notes?: string;
}
export const FEATURE_FLAG_STATUS_OPTIONS = ['enabled', 'disabled', 'rollout'] as const;
export type FeatureFlagStatus = typeof FEATURE_FLAG_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export interface FeatureFlagResponse {
  id: string;
  name: string;
  key: string;
  description?: string;
  component_id?: string | null;
  component_name?: string | null;
  status: FeatureFlagStatus;
  rollout_percentage: number;
  target_environments: Environment[];
  created_at: string;
  updated_at: string;
}
export interface FeatureFlagListResponse {
  items: FeatureFlagResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface FeatureFlagCreateRequest {
  name: string;
  key: string;
  description?: string;
  component_id?: string | null;
  status?: FeatureFlagStatus;
  rollout_percentage?: number;
  target_environments?: Environment[];
}
export interface FeatureFlagUpdateRequest {
  name?: string;
  description?: string;
  status?: FeatureFlagStatus;
  rollout_percentage?: number;
  target_environments?: Environment[];
}
export interface RolloutUpdateRequest {
  rollout_percentage: number;
}
export const TEST_TYPE_OPTIONS = ['visual', 'functional', 'performance', 'integration'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export interface TestSuiteResponse {
  id: string;
  name: string;
  description?: string;
  angular_component_id: string;
  react_component_id: string;
  test_type: TestType;
  status: TestStatus;
  pass_rate: number;
  total_runs: number;
  last_run_at?: string | null;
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
  name: string;
  description?: string;
  angular_component_id: string;
  react_component_id: string;
  test_type: TestType;
}
export interface TestSuiteUpdateRequest {
  name?: string;
  description?: string;
  test_type?: TestType;
}
export interface TestRunResponse {
  id: string;
  suite_id: string;
  suite_name: string;
  status: TestStatus;
  started_at: string;
  completed_at?: string | null;
  duration_ms?: number | null;
  total_assertions: number;
  passed_assertions: number;
  failed_assertions: number;
  angular_output_snapshot?: string | null;
  react_output_snapshot?: string | null;
  diff_report_url?: string | null;
  error_message?: string | null;
  created_at: string;
}
export interface TestRunListResponse {
  items: TestRunResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export const DEPENDENCY_TYPE_OPTIONS = ['npm', 'internal', 'angular_module'] as const;
export type DependencyType = typeof DEPENDENCY_TYPE_OPTIONS[number];
export interface DependencyResponse {
  id: string;
  source_component_id: string;
  source_component_name: string;
  target_component_id?: string | null;
  target_component_name?: string | null;
  dependency_type: DependencyType;
  package_name?: string | null;
  version?: string | null;
  is_blocking: boolean;
  react_alternative?: string | null;
  migration_notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface DependencyListResponse {
  items: DependencyResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DependencyCreateRequest {
  source_component_id: string;
  target_component_id?: string | null;
  dependency_type: DependencyType;
  package_name?: string | null;
  version?: string | null;
  is_blocking?: boolean;
  react_alternative?: string | null;
  migration_notes?: string | null;
}
export interface DependencyUpdateRequest {
  is_blocking?: boolean;
  react_alternative?: string | null;
  migration_notes?: string | null;
}
export const ROLE_OPTIONS = ['developer', 'tech_lead', 'architect', 'qa', 'product_owner'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const SKILL_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export type SkillLevel = typeof SKILL_LEVEL_OPTIONS[number];
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  team?: string;
  react_skill_level: SkillLevel;
  angular_skill_level: SkillLevel;
  training_progress_percent: number;
  assigned_tasks_count: number;
  completed_tasks_count: number;
  avatar_url?: string | null;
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
  team?: string;
  react_skill_level?: SkillLevel;
  angular_skill_level?: SkillLevel;
  avatar_url?: string | null;
}
export interface TeamMemberUpdateRequest {
  name?: string;
  role?: Role;
  team?: string;
  react_skill_level?: SkillLevel;
  angular_skill_level?: SkillLevel;
  avatar_url?: string | null;
}
export const TRAINING_SKILL_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type TrainingSkillLevel = typeof TRAINING_SKILL_LEVEL_OPTIONS[number];
export const TRAINING_CATEGORY_OPTIONS = ['fundamentals', 'hooks', 'state_management', 'testing', 'performance', 'patterns'] as const;
export type TrainingCategory = typeof TRAINING_CATEGORY_OPTIONS[number];
export interface TrainingModuleResponse {
  id: string;
  name: string;
  description?: string;
  skill_level: TrainingSkillLevel;
  category: TrainingCategory;
  duration_hours: number;
  order_index: number;
  content_url?: string | null;
  is_required: boolean;
  enrolled_count: number;
  completion_count: number;
  created_at: string;
  updated_at: string;
}
export interface TrainingModuleCreateRequest {
  name: string;
  description?: string;
  skill_level: TrainingSkillLevel;
  category: TrainingCategory;
  duration_hours: number;
  order_index?: number;
  content_url?: string | null;
  is_required?: boolean;
}
export interface TrainingModuleUpdateRequest {
  name?: string;
  description?: string;
  skill_level?: TrainingSkillLevel;
  category?: TrainingCategory;
  duration_hours?: number;
  order_index?: number;
  content_url?: string | null;
  is_required?: boolean;
}
export const TRAINING_PROGRESS_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type TrainingProgressStatus = typeof TRAINING_PROGRESS_STATUS_OPTIONS[number];
export interface TrainingProgressResponse {
  id: string;
  member_id: string;
  member_name: string;
  module_id: string;
  module_name: string;
  status: TrainingProgressStatus;
  progress_percent: number;
  started_at?: string | null;
  completed_at?: string | null;
  score?: number | null;
  created_at: string;
  updated_at: string;
}
export interface TrainingProgressListResponse {
  items: TrainingProgressResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TrainingProgressCreateRequest {
  member_id: string;
  module_id: string;
}
export interface TrainingProgressUpdateRequest {
  status?: TrainingProgressStatus;
  progress_percent?: number;
  score?: number | null;
}
export const GATE_TYPE_OPTIONS = ['code_coverage', 'performance', 'accessibility', 'security', 'parity'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export const THRESHOLD_OPERATOR_OPTIONS = ['gte', 'lte', 'eq'] as const;
export type ThresholdOperator = typeof THRESHOLD_OPERATOR_OPTIONS[number];
export interface QualityGateResponse {
  id: string;
  name: string;
  description?: string;
  wave_id?: string | null;
  wave_name?: string | null;
  gate_type: GateType;
  threshold_value: number;
  threshold_operator: ThresholdOperator;
  is_blocking: boolean;
  created_at: string;
  updated_at: string;
}
export interface QualityGateCreateRequest {
  name: string;
  description?: string;
  wave_id?: string | null;
  gate_type: GateType;
  threshold_value: number;
  threshold_operator: ThresholdOperator;
  is_blocking?: boolean;
}
export interface QualityGateUpdateRequest {
  name?: string;
  description?: string;
  threshold_value?: number;
  threshold_operator?: ThresholdOperator;
  is_blocking?: boolean;
}
export interface QualityCheckResponse {
  id: string;
  gate_id: string;
  gate_name: string;
  component_id: string;
  component_name: string;
  score: number;
  passed: boolean;
  checked_at: string;
  details?: Record<string, unknown> | null;
  created_at: string;
}
export interface QualityCheckListResponse {
  items: QualityCheckResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityCheckRunRequest {
  gate_id: string;
  component_id: string;
}
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'testing', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  title: string;
  description?: string;
  wave_id?: string | null;
  wave_name?: string | null;
  component_id?: string | null;
  component_name?: string | null;
  assignee_id?: string | null;
  assignee_name?: string | null;
  status: TaskStatus;
  priority: Priority;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  due_date?: string | null;
  is_overdue: boolean;
  blockers?: string[];
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskListResponse {
  items: MigrationTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MigrationTaskCreateRequest {
  title: string;
  description?: string;
  wave_id?: string | null;
  component_id?: string | null;
  assignee_id?: string | null;
  priority: Priority;
  estimated_hours?: number | null;
  due_date?: string | null;
}
export interface MigrationTaskUpdateRequest {
  title?: string;
  description?: string;
  wave_id?: string | null;
  component_id?: string | null;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  due_date?: string | null;
  blockers?: string[];
}
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}
export const DECOMMISSION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'rolled_back'] as const;
export type DecommissionStatus = typeof DECOMMISSION_STATUS_OPTIONS[number];
export interface VerificationChecklistItem {
  item: string;
  checked: boolean;
}
export interface DecommissionRecordResponse {
  id: string;
  component_id: string;
  component_name: string;
  react_replacement_id: string;
  react_replacement_name: string;
  status: DecommissionStatus;
  scheduled_date: string;
  completed_at?: string | null;
  rollback_reason?: string | null;
  verification_checklist?: VerificationChecklistItem[];
  approved_by_id?: string | null;
  approved_by_name?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface DecommissionRecordListResponse {
  items: DecommissionRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DecommissionRecordCreateRequest {
  component_id: string;
  react_replacement_id: string;
  scheduled_date: string;
  verification_checklist?: VerificationChecklistItem[];
  notes?: string | null;
}
export interface DecommissionRecordUpdateRequest {
  scheduled_date?: string;
  verification_checklist?: VerificationChecklistItem[];
  approved_by_id?: string | null;
  notes?: string | null;
}
export interface RollbackRequest {
  reason: string;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}