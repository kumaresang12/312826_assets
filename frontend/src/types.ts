export const MIGRATION_STATUS_OPTIONS = ['planned', 'in_progress', 'testing', 'completed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'regression'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'blocked', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface MigrationResponse {
  id: string;
  name: string;
  description: string;
  start_date: string;
  target_date: string;
  status: MigrationStatus;
  progress: number;
  components_count: number;
  components_migrated: number;
  created_at: string;
  updated_at: string;
}
export interface MigrationCreate {
  name: string;
  description: string;
  start_date: string;
  target_date: string;
  status?: MigrationStatus;
  progress?: number;
  components_count?: number;
  components_migrated?: number;
}
export interface MigrationUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  target_date?: string;
  status?: MigrationStatus;
  progress?: number;
  components_count?: number;
  components_migrated?: number;
}
export interface MigrationListParams {
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface MigrationListResponse {
  items: MigrationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TestExecutionResponse {
  id: string;
  migration_id: string;
  test_name: string;
  test_type: TestType;
  result: TestResult;
  duration_ms: number;
  executed_at: string;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestExecutionCreate {
  migration_id: string;
  test_name: string;
  test_type: TestType;
  result: TestResult;
  duration_ms?: number;
  executed_at?: string;
  error_message?: string | null;
}
export interface TestExecutionUpdate {
  test_name?: string;
  test_type?: TestType;
  result?: TestResult;
  duration_ms?: number;
  executed_at?: string;
  error_message?: string | null;
}
export interface TestExecutionListParams {
  migration_id?: string;
  result?: string;
  test_type?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TestExecutionListResponse {
  items: TestExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  migration_id: string;
  title: string;
  description: string;
  severity: DefectSeverity;
  status: DefectStatus;
  assignee: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  migration_id: string;
  title: string;
  description: string;
  severity: DefectSeverity;
  status?: DefectStatus;
  assignee?: string | null;
  resolution_notes?: string | null;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  assignee?: string | null;
  resolution_notes?: string | null;
}
export interface DefectListParams {
  migration_id?: string;
  severity?: string;
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_migrations: number;
  migrations_in_progress: number;
  migrations_completed: number;
  total_tests: number;
  tests_passed: number;
  tests_failed: number;
  total_defects: number;
  open_defects: number;
  critical_defects: number;
}