export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'rolled_back'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const MIGRATION_TYPE_OPTIONS = ['automated', 'manual'] as const;
export type MigrationType = typeof MIGRATION_TYPE_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'performance', 'security', 'data_validation'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['passed', 'failed', 'running', 'pending'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export interface MigrationResponse {
  id: string;
  application_name: string;
  description: string;
  migration_type: MigrationType;
  status: MigrationStatus;
  source_framework: string;
  target_framework: string;
  target_completion_date: string;
  estimated_cost_savings: number;
  actual_cost_savings: number | null;
  code_coverage_percentage: number | null;
  performance_variance_percentage: number | null;
  uptime_percentage: number | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationCreate {
  application_name: string;
  description?: string;
  migration_type: MigrationType;
  source_framework: string;
  target_framework: string;
  target_completion_date?: string;
  estimated_cost_savings?: number;
}
export interface MigrationUpdate {
  application_name?: string;
  description?: string;
  status?: MigrationStatus;
  target_completion_date?: string;
  estimated_cost_savings?: number;
  actual_cost_savings?: number;
  code_coverage_percentage?: number;
  performance_variance_percentage?: number;
  uptime_percentage?: number;
}
export interface MigrationListParams {
  search?: string;
  status?: MigrationStatus;
  migration_type?: MigrationType;
  sort_by?: 'application_name' | 'created_at' | 'target_completion_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationListResponse {
  items: MigrationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MigrationStats {
  total_migrations: number;
  by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    rolled_back: number;
  };
  by_type: {
    automated: number;
    manual: number;
  };
  avg_code_coverage: number;
  total_cost_savings: number;
}
export interface TestResultResponse {
  id: string;
  migration_id: string;
  test_type: TestType;
  status: TestStatus;
  tests_passed: number;
  tests_failed: number;
  tests_total: number;
  coverage_percentage: number | null;
  execution_time_seconds: number | null;
  notes: string | null;
  executed_at: string;
  created_at: string;
  updated_at: string;
}
export interface TestResultCreate {
  migration_id: string;
  test_type: TestType;
  status: TestStatus;
  tests_passed?: number;
  tests_failed?: number;
  tests_total?: number;
  coverage_percentage?: number;
  execution_time_seconds?: number;
  notes?: string;
}
export interface TestResultUpdate {
  status?: TestStatus;
  tests_passed?: number;
  tests_failed?: number;
  tests_total?: number;
  coverage_percentage?: number;
  execution_time_seconds?: number;
  notes?: string;
}
export interface TestResultListParams {
  migration_id?: string;
  test_type?: TestType;
  status?: TestStatus;
  sort_by?: 'executed_at' | 'test_type' | 'coverage_percentage';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IncidentResponse {
  id: string;
  incident_number: string;
  migration_id: string;
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  affected_component: string | null;
  resolution_notes: string | null;
  reported_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  migration_id: string;
  title: string;
  description?: string;
  severity: IncidentSeverity;
  affected_component?: string;
}
export interface IncidentUpdate {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  affected_component?: string;
  resolution_notes?: string;
  resolved_at?: string;
}
export interface IncidentListParams {
  migration_id?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  sort_by?: 'reported_at' | 'severity' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}