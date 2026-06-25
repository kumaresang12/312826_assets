export const TASK_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PHASE_OPTIONS = ['phase_1', 'phase_2', 'phase_3', 'phase_4'] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['architect', 'frontend_engineer', 'qa_engineer', 'devops_engineer', 'design_consultant', 'backend_support'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'bundle_size', 'load_time', 'lighthouse_score'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  name: string;
  description: string | null;
  component_name: string;
  phase: Phase;
  priority: Priority;
  status: TaskStatus;
  estimated_hours: number | null;
  actual_hours: number | null;
  due_date: string | null;
  is_overdue: boolean;
  assignee_id: string | null;
  assignee_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskCreate {
  name: string;
  description?: string | null;
  component_name: string;
  phase: Phase;
  priority: Priority;
  status?: TaskStatus;
  estimated_hours?: number | null;
  due_date?: string | null;
  assignee_id?: string | null;
}
export interface MigrationTaskUpdate {
  name?: string;
  description?: string | null;
  component_name?: string;
  phase?: Phase;
  priority?: Priority;
  status?: TaskStatus;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  due_date?: string | null;
  assignee_id?: string | null;
}
export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  phase?: Phase;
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
  fte_allocation: number;
  skills: string | null;
  assigned_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  fte_allocation: number;
  skills?: string | null;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  fte_allocation?: number;
  skills?: string | null;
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
  phase: Phase;
  metric_type: MetricType;
  value: number;
  target_value: number;
  is_target_met: boolean;
  notes: string | null;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  phase: Phase;
  metric_type: MetricType;
  value: number;
  target_value: number;
  notes?: string | null;
}
export interface QualityMetricListParams {
  phase?: Phase;
  metric_type?: MetricType;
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
export interface DashboardSummaryResponse {
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  blocked_tasks: number;
  overdue_tasks: number;
  completion_percentage: number;
  total_team_members: number;
  total_fte: number;
  tasks_by_phase: {
    phase_1: number;
    phase_2: number;
    phase_3: number;
    phase_4: number;
  };
  latest_metrics: {
    test_coverage: number | null;
    bundle_size: number | null;
    load_time: number | null;
    lighthouse_score: number | null;
  };
}