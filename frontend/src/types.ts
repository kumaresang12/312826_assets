export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export interface PhaseResponse {
  id: string;
  name: string;
  phase_number: number;
  description: string | null;
  status: PhaseStatus;
  planned_start_date: string;
  planned_end_date: string;
  actual_start_date: string | null;
  actual_end_date: string | null;
  target_components: number;
  migrated_components: number;
  progress_percent: number;
  created_at: string;
  updated_at: string;
}
export interface PhaseCreate {
  name: string;
  phase_number: number;
  description?: string;
  planned_start_date: string;
  planned_end_date: string;
  target_components?: number;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  status?: PhaseStatus;
  planned_start_date?: string;
  planned_end_date?: string;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  target_components?: number;
  progress_percent?: number;
}
export interface ComponentResponse {
  id: string;
  name: string;
  angular_path: string;
  react_path: string | null;
  complexity: Complexity;
  status: ComponentStatus;
  phase_id: string | null;
  phase_name: string | null;
  description: string | null;
  dependencies: string[];
  estimated_hours: number | null;
  actual_hours: number | null;
  test_coverage: number | null;
  open_issues_count: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  angular_path: string;
  react_path?: string | null;
  complexity: Complexity;
  phase_id?: string | null;
  description?: string;
  dependencies?: string[];
  estimated_hours?: number;
}
export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  react_path?: string | null;
  complexity?: Complexity;
  status?: ComponentStatus;
  phase_id?: string | null;
  description?: string;
  dependencies?: string[];
  estimated_hours?: number;
  actual_hours?: number | null;
  test_coverage?: number | null;
}
export interface ComponentListParams {
  phase_id?: string;
  status?: string;
  complexity?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IssueResponse {
  id: string;
  issue_number: string;
  title: string;
  description: string | null;
  severity: Severity;
  status: IssueStatus;
  component_id: string | null;
  component_name: string | null;
  phase_id: string | null;
  phase_name: string | null;
  assignee: string | null;
  root_cause: string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface IssueCreate {
  title: string;
  description?: string;
  severity: Severity;
  component_id?: string | null;
  phase_id?: string | null;
  assignee?: string | null;
  root_cause?: string | null;
}
export interface IssueUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: IssueStatus;
  component_id?: string | null;
  phase_id?: string | null;
  assignee?: string | null;
  root_cause?: string | null;
  resolution?: string | null;
  resolved_at?: string | null;
}
export interface IssueListParams {
  component_id?: string;
  phase_id?: string;
  severity?: string;
  status?: string;
  search?: string;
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
  total_components: number;
  migrated_components: number;
  in_progress_components: number;
  pending_components: number;
  overall_progress_percent: number;
  total_phases: number;
  completed_phases: number;
  current_phase_name: string | null;
  current_phase_progress: number | null;
  open_issues_count: number;
  p0_issues_count: number;
  p1_issues_count: number;
  total_estimated_hours: number;
  total_actual_hours: number;
  average_test_coverage: number | null;
}
export interface PhaseListParams {
  status?: string;
  sort_by?: string;
  order?: string;
}