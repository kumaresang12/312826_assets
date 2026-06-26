export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const CHECK_TYPE_OPTIONS = ['compilation', 'test_coverage', 'memory_leak', 'smart_pointer', 'regression'] as const;
export type CheckType = typeof CHECK_TYPE_OPTIONS[number];
export const ISSUE_SEVERITY_OPTIONS = ['critical', 'major', 'minor'] as const;
export type IssueSeverity = typeof ISSUE_SEVERITY_OPTIONS[number];
export const ISSUE_TYPE_OPTIONS = ['regression', 'wrapper_issue', 'memory_leak', 'compilation', 'other'] as const;
export type IssueType = typeof ISSUE_TYPE_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'wont_fix'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  wave: number;
  complexity: Complexity;
  lines_of_code: number;
  status: ModuleStatus;
  progress: number;
  smart_pointer_adoption: number;
  stl_adoption: number;
  test_coverage: number;
  dependencies: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  wave: number;
  complexity: Complexity;
  lines_of_code: number;
  dependencies?: string[];
}
export interface ModuleUpdate {
  description?: string;
  status?: ModuleStatus;
  progress?: number;
  smart_pointer_adoption?: number;
  stl_adoption?: number;
  test_coverage?: number;
  notes?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  wave?: number;
  complexity?: Complexity;
  sort_by?: string;
  order?: string;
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
export interface QualityCheckResponse {
  id: string;
  module_id: string;
  module_name: string;
  check_type: CheckType;
  passed: boolean;
  metric_value: number | null;
  threshold: number | null;
  details: string | null;
  executed_at: string;
  created_at: string;
}
export interface QualityCheckCreate {
  module_id: string;
  check_type: CheckType;
  passed: boolean;
  metric_value?: number | null;
  threshold?: number | null;
  details?: string;
}
export interface QualityCheckListParams {
  module_id?: string;
  check_type?: CheckType;
  passed?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface QualityCheckListResponse {
  items: QualityCheckResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IssueResponse {
  id: string;
  issue_number: string;
  module_id: string;
  module_name: string;
  title: string;
  description: string | null;
  severity: IssueSeverity;
  issue_type: IssueType;
  status: IssueStatus;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}
export interface IssueCreate {
  module_id: string;
  title: string;
  description?: string;
  severity: IssueSeverity;
  issue_type?: IssueType;
}
export interface IssueUpdate {
  title?: string;
  description?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  resolution?: string;
}
export interface IssueListParams {
  search?: string;
  module_id?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface IssueListResponse {
  items: IssueResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_modules: number;
  modules_pending: number;
  modules_in_progress: number;
  modules_migrated: number;
  modules_validated: number;
  overall_progress: number;
  avg_smart_pointer_adoption: number;
  avg_stl_adoption: number;
  avg_test_coverage: number;
  open_issues: number;
  critical_issues: number;
  recent_quality_checks_passed: number;
  recent_quality_checks_failed: number;
}