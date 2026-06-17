export const MIGRATION_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'completed', 'failed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'functional', 'technology', 'acceptance', 'performance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed', 'blocked'] as const;
export type TestExecutionStatus = typeof TEST_EXECUTION_STATUS_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['row_count', 'checksum', 'null_audit', 'fk_integrity', 'pk_integrity', 'performance'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export interface MigrationResponse {
  id: string;
  name: string;
  description: string;
  source_database: string;
  target_database: string;
  status: MigrationStatus;
  target_go_live: string | null;
  owner: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationCreate {
  name: string;
  description?: string;
  source_database: string;
  target_database: string;
  target_go_live?: string;
  owner?: string;
}
export interface MigrationUpdate {
  name?: string;
  description?: string;
  status?: MigrationStatus;
  target_go_live?: string;
  owner?: string;
}
export interface MigrationListParams {
  search?: string;
  status?: string;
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
  test_type: TestType;
  name: string;
  description: string | null;
  status: TestExecutionStatus;
  test_script: string | null;
  expected_result: string | null;
  actual_result: string | null;
  error_message: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestExecutionCreate {
  migration_id: string;
  test_type: TestType;
  name: string;
  description?: string;
  test_script?: string;
  expected_result?: string;
}
export interface TestExecutionUpdate {
  name?: string;
  description?: string;
  status?: TestExecutionStatus;
  test_script?: string;
  expected_result?: string;
  actual_result?: string;
  error_message?: string;
  executed_at?: string;
}
export interface TestExecutionListParams {
  migration_id?: string;
  test_type?: string;
  status?: string;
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
export interface ValidationResponse {
  id: string;
  migration_id: string;
  validation_type: ValidationType;
  table_name: string;
  description: string | null;
  status: ValidationStatus;
  source_value: string | null;
  target_value: string | null;
  threshold_percentage: number | null;
  variance_percentage: number | null;
  error_message: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ValidationCreate {
  migration_id: string;
  validation_type: ValidationType;
  table_name: string;
  description?: string;
  source_value?: string;
  threshold_percentage?: number;
}
export interface ValidationUpdate {
  validation_type?: ValidationType;
  table_name?: string;
  description?: string;
  status?: ValidationStatus;
  source_value?: string;
  target_value?: string;
  threshold_percentage?: number;
  variance_percentage?: number;
  error_message?: string;
}
export interface ValidationListParams {
  migration_id?: string;
  validation_type?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ValidationListResponse {
  items: ValidationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_migrations: number;
  active_migrations: number;
  completed_migrations: number;
  total_tests: number;
  tests_passed: number;
  tests_failed: number;
  total_validations: number;
  validations_passed: number;
  validations_failed: number;
}