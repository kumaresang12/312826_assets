export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const PHASE_OPTIONS = ['phase_1', 'phase_2', 'phase_3', 'phase_4'] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['page_load', 'bundle_size', 'lighthouse', 'test_coverage'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  phase: Phase;
  complexity: Complexity;
  status: ComponentStatus;
  progress: number;
  priority: number;
  estimated_hours: number | null;
  angular_path: string | null;
  react_path: string | null;
  owner: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  phase: Phase;
  complexity: Complexity;
  status?: ComponentStatus;
  progress?: number;
  priority?: number;
  estimated_hours?: number;
  angular_path?: string;
  react_path?: string;
  owner?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  phase?: Phase;
  complexity?: Complexity;
  status?: ComponentStatus;
  progress?: number;
  priority?: number;
  estimated_hours?: number;
  angular_path?: string;
  react_path?: string;
  owner?: string;
}

export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string | null;
  estimated_hours: number | null;
  due_date: string | null;
  is_overdue: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string;
  component_id: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  estimated_hours?: number;
  due_date?: string;
  tags?: string[];
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  estimated_hours?: number;
  due_date?: string;
  tags?: string[];
}

export interface MetricResponse {
  id: string;
  metric_type: MetricType;
  value: number;
  unit: string | null;
  environment: Environment;
  target_value: number | null;
  meets_target: boolean;
  notes: string | null;
  recorded_at: string;
  created_at: string;
}

export interface MetricCreate {
  metric_type: MetricType;
  value: number;
  unit?: string;
  environment: Environment;
  target_value?: number;
  notes?: string;
}

export interface DashboardSummary {
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_blocked: number;
  total_tasks: number;
  tasks_done: number;
  tasks_overdue: number;
  overall_progress: number;
  current_phase: Phase;
  latest_metrics: {
    page_load: number | null;
    bundle_size: number | null;
    lighthouse: number | null;
    test_coverage: number | null;
  };
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: Phase;
  complexity?: Complexity;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface TaskListParams {
  search?: string;
  component_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface MetricListParams {
  metric_type?: MetricType;
  environment?: Environment;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}