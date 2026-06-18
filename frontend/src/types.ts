export const COMPONENT_TYPE_OPTIONS = ['functional', 'class-based'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const STATE_MANAGEMENT_OPTIONS = ['redux', 'context', 'local'] as const;
export type StateManagement = typeof STATE_MANAGEMENT_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  state_management: StateManagement;
  react_path: string | null;
  angular_path: string | null;
  migration_phase: number;
  migration_status: MigrationStatus;
  priority: Priority;
  typescript_coverage: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreateRequest {
  name: string;
  description?: string;
  component_type: ComponentType;
  state_management: StateManagement;
  react_path?: string;
  angular_path?: string;
  migration_phase: number;
  priority?: Priority;
  typescript_coverage?: number;
  notes?: string;
}
export interface ComponentUpdateRequest {
  name?: string;
  description?: string;
  angular_path?: string;
  migration_status?: MigrationStatus;
  priority?: Priority;
  typescript_coverage?: number;
  notes?: string;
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
  component_type?: ComponentType;
  state_management?: StateManagement;
  migration_status?: MigrationStatus;
  migration_phase?: number;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  status: TaskStatus;
  priority: Priority;
  assignee: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreateRequest {
  title: string;
  description?: string;
  component_id: string;
  priority?: Priority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskListParams {
  search?: string;
  component_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string;
  start_week: number;
  end_week: number;
  status: PhaseStatus;
  total_components: number;
  completed_components: number;
  progress_percentage: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PhaseUpdateRequest {
  status?: PhaseStatus;
  notes?: string;
}
export interface DashboardStatsResponse {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    completed: number;
    blocked: number;
  };
  components_by_type: {
    functional: number;
    class_based: number;
  };
  components_by_state_management: {
    redux: number;
    context: number;
    local: number;
  };
  average_typescript_coverage: number;
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    review: number;
    completed: number;
  };
  overdue_tasks: number;
  current_phase: number;
  overall_progress: number;
}