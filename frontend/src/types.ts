export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ProjectCreateRequest {
  name: string;
  description: string;
  php_framework: PhpFramework;
  target_version: string;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  progress_percentage?: number;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  php_framework: PhpFramework;
  target_version: string;
  status: ProjectStatus;
  progress_percentage: number;
  component_count: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreateRequest {
  project_id: string;
  name: string;
  description?: string;
  php_path: string;
  jakarta_path: string;
  component_type: ComponentType;
  priority?: Priority;
  estimated_hours?: number;
}

export interface ComponentUpdateRequest {
  name?: string;
  description?: string;
  jakarta_path?: string;
  status?: ComponentStatus;
  priority?: Priority;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
}

export interface ComponentResponse {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  description: string;
  php_path: string;
  jakarta_path: string;
  component_type: ComponentType;
  status: ComponentStatus;
  priority: Priority;
  estimated_hours: number;
  actual_hours: number;
  test_coverage: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface TestSuiteCreateRequest {
  component_id: string;
  name: string;
  description?: string;
  type: TestType;
  test_framework?: string;
  test_command?: string;
}

export interface TestSuiteUpdateRequest {
  name?: string;
  description?: string;
  status?: TestSuiteStatus;
  test_framework?: string;
  test_command?: string;
  expected_coverage?: number;
}

export interface TestSuiteResponse {
  id: string;
  component_id: string;
  component_name: string;
  name: string;
  description: string;
  type: TestType;
  status: TestSuiteStatus;
  test_framework: string;
  test_command: string;
  expected_coverage: number;
  last_coverage: number | null;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectListParams {
  status?: ProjectStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  projects: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ComponentListParams {
  project_id?: string;
  status?: ComponentStatus;
  priority?: Priority[];
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  components: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestSuiteListParams {
  component_id?: string;
  type?: TestType[];
  status?: TestSuiteStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TestSuiteListResponse {
  test_suites: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestRunResponse {
  execution_id: string;
  status: string;
}

export const PHP_FRAMEWORK_OPTIONS = ['laravel', 'symfony', 'codeigniter', 'zend', 'other'] as const;
export type PhpFramework = typeof PHP_FRAMEWORK_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['planning', 'active', 'testing', 'completed', 'on-hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const COMPONENT_TYPE_OPTIONS = ['controller', 'service', 'model', 'repository', 'utility', 'middleware'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in-progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'performance', 'security'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_SUITE_STATUS_OPTIONS = ['draft', 'active', 'disabled', 'deprecated'] as const;
export type TestSuiteStatus = typeof TEST_SUITE_STATUS_OPTIONS[number];