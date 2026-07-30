export const PRIORITY_OPTIONS = ['P0', 'P1', 'P2'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const SUITE_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type SuiteStatus = typeof SUITE_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['smoke', 'health_check', 'authentication', 'schema_validation', 'functional'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const HTTP_METHOD_OPTIONS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type HttpMethod = typeof HTTP_METHOD_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed', 'aborted'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export const ENVIRONMENT_TYPE_OPTIONS = ['dev', 'qa', 'staging', 'production'] as const;
export type EnvironmentType = typeof ENVIRONMENT_TYPE_OPTIONS[number];
export const AUTH_TYPE_OPTIONS = ['none', 'oauth2_client_credentials', 'oidc_authorization_code'] as const;
export type AuthType = typeof AUTH_TYPE_OPTIONS[number];
export interface TestSuiteResponse {
  id: string;
  name: string;
  description: string | null;
  priority: Priority;
  status: SuiteStatus;
  tags: string[];
  test_case_count: number;
  created_at: string;
  updated_at: string;
}
export interface TestSuiteCreate {
  name: string;
  description?: string;
  priority: Priority;
  status?: SuiteStatus;
  tags?: string[];
}
export interface TestSuiteUpdate {
  name?: string;
  description?: string;
  priority?: Priority;
  status?: SuiteStatus;
  tags?: string[];
}
export interface TestSuiteListParams {
  search?: string;
  priority?: Priority;
  status?: SuiteStatus;
  sort_by?: 'name' | 'priority' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestSuiteListResponse {
  items: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestCaseResponse {
  id: string;
  name: string;
  description: string | null;
  test_suite_id: string;
  test_suite_name: string;
  test_type: TestType;
  priority: Priority;
  endpoint_url: string | null;
  http_method: HttpMethod | null;
  expected_status_code: number | null;
  request_headers: Record<string, string> | null;
  request_body: string | null;
  assertions: string[];
  timeout_seconds: number;
  retry_count: number;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  name: string;
  description?: string;
  test_suite_id: string;
  test_type: TestType;
  priority: Priority;
  endpoint_url?: string;
  http_method?: HttpMethod;
  expected_status_code?: number;
  request_headers?: Record<string, string>;
  request_body?: string;
  assertions?: string[];
  timeout_seconds?: number;
  retry_count?: number;
}
export interface TestCaseUpdate {
  name?: string;
  description?: string;
  test_type?: TestType;
  priority?: Priority;
  endpoint_url?: string;
  http_method?: HttpMethod;
  expected_status_code?: number;
  request_headers?: Record<string, string>;
  request_body?: string;
  assertions?: string[];
  timeout_seconds?: number;
  retry_count?: number;
}
export interface TestCaseListParams {
  search?: string;
  test_suite_id?: string;
  priority?: Priority;
  test_type?: TestType;
  sort_by?: 'name' | 'priority' | 'test_type' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestCaseListResponse {
  items: TestCaseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExecutionResponse {
  id: string;
  execution_number: string;
  test_suite_id: string;
  test_suite_name: string;
  environment_id: string;
  environment_name: string;
  status: ExecutionStatus;
  parallel_threads: number;
  fail_fast: boolean;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  duration_seconds: number | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}
export interface ExecutionCreate {
  test_suite_id: string;
  environment_id: string;
  parallel_threads?: number;
  fail_fast?: boolean;
}
export interface ExecutionListParams {
  test_suite_id?: string;
  environment?: EnvironmentType;
  status?: ExecutionStatus;
  sort_by?: 'started_at' | 'completed_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnvironmentResponse {
  id: string;
  name: string;
  environment_type: EnvironmentType;
  base_url: string;
  auth_type: AuthType;
  auth_config: Record<string, string> | null;
  default_headers: Record<string, string> | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface EnvironmentCreate {
  name: string;
  environment_type: EnvironmentType;
  base_url: string;
  auth_type?: AuthType;
  auth_config?: Record<string, string>;
  default_headers?: Record<string, string>;
  is_active?: boolean;
}
export interface EnvironmentUpdate {
  name?: string;
  environment_type?: EnvironmentType;
  base_url?: string;
  auth_type?: AuthType;
  auth_config?: Record<string, string> | null;
  default_headers?: Record<string, string> | null;
  is_active?: boolean;
}
export interface EnvironmentListParams {
  search?: string;
  is_active?: boolean;
  sort_by?: 'name' | 'environment_type' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EnvironmentListResponse {
  items: EnvironmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}