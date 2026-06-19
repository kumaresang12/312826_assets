export const TEST_SUITE_STATUS_OPTIONS = ['active', 'archived', 'draft'] as const;
export type TestSuiteStatus = typeof TEST_SUITE_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'functional', 'performance', 'acceptance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const RESULT_OPTIONS = ['passed', 'failed', 'blocked', 'skipped'] as const;
export type Result = typeof RESULT_OPTIONS[number];
export interface TestSuite {
  id: string;
  name: string;
  description: string | null;
  status: TestSuiteStatus;
  test_case_count: number;
  created_at: string;
  updated_at: string;
}
export interface TestSuiteCreate {
  name: string;
  description?: string | null;
  status?: TestSuiteStatus;
}
export interface TestSuiteUpdate {
  name?: string;
  description?: string | null;
  status?: TestSuiteStatus;
}
export interface TestSuiteListResponse {
  items: TestSuite[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestSuiteListParams {
  search?: string;
  status?: TestSuiteStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestCase {
  id: string;
  test_case_number: string;
  test_suite_id: string;
  test_suite_name: string;
  title: string;
  description: string | null;
  preconditions: string | null;
  steps: string;
  expected_result: string;
  priority: Priority;
  test_type: TestType;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  test_suite_id: string;
  title: string;
  description?: string | null;
  preconditions?: string | null;
  steps: string;
  expected_result: string;
  priority: Priority;
  test_type: TestType;
}
export interface TestCaseUpdate {
  test_suite_id?: string;
  title?: string;
  description?: string | null;
  preconditions?: string | null;
  steps?: string;
  expected_result?: string;
  priority?: Priority;
  test_type?: TestType;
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
  test_suite_id?: string;
  priority?: Priority;
  test_type?: TestType;
  sort_by?: 'title' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestExecution {
  id: string;
  execution_number: string;
  test_case_id: string;
  test_case_title: string;
  test_suite_name: string;
  result: Result;
  duration_ms: number | null;
  executed_by: string;
  environment: string | null;
  notes: string | null;
  executed_at: string;
  created_at: string;
}
export interface TestExecutionCreate {
  test_case_id: string;
  result: Result;
  duration_ms?: number | null;
  executed_by: string;
  environment?: string | null;
  notes?: string | null;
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
  test_suite_id?: string;
  result?: Result;
  executed_after?: string;
  executed_before?: string;
  sort_by?: 'executed_at' | 'duration_ms';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_test_suites: number;
  total_test_cases: number;
  total_executions: number;
  passed_count: number;
  failed_count: number;
  blocked_count: number;
  skipped_count: number;
  pass_rate_percentage: number;
  recent_executions: TestExecution[];
}