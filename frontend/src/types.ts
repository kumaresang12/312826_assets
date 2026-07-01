export const LAYER_OPTIONS = ['io', 'device', 'network'] as const;
export type Layer = typeof LAYER_OPTIONS[number];
export const SUBSYSTEM_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type SubsystemStatus = typeof SUBSYSTEM_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'performance', 'memory_safety'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['passing', 'failing', 'skipped', 'not_run'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const COMPILER_OPTIONS = ['clang', 'gcc', 'msvc'] as const;
export type Compiler = typeof COMPILER_OPTIONS[number];
export const CPP_STANDARD_OPTIONS = ['cpp20', 'cpp23'] as const;
export type CppStandard = typeof CPP_STANDARD_OPTIONS[number];
export interface SubsystemResponse {
  id: string;
  name: string;
  description?: string;
  layer: Layer;
  status: SubsystemStatus;
  source_file_path?: string;
  target_header_path?: string;
  lines_of_code?: number;
  progress_percent?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface SubsystemCreate {
  name: string;
  description?: string;
  layer: Layer;
  status?: SubsystemStatus;
  source_file_path?: string;
  target_header_path?: string;
  lines_of_code?: number;
  notes?: string;
}
export interface SubsystemUpdate {
  name?: string;
  description?: string;
  layer?: Layer;
  status?: SubsystemStatus;
  source_file_path?: string;
  target_header_path?: string;
  lines_of_code?: number;
  progress_percent?: number;
  notes?: string;
}
export interface SubsystemListParams {
  search?: string;
  layer?: Layer;
  status?: SubsystemStatus;
  sort_by?: 'name' | 'created_at' | 'progress_percent';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SubsystemListResponse {
  items: SubsystemResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TestSuiteResponse {
  id: string;
  name: string;
  description?: string;
  subsystem_id: string;
  subsystem_name?: string;
  test_type: TestType;
  test_file_path?: string;
  status: TestStatus;
  coverage_percent?: number;
  expected_coverage_percent?: number;
  tests_passed?: number;
  tests_failed?: number;
  tests_skipped?: number;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestSuiteCreate {
  name: string;
  description?: string;
  subsystem_id: string;
  test_type: TestType;
  test_file_path?: string;
  expected_coverage_percent?: number;
}
export interface TestSuiteUpdate {
  name?: string;
  description?: string;
  test_type?: TestType;
  test_file_path?: string;
  status?: TestStatus;
  coverage_percent?: number;
  expected_coverage_percent?: number;
  tests_passed?: number;
  tests_failed?: number;
  tests_skipped?: number;
}
export interface TestSuiteListParams {
  subsystem_id?: string;
  test_type?: TestType;
  status?: TestStatus;
  sort_by?: 'name' | 'last_run_at' | 'coverage_percent';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestSuiteListResponse {
  items: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface BuildConfigResponse {
  id: string;
  name: string;
  description?: string;
  compiler: Compiler;
  compiler_version?: string;
  cpp_standard: CppStandard;
  cmake_flags?: string;
  sanitizers_enabled?: boolean;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
}
export interface BuildConfigCreate {
  name: string;
  description?: string;
  compiler: Compiler;
  compiler_version?: string;
  cpp_standard: CppStandard;
  cmake_flags?: string;
  sanitizers_enabled?: boolean;
  is_active?: boolean;
}
export interface BuildConfigUpdate {
  name?: string;
  description?: string;
  compiler?: Compiler;
  compiler_version?: string;
  cpp_standard?: CppStandard;
  cmake_flags?: string;
  sanitizers_enabled?: boolean;
  is_active?: boolean;
}
export interface BuildConfigListParams {
  compiler?: Compiler;
  cpp_standard?: CppStandard;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BuildConfigListResponse {
  items: BuildConfigResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface LayerSummary {
  layer: string;
  total: number;
  completed: number;
  progress_percent: number;
}
export interface DashboardStats {
  total_subsystems: number;
  completed_subsystems: number;
  in_progress_subsystems: number;
  blocked_subsystems: number;
  overall_progress_percent: number;
  total_test_suites: number;
  passing_test_suites: number;
  failing_test_suites: number;
  average_coverage_percent: number;
  active_build_configs: number;
  layers_summary: LayerSummary[];
}