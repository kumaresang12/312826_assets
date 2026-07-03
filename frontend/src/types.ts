export const COMPONENT_TYPE_OPTIONS = ['atom', 'molecule', 'organism', 'page'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'review', 'completed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'blocked', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_TYPE_OPTIONS = ['conversion', 'testing', 'documentation', 'review'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  component_type: ComponentType;
  angular_path: string;
  react_path: string | null;
  description: string | null;
  priority: Priority;
  migration_status: MigrationStatus;
  has_rxjs: boolean;
  has_ngrx: boolean;
  complexity_score: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  component_type: ComponentType;
  angular_path: string;
  react_path?: string | null;
  description?: string | null;
  priority?: Priority;
  migration_status?: MigrationStatus;
  has_rxjs?: boolean;
  has_ngrx?: boolean;
  complexity_score?: number;
}

export interface ComponentUpdate {
  name?: string;
  component_type?: ComponentType;
  angular_path?: string;
  react_path?: string | null;
  description?: string | null;
  priority?: Priority;
  migration_status?: MigrationStatus;
  has_rxjs?: boolean;
  has_ngrx?: boolean;
  complexity_score?: number;
}

export interface ComponentListParams {
  search?: string;
  component_type?: ComponentType;
  migration_status?: MigrationStatus;
  priority?: Priority;
  sort_by?: string;
  order?: 'asc' | 'desc';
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

export interface MigrationTaskResponse {
  id: string;
  title: string;
  component_id: string;
  component_name: string;
  task_type: TaskType;
  description: string | null;
  status: TaskStatus;
  estimated_hours: number | null;
  actual_hours: number | null;
  assignee: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MigrationTaskCreate {
  title: string;
  component_id: string;
  task_type: TaskType;
  description?: string | null;
  status?: TaskStatus;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  assignee?: string | null;
  notes?: string | null;
}

export interface MigrationTaskUpdate {
  title?: string;
  task_type?: TaskType;
  description?: string | null;
  status?: TaskStatus;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  assignee?: string | null;
  notes?: string | null;
}

export interface MigrationTaskListParams {
  search?: string;
  component_id?: string;
  status?: TaskStatus;
  task_type?: TaskType;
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

export interface DashboardStats {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    review: number;
    completed: number;
  };
  components_by_type: {
    atom: number;
    molecule: number;
    organism: number;
    page: number;
  };
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    blocked: number;
    done: number;
  };
  total_estimated_hours: number;
  total_actual_hours: number;
  completion_percentage: number;
}