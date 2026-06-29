export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type ModulePriority = typeof MODULE_PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['regression', 'smoke', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_CASE_STATUS_OPTIONS = ['draft', 'active', 'deprecated'] as const;
export type TestCaseStatus = typeof TEST_CASE_STATUS_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  priority: ModulePriority;
  status: ModuleStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  priority: ModulePriority;
  status?: ModuleStatus;
  notes?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  priority?: ModulePriority;
  status?: ModuleStatus;
  notes?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  priority?: ModulePriority;
  sort_by?: 'name' | 'priority' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestCaseResponse {
  id: string;
  title: string;
  description?: string;
  module_id?: string;
  module_name?: string;
  test_type: TestType;
  preconditions?: string;
  steps: string;
  expected_result?: string;
  status: TestCaseStatus;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  title: string;
  description?: string;
  module_id?: string;
  test_type: TestType;
  preconditions?: string;
  steps: string;
  expected_result?: string;
  status?: TestCaseStatus;
}
export interface TestCaseUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  test_type?: TestType;
  preconditions?: string;
  steps?: string;
  expected_result?: string;
  status?: TestCaseStatus;
}
export interface TestCaseListParams {
  search?: string;
  module_id?: string;
  test_type?: TestType;
  status?: TestCaseStatus;
  sort_by?: 'title' | 'test_type' | 'status' | 'created_at';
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
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description?: string;
  module_id?: string;
  module_name?: string;
  severity: DefectSeverity;
  status: DefectStatus;
  steps_to_reproduce?: string;
  actual_result?: string;
  expected_result?: string;
  assignee?: string;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  module_id?: string;
  severity: DefectSeverity;
  status?: DefectStatus;
  steps_to_reproduce?: string;
  actual_result?: string;
  expected_result?: string;
  assignee?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  steps_to_reproduce?: string;
  actual_result?: string;
  expected_result?: string;
  assignee?: string;
}
export interface DefectListParams {
  search?: string;
  module_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_modules: number;
  modules_pending: number;
  modules_in_progress: number;
  modules_migrated: number;
  modules_verified: number;
  total_test_cases: number;
  active_test_cases: number;
  total_defects: number;
  open_defects: number;
  critical_defects: number;
}