export const STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const COMPONENT_TYPE_OPTIONS = ['vue_component', 'vuex_store', 'router', 'service', 'directive'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const MIGRATION_WAVE_OPTIONS = ['foundation', 'core_services', 'critical_features', 'secondary_features', 'optimization'] as const;
export type MigrationWave = typeof MIGRATION_WAVE_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'wont_fix'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string;
  vue_path: string;
  angularjs_path: string | null;
  component_type: ComponentType;
  migration_wave: MigrationWave;
  status: Status;
  priority: number;
  estimated_hours: number;
  actual_hours: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  vue_path: string;
  angularjs_path?: string | null;
  component_type: ComponentType;
  migration_wave: MigrationWave;
  status?: Status;
  priority: number;
  estimated_hours: number;
  notes?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  angularjs_path?: string | null;
  component_type?: ComponentType;
  migration_wave?: MigrationWave;
  status?: Status;
  priority?: number;
  estimated_hours?: number;
  actual_hours?: number | null;
  notes?: string | null;
}

export interface ComponentListParams {
  search?: string;
  status?: Status;
  migration_wave?: MigrationWave;
  component_type?: ComponentType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: Component[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TestResult {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percent: number;
  passed: boolean;
  run_at: string;
  execution_time_seconds: number;
  error_log: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percent: number;
  run_at: string;
  execution_time_seconds: number;
  error_log?: string | null;
}

export interface TestResultListParams {
  component_id?: string;
  test_type?: TestType;
  passed?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestResultListResponse {
  items: TestResult[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Issue {
  id: string;
  issue_number: string;
  component_id: string | null;
  component_name: string | null;
  title: string;
  description: string;
  severity: Severity;
  issue_status: IssueStatus;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface IssueCreate {
  component_id?: string | null;
  title: string;
  description: string;
  severity: Severity;
  issue_status?: IssueStatus;
}

export interface IssueUpdate {
  component_id?: string | null;
  title?: string;
  description?: string;
  severity?: Severity;
  issue_status?: IssueStatus;
  resolution_notes?: string | null;
}

export interface IssueListParams {
  search?: string;
  component_id?: string;
  severity?: Severity;
  issue_status?: IssueStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface IssueListResponse {
  items: Issue[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    validated: number;
  };
  components_by_wave: {
    foundation: number;
    core_services: number;
    critical_features: number;
    secondary_features: number;
    optimization: number;
  };
  average_coverage_percent: number;
  total_issues: number;
  open_issues: number;
  critical_issues: number;
  total_estimated_hours: number;
  total_actual_hours: number;
}