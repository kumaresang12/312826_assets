export const COMPONENT_TYPE_OPTIONS = ['primitive', 'compound', 'page', 'feature'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'deployed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const WAVE_OPTIONS = [1, 2, 3] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['p1', 'p2', 'p3', 'p4'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = [1, 2, 3, 4, 5] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  component_type: ComponentType;
  wave: Wave;
  angular_path: string;
  react_path?: string;
  priority: number;
  estimated_hours?: number;
  actual_hours?: number;
  migration_status: MigrationStatus;
  test_coverage?: number;
  assignee?: string;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreateRequest {
  name: string;
  description?: string;
  component_type: ComponentType;
  wave: Wave;
  angular_path: string;
  react_path?: string;
  priority?: number;
  estimated_hours?: number;
  assignee?: string;
}
export interface ComponentUpdateRequest {
  name?: string;
  description?: string;
  component_type?: ComponentType;
  wave?: Wave;
  angular_path?: string;
  react_path?: string;
  priority?: number;
  estimated_hours?: number;
  actual_hours?: number;
  migration_status?: MigrationStatus;
  test_coverage?: number;
  assignee?: string;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentListParams {
  search?: string;
  migration_status?: MigrationStatus;
  wave?: number;
  component_type?: ComponentType;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface WaveResponse {
  id: string;
  wave_number: Wave;
  name: string;
  description?: string;
  status: WaveStatus;
  planned_hours: number;
  actual_hours: number;
  start_date: string;
  target_end_date: string;
  actual_end_date: string | null;
  traffic_percentage: number;
  components_total: number;
  components_completed: number;
  created_at: string;
  updated_at: string;
}
export interface WaveUpdateRequest {
  status?: WaveStatus;
  actual_hours?: number;
  actual_end_date?: string;
  traffic_percentage?: number;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
}
export interface IssueResponse {
  id: string;
  issue_number: string;
  title: string;
  description?: string;
  severity: Severity;
  status: IssueStatus;
  component_id: string | null;
  component_name?: string;
  assignee?: string;
  steps_to_reproduce?: string;
  resolution?: string;
  created_at: string;
  updated_at: string;
}
export interface IssueCreateRequest {
  title: string;
  description?: string;
  severity: Severity;
  component_id?: string;
  assignee?: string;
  steps_to_reproduce?: string;
}
export interface IssueUpdateRequest {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: IssueStatus;
  component_id?: string;
  assignee?: string;
  steps_to_reproduce?: string;
  resolution?: string;
}
export interface IssueListResponse {
  items: IssueResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IssueListParams {
  search?: string;
  severity?: Severity;
  status?: IssueStatus;
  component_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_components: number;
  components_migrated: number;
  components_in_progress: number;
  components_pending: number;
  overall_progress_percent: number;
  average_test_coverage: number;
  total_estimated_hours: number;
  total_actual_hours: number;
  open_issues_count: number;
  p1_issues_count: number;
  current_wave: number;
  current_traffic_percentage: number;
}