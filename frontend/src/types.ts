export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['development', 'testing', 'review', 'documentation', 'deployment'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['lcp', 'fid', 'cls', 'tti', 'bundle_size', 'test_coverage'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string;
  angular_path: string;
  react_path: string;
  priority: number;
  status: ComponentStatus;
  estimated_hours: number;
  actual_hours: number;
  target_week: number;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  priority: number;
  status?: ComponentStatus;
  estimated_hours?: number;
  target_week?: number;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  priority?: number;
  status?: ComponentStatus;
  estimated_hours?: number;
  actual_hours?: number;
  target_week?: number;
}
export interface ComponentListParams {
  status?: ComponentStatus;
  search?: string;
  sort_by?: 'name' | 'status' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TaskResponse {
  id: string;
  component_id: string;
  component_name: string;
  title: string;
  description: string;
  task_type: TaskType;
  status: TaskStatus;
  priority: number;
  assignee: string;
  due_date: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  component_id: string;
  title: string;
  description?: string;
  task_type: TaskType;
  status?: TaskStatus;
  priority?: number;
  assignee?: string;
  due_date?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  priority?: number;
  assignee?: string;
  due_date?: string;
}
export interface TaskListParams {
  component_id?: string;
  status?: TaskStatus;
  assignee?: string;
  search?: string;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MetricResponse {
  id: string;
  component_id: string;
  component_name: string;
  metric_type: MetricType;
  value: number;
  target_value: number;
  unit: string;
  meets_target: boolean;
  notes: string;
  recorded_at: string;
}
export interface MetricCreate {
  component_id: string;
  metric_type: MetricType;
  value: number;
  target_value?: number;
  unit?: string;
  notes?: string;
}
export interface MetricListParams {
  component_id?: string;
  metric_type?: MetricType;
  sort_by?: 'metric_type' | 'value' | 'recorded_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MetricListResponse {
  items: MetricResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  total_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  avg_test_coverage: number;
  metrics_meeting_targets: number;
  total_metrics: number;
}