export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'decommissioned'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const PHP_FRAMEWORK_OPTIONS = ['laravel', 'slim', 'custom', 'symfony'] as const;
export type PhpFramework = typeof PHP_FRAMEWORK_OPTIONS[number];
export const PYTHON_FRAMEWORK_OPTIONS = ['fastapi', 'django', 'flask'] as const;
export type PythonFramework = typeof PYTHON_FRAMEWORK_OPTIONS[number];
export const ISSUE_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type IssueSeverity = typeof ISSUE_SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'load', 'security', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  php_framework: PhpFramework;
  python_framework: PythonFramework;
  lines_of_code: number;
  database_tables: number;
  external_apis: number;
  status: ApplicationStatus;
  progress_percent: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  php_framework: PhpFramework;
  python_framework: PythonFramework;
  lines_of_code: number;
  database_tables?: number;
  external_apis?: number;
  status?: ApplicationStatus;
  progress_percent?: number;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  php_framework?: PhpFramework;
  python_framework?: PythonFramework;
  lines_of_code?: number;
  database_tables?: number;
  external_apis?: number;
  status?: ApplicationStatus;
  progress_percent?: number;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  sort_by?: 'name' | 'lines_of_code' | 'progress_percent' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface IssueResponse {
  id: string;
  issue_number: string;
  title: string;
  description: string | null;
  application_id: string;
  application_name: string;
  severity: IssueSeverity;
  status: IssueStatus;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface IssueCreate {
  title: string;
  description?: string;
  application_id: string;
  severity: IssueSeverity;
  status?: IssueStatus;
  assigned_to?: string | null;
  resolution_notes?: string | null;
}
export interface IssueUpdate {
  title?: string;
  description?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  assigned_to?: string | null;
  resolution_notes?: string | null;
}
export interface IssueListParams {
  search?: string;
  application_id?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IssueListResponse {
  items: IssueResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TestRunResponse {
  id: string;
  application_id: string;
  application_name: string;
  test_type: TestType;
  status: TestStatus;
  tests_total: number;
  tests_passed: number;
  tests_failed: number;
  coverage_percent: number | null;
  execution_time_seconds: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestRunCreate {
  application_id: string;
  test_type: TestType;
  status?: TestStatus;
  tests_total?: number;
  tests_passed?: number;
  tests_failed?: number;
  coverage_percent?: number | null;
  execution_time_seconds?: number | null;
  notes?: string | null;
}
export interface TestRunUpdate {
  status?: TestStatus;
  tests_total?: number;
  tests_passed?: number;
  tests_failed?: number;
  coverage_percent?: number | null;
  execution_time_seconds?: number | null;
  notes?: string | null;
}
export interface TestRunListParams {
  application_id?: string;
  test_type?: TestType;
  status?: TestStatus;
  sort_by?: 'test_type' | 'status' | 'coverage_percent' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestRunListResponse {
  items: TestRunResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_applications: number;
  applications_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    decommissioned: number;
  };
  total_lines_of_code: number;
  migrated_lines_of_code: number;
  total_issues: number;
  open_issues: number;
  critical_issues: number;
  average_coverage_percent: number | null;
  latest_test_runs: TestRunResponse[];
}