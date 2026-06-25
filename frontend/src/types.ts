export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TIER_OPTIONS = [1, 2, 3] as const;
export type Tier = typeof TIER_OPTIONS[number];
export const MIGRATION_PATTERN_OPTIONS = ['direct_port', 'smart_composable', 'state_migration', 'incremental'] as const;
export type MigrationPattern = typeof MIGRATION_PATTERN_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'component', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  tier: Tier;
  status: ApplicationStatus;
  repository_url: string | null;
  progress_percent: number;
  target_bundle_size_kb: number;
  target_tti_ms: number;
  component_count: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  tier: Tier;
  repository_url?: string;
  target_bundle_size_kb?: number;
  target_tti_ms?: number;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  status?: ApplicationStatus;
  repository_url?: string;
  progress_percent?: number;
  target_bundle_size_kb?: number;
  target_tti_ms?: number;
}
export interface ApplicationListParams {
  tier?: number;
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ComponentResponse {
  id: string;
  application_id: string;
  application_name: string;
  name: string;
  angular_path: string | null;
  vue_path: string | null;
  migration_pattern: MigrationPattern;
  migration_status: MigrationStatus;
  complexity: Complexity;
  notes: string | null;
  latest_coverage_percent: number | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  application_id: string;
  name: string;
  angular_path?: string;
  vue_path?: string;
  migration_pattern: MigrationPattern;
  complexity?: Complexity;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  vue_path?: string;
  migration_pattern?: MigrationPattern;
  migration_status?: MigrationStatus;
  complexity?: Complexity;
  notes?: string;
}
export interface ComponentListParams {
  application_id?: string;
  migration_status?: string;
  pattern?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TestResultResponse {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  tests_passed: number;
  tests_failed: number;
  coverage_percent: number;
  passed: boolean;
  execution_time_ms: number | null;
  error_log: string | null;
  executed_at: string;
  created_at: string;
}
export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  tests_passed: number;
  tests_failed: number;
  coverage_percent: number;
  execution_time_ms?: number;
  error_log?: string;
}
export interface TestResultListParams {
  component_id?: string;
  test_type?: string;
  passed?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TierProgress {
  tier: number;
  total_apps: number;
  completed_apps: number;
  progress_percent: number;
}
export interface DashboardStats {
  total_applications: number;
  applications_completed: number;
  applications_in_progress: number;
  applications_blocked: number;
  total_components: number;
  components_migrated: number;
  components_validated: number;
  average_coverage_percent: number;
  tier_progress: TierProgress[];
}