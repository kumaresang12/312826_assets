export const COMPONENT_TYPE_OPTIONS = ['smart', 'presentational'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'testing'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'running'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  component_type: ComponentType;
  migration_status: MigrationStatus;
  test_coverage: number;
  angular_path: string;
  react_path: string;
  description: string | null;
  complexity_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  component_type: ComponentType;
  migration_status?: MigrationStatus;
  test_coverage?: number;
  angular_path: string;
  react_path: string;
  description?: string | null;
  complexity_score?: number | null;
}

export interface ComponentUpdate {
  name?: string;
  component_type?: ComponentType;
  migration_status?: MigrationStatus;
  test_coverage?: number;
  angular_path?: string;
  react_path?: string;
  description?: string | null;
  complexity_score?: number | null;
}

export interface ComponentListParams {
  search?: string;
  component_type?: ComponentType;
  migration_status?: MigrationStatus;
  sort_by?: 'name' | 'created_at' | 'test_coverage' | 'migration_status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: Component[];
  total: number;
  page: number;
  page_size: number;
}

export interface Defect {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  severity: Severity;
  status: DefectStatus;
  component_id: string;
  component_name: string;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description?: string | null;
  severity: Severity;
  status?: DefectStatus;
  component_id: string;
  resolution_notes?: string | null;
}

export interface DefectUpdate {
  title?: string;
  description?: string | null;
  severity?: Severity;
  status?: DefectStatus;
  resolution_notes?: string | null;
}

export interface DefectListParams {
  search?: string;
  component_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  sort_by?: 'created_at' | 'severity' | 'status' | 'title';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DefectListResponse {
  items: Defect[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestRun {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  result: TestResult;
  tests_total: number;
  tests_passed: number;
  tests_failed: number;
  coverage_percentage: number;
  duration_seconds: number | null;
  executed_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestRunCreate {
  component_id: string;
  test_type: TestType;
  result: TestResult;
  tests_total: number;
  tests_passed: number;
  tests_failed: number;
  coverage_percentage: number;
  duration_seconds?: number | null;
  executed_at: string;
  notes?: string | null;
}

export interface TestRunUpdate {
  test_type?: TestType;
  result?: TestResult;
  tests_total?: number;
  tests_passed?: number;
  tests_failed?: number;
  coverage_percentage?: number;
  duration_seconds?: number | null;
  executed_at?: string;
  notes?: string | null;
}

export interface TestRunListParams {
  component_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: 'executed_at' | 'coverage_percentage' | 'test_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestRunListResponse {
  items: TestRun[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardSummary {
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_pending: number;
  average_coverage: number;
  total_defects: number;
  open_defects: number;
  resolved_defects: number;
  critical_defects: number;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}