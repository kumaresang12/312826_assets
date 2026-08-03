export const PHASE_OPTIONS = ['foundation', 'critical_path', 'core_features', 'advanced_features', 'stabilization'] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['not_started', 'in_progress', 'blocked', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['senior_developer', 'mid_developer', 'junior_developer', 'qa_lead', 'consultant'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'lighthouse_score', 'bundle_size', 'load_time', 'error_rate', 'uptime'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const METRIC_STATUS_OPTIONS = ['passing', 'warning', 'failing'] as const;
export type MetricStatus = typeof METRIC_STATUS_OPTIONS[number];
export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  component_name: string;
  phase: Phase;
  status: TaskStatus;
  priority: Priority;
  assignee_id: string | null;
  assignee_name: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  due_date: string | null;
  is_overdue: boolean;
  blockers: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskCreate {
  title: string;
  description?: string;
  component_name: string;
  phase: Phase;
  status?: TaskStatus;
  priority: Priority;
  assignee_id?: string | null;
  estimated_hours?: number;
  due_date?: string | null;
  blockers?: string | null;
}
export interface MigrationTaskUpdate {
  title?: string;
  description?: string;
  component_name?: string;
  phase?: Phase;
  status?: TaskStatus;
  priority?: Priority;
  assignee_id?: string | null;
  estimated_hours?: number;
  actual_hours?: number;
  due_date?: string | null;
  blockers?: string | null;
}
export interface MigrationTaskListParams {
  search?: string;
  phase?: Phase;
  status?: TaskStatus;
  priority?: Priority;
  assignee_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationTaskListResponse {
  items: MigrationTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  allocation_percentage: number;
  start_week: number;
  end_week: number | null;
  assigned_tasks_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  allocation_percentage?: number;
  start_week: number;
  end_week?: number | null;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  allocation_percentage?: number;
  start_week?: number;
  end_week?: number | null;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityMetricResponse {
  id: string;
  metric_type: MetricType;
  current_value: number;
  target_value: number;
  unit: string;
  status: MetricStatus;
  notes: string | null;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  metric_type: MetricType;
  current_value: number;
  target_value: number;
  unit?: string;
  notes?: string | null;
}
export interface QualityMetricListParams {
  metric_type?: MetricType;
  status?: MetricStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_tasks: number;
  tasks_completed: number;
  tasks_in_progress: number;
  tasks_blocked: number;
  tasks_not_started: number;
  completion_percentage: number;
  tasks_by_phase: Record<string, number>;
  team_members_count: number;
  overdue_tasks_count: number;
  quality_metrics_passing: number;
  quality_metrics_failing: number;
}