export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ComponentRequest {
  name: string;
  angular_path: string;
  react_path?: string | null;
  module_id: string;
  priority: 'P1' | 'P2' | 'P3';
  complexity: 'low' | 'medium' | 'high';
  status?: 'pending' | 'in_progress' | 'completed' | 'blocked';
  memory_leak_issue?: boolean;
  has_onpush?: boolean;
  notes?: string | null;
}

export interface ComponentResponse {
  id: string;
  name: string;
  angular_path: string;
  react_path: string | null;
  module_id: string;
  priority: 'P1' | 'P2' | 'P3';
  complexity: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed' | 'blocked';
  memory_leak_issue: boolean;
  has_onpush: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleRequest {
  name: string;
  angular_module_path: string;
  react_module_path?: string | null;
  microfrontend: 'Auth' | 'Dashboard' | 'Policy' | 'Claims' | 'Admin';
  component_count: number;
  status?: 'not_started' | 'in_progress' | 'completed';
  bundle_size_kb?: number | null;
  target_bundle_kb?: number | null;
}

export interface ModuleResponse {
  id: string;
  name: string;
  angular_module_path: string;
  react_module_path: string | null;
  microfrontend: 'Auth' | 'Dashboard' | 'Policy' | 'Claims' | 'Admin';
  component_count: number;
  status: 'not_started' | 'in_progress' | 'completed';
  bundle_size_kb: number | null;
  target_bundle_kb: number | null;
  created_at: string;
  updated_at: string;
}

export interface TestSuiteRequest {
  name: string;
  type: 'unit' | 'integration' | 'e2e';
  component_id: string;
  status?: 'not_started' | 'in_progress' | 'completed' | 'failed';
  coverage_percent?: number | null;
  test_count?: number;
  passing_tests?: number;
  framework?: string | null;
}

export interface TestSuiteResponse {
  id: string;
  name: string;
  type: 'unit' | 'integration' | 'e2e';
  component_id: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'failed';
  coverage_percent: number | null;
  test_count: number;
  passing_tests: number;
  framework: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_components: number;
  completed_components: number;
  total_modules: number;
  completed_modules: number;
  average_coverage: number;
  total_test_suites: number;
  bundle_size_reduction: number | null;
}

export interface ComponentListParams {
  status?: 'pending' | 'in_progress' | 'completed' | 'blocked';
  module_id?: string;
  priority?: 'P1' | 'P2' | 'P3';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ModuleListParams {
  status?: 'not_started' | 'in_progress' | 'completed';
  microfrontend?: string[];
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestSuiteListParams {
  type?: string[];
  status?: 'not_started' | 'in_progress' | 'completed' | 'failed';
  component_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TestSuiteListResponse {
  items: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];

export const MICROFRONTEND_OPTIONS = ['Auth', 'Dashboard', 'Policy', 'Claims', 'Admin'] as const;
export type Microfrontend = typeof MICROFRONTEND_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];