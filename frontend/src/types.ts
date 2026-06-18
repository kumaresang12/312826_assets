export const COMPONENT_TYPE_OPTIONS = ['functional', 'class-based'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const STATE_TYPE_OPTIONS = ['redux', 'context', 'local'] as const;
export type StateType = typeof STATE_TYPE_OPTIONS[number];

export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['component_created', 'component_updated', 'component_completed', 'task_created', 'task_completed'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['component', 'task'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  state_type: StateType;
  migration_status: MigrationStatus;
  phase: number;
  priority: Priority;
  typescript_coverage: number;
  react_path: string;
  angular_path: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string | null;
  component_type: ComponentType;
  state_type: StateType;
  migration_status?: MigrationStatus;
  phase: number;
  priority: Priority;
  typescript_coverage?: number;
  react_path: string;
  angular_path?: string | null;
  notes?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  description?: string | null;
  component_type?: ComponentType;
  state_type?: StateType;
  migration_status?: MigrationStatus;
  phase?: number;
  priority?: Priority;
  typescript_coverage?: number;
  react_path?: string;
  angular_path?: string | null;
  notes?: string | null;
}

export interface ComponentListParams {
  search?: string;
  component_type?: ComponentType;
  state_type?: StateType;
  migration_status?: MigrationStatus;
  phase?: number;
  sort_by?: 'name' | 'component_type' | 'migration_status' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: Component[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Task {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  component_id: string | null;
  component_name: string | null;
  assignee: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority: Priority;
  component_id?: string | null;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  component_id?: string | null;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
}

export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: Priority;
  component_id?: string;
  assignee?: string;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  blocked_components: number;
  pending_components: number;
  overall_progress_percent: number;
  typescript_coverage_percent: number;
  total_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  current_phase: number;
  weeks_elapsed: number;
  weeks_remaining: number;
}

export interface PhaseProgress {
  phase: number;
  phase_name: string;
  total_components: number;
  completed_components: number;
  progress_percent: number;
  status: PhaseStatus;
}

export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  description: string;
  timestamp: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}