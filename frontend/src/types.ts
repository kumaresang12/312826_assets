export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface TestSuiteRequest {
  name: string;
  description?: string | null;
  service_name: string;
  test_type: TestType;
  endpoints?: string[];
  configuration?: Record<string, unknown> | null;
  status?: TestSuiteStatus;
}

export interface TestSuiteResponse {
  id: string;
  name: string;
  description?: string | null;
  service_name: string;
  test_type: TestType;
  endpoints?: string[];
  configuration?: Record<string, unknown> | null;
  status: TestSuiteStatus;
  current_coverage?: number;
  last_execution_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestExecutionRequest {
  test_suite_id: string;
  environment: Environment;
  triggered_by?: string | null;
  execution_parameters?: Record<string, unknown> | null;
}

export interface TestExecutionResponse {
  id: string;
  test_suite_id: string;
  test_suite_name?: string;
  service_name?: string;
  environment: Environment;
  status: ExecutionStatus;
  triggered_by?: string | null;
  execution_parameters?: Record<string, unknown> | null;
  result_summary?: Record<string, unknown> | null;
  duration_seconds?: number | null;
  tests_total?: number | null;
  tests_passed?: number | null;
  tests_failed?: number | null;
  started_at: string;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface FrameworkConfigRequest {
  name: string;
  description?: string | null;
  config_type: ConfigType;
  environment: Environment;
  config_value: Record<string, unknown>;
  is_active?: boolean;
}

export interface FrameworkConfigResponse {
  id: string;
  name: string;
  description?: string | null;
  config_type: ConfigType;
  environment: Environment;
  config_value: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_test_suites?: number;
  active_test_suites?: number;
  total_executions?: number;
  success_rate?: number;
  avg_execution_time?: number;
  coverage_percentage?: number;
  recent_executions?: TestExecutionResponse[];
}

export interface TestSuiteListParams {
  service_name?: string;
  test_type?: TestType;
  status?: TestSuiteStatus;
  page?: number;
  page_size?: number;
}

export interface TestSuiteListResponse {
  items: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestExecutionListParams {
  test_suite_id?: string;
  status?: ExecutionStatus[];
  environment?: Environment[];
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface TestExecutionListResponse {
  items: TestExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface FrameworkConfigListParams {
  environment?: Environment;
  config_type?: ConfigType;
}

export interface UpdateExecutionStatusRequest {
  status: ExecutionStatus;
  result_summary?: Record<string, unknown> | null;
}

export const TEST_TYPE_OPTIONS = ['functional', 'contract', 'performance', 'reliability'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_SUITE_STATUS_OPTIONS = ['active', 'disabled', 'draft'] as const;
export type TestSuiteStatus = typeof TEST_SUITE_STATUS_OPTIONS[number];

export const EXECUTION_STATUS_OPTIONS = ['running', 'passed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];

export const ENVIRONMENT_OPTIONS = ['dev', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];

export const CONFIG_TYPE_OPTIONS = ['timeout', 'retry', 'threshold', 'integration'] as const;
export type ConfigType = typeof CONFIG_TYPE_OPTIONS[number];