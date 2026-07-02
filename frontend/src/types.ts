export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, any> | null;
}

export const COMPONENT_TYPE_OPTIONS = ['api', 'entity', 'service', 'security', 'async', 'cache'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPONENT_PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type ComponentPriority = typeof COMPONENT_PRIORITY_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'api', 'performance', 'security', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_STATUS_OPTIONS = ['not_started', 'running', 'passed', 'failed', 'skipped'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];

export const EXECUTION_STATUS_OPTIONS = ['queued', 'running', 'passed', 'failed', 'error', 'timeout'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string | null;
  type: ComponentType;
  wave: number;
  status: ComponentStatus;
  priority: ComponentPriority;
  php_file_path: string | null;
  jakarta_class_name: string | null;
  estimated_hours: number;
  actual_hours: number | null;
  assignee: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentRequest {
  name: string;
  description: string | null;
  type: ComponentType;
  wave: number;
  status: ComponentStatus;
  priority: ComponentPriority;
  php_file_path: string | null;
  jakarta_class_name: string | null;
  estimated_hours: number;
  actual_hours: number | null;
  assignee: string | null;
  notes: string | null;
}

export interface ComponentListParams {
  wave?: number;
  status?: ComponentStatus;
  type?: ComponentType;
  priority?: ComponentPriority;
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  data: Component[];
  total: number;
  page: number;
  page_size: number;
}

export interface Test {
  id: string;
  component_id: string;
  name: string;
  description: string | null;
  type: TestType;
  status: TestStatus;
  test_class: string | null;
  test_method: string | null;
  expected_coverage: number | null;
  actual_coverage: number | null;
  timeout_seconds: number;
  created_at: string;
  updated_at: string;
}

export interface TestRequest {
  component_id: string;
  name: string;
  description: string | null;
  type: TestType;
  test_class: string | null;
  test_method: string | null;
  expected_coverage: number | null;
  timeout_seconds: number;
}

export interface TestListParams {
  component_id?: string;
  type?: TestType[];
  status?: TestStatus;
  page?: number;
  page_size?: number;
}

export interface TestListResponse {
  data: Test[];
  total: number;
  page: number;
  page_size: number;
}

export interface Execution {
  id: string;
  test_id: string;
  status: ExecutionStatus;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  coverage_percentage: number | null;
  assertions_passed: number | null;
  assertions_failed: number | null;
  error_message: string | null;
  log_output: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExecutionListParams {
  test_id?: string;
  component_id?: string;
  status?: ExecutionStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface ExecutionListResponse {
  data: Execution[];
  total: number;
  page: number;
  page_size: number;
}