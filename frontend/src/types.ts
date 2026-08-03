export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'deployed', 'completed'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const WAVE_OPTIONS = ['pilot', '2a', '2b', '2c', 'final'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const ISSUE_PRIORITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type IssuePriority = typeof ISSUE_PRIORITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string;
  wave: Wave;
  status: ModuleStatus;
  progress_percent: number;
  component_count: number;
  target_date: string;
  assigned_engineer: string;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  wave: Wave;
  component_count: number;
  target_date?: string;
  assigned_engineer?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  wave?: Wave;
  status?: ModuleStatus;
  progress_percent?: number;
  component_count?: number;
  target_date?: string;
  assigned_engineer?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  wave?: Wave;
  sort_by?: 'name' | 'status' | 'wave' | 'progress_percent' | 'target_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface QualityMetricResponse {
  id: string;
  module_id: string;
  module_name: string;
  lighthouse_score: number;
  test_coverage: number;
  bundle_size_kb: number;
  tti_ms: number;
  accessibility_violations: number;
  security_vulnerabilities: number;
  passes_quality_gate: boolean;
  notes: string;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  module_id: string;
  lighthouse_score: number;
  test_coverage: number;
  bundle_size_kb: number;
  tti_ms: number;
  accessibility_violations?: number;
  security_vulnerabilities?: number;
  notes?: string;
}
export interface QualityMetricListParams {
  module_id?: string;
  passing_only?: boolean;
  sort_by?: 'recorded_at' | 'lighthouse_score' | 'test_coverage';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface IssueResponse {
  id: string;
  issue_number: string;
  title: string;
  description: string;
  module_id: string;
  module_name: string;
  priority: IssuePriority;
  status: IssueStatus;
  assigned_to: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}
export interface IssueCreate {
  title: string;
  description?: string;
  module_id?: string;
  priority: IssuePriority;
  assigned_to?: string;
}
export interface IssueUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  priority?: IssuePriority;
  status?: IssueStatus;
  assigned_to?: string;
  resolution_notes?: string;
}
export interface IssueListParams {
  search?: string;
  module_id?: string;
  priority?: IssuePriority;
  status?: IssueStatus;
  sort_by?: 'created_at' | 'priority' | 'status' | 'title';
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
export interface DashboardSummary {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  overall_progress_percent: number;
  total_components: number;
  open_issues: number;
  p0_issues: number;
  avg_lighthouse_score: number;
  avg_test_coverage: number;
  modules_passing_quality_gate: number;
}