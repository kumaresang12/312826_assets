export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['functional', 'class'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const STATE_TYPE_OPTIONS = ['redux', 'context_api', 'local_state'] as const;
export type StateType = typeof STATE_TYPE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const SKILL_LEVEL_OPTIONS = ['junior', 'mid', 'senior', 'lead'] as const;
export type SkillLevel = typeof SKILL_LEVEL_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PHASE_OPTIONS = ['foundation', 'quick_wins', 'state_management', 'context_api', 'local_state', 'optimization', 'testing'] as const;
export type Phase = typeof PHASE_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  state_type: StateType;
  complexity: number;
  estimated_hours: number;
  actual_hours: number | null;
  priority: Priority;
  status: ComponentStatus;
  dependent_components: number;
  assignee_id: string | null;
  assignee_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  component_type: ComponentType;
  state_type: StateType;
  complexity: number;
  estimated_hours: number;
  priority?: Priority;
  dependent_components?: number;
  assignee_id?: string | null;
  notes?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  component_type?: ComponentType;
  state_type?: StateType;
  complexity?: number;
  estimated_hours?: number;
  priority?: Priority;
  status?: ComponentStatus;
  dependent_components?: number;
  assignee_id?: string | null;
  actual_hours?: number | null;
  notes?: string;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  component_type?: ComponentType;
  state_type?: StateType;
  priority?: Priority;
  assignee_id?: string;
  sort_by?: 'name' | 'complexity' | 'estimated_hours' | 'created_at' | 'status';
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

export interface DeveloperResponse {
  id: string;
  name: string;
  email: string;
  skill_level: SkillLevel;
  angular_experience: boolean;
  react_experience: boolean;
  max_weekly_hours: number;
  is_active: boolean;
  assigned_components_count: number;
  created_at: string;
  updated_at: string;
}

export interface DeveloperCreate {
  name: string;
  email: string;
  skill_level: SkillLevel;
  angular_experience?: boolean;
  react_experience?: boolean;
  max_weekly_hours?: number;
  is_active?: boolean;
}

export interface DeveloperUpdate {
  name?: string;
  email?: string;
  skill_level?: SkillLevel;
  angular_experience?: boolean;
  react_experience?: boolean;
  max_weekly_hours?: number;
  is_active?: boolean;
}

export interface DeveloperListParams {
  search?: string;
  skill_level?: SkillLevel;
  is_active?: boolean;
  sort_by?: 'name' | 'skill_level' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DeveloperListResponse {
  items: DeveloperResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MigrationTaskResponse {
  id: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  developer_id: string | null;
  developer_name: string | null;
  phase: Phase;
  status: TaskStatus;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface MigrationTaskCreate {
  title: string;
  description?: string;
  component_id: string;
  developer_id?: string | null;
  phase: Phase;
  due_date?: string | null;
}

export interface MigrationTaskUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  developer_id?: string | null;
  phase?: Phase;
  status?: TaskStatus;
  due_date?: string | null;
}

export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  component_id?: string;
  developer_id?: string;
  phase?: Phase;
  sort_by?: 'title' | 'status' | 'due_date' | 'created_at';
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
    migrated: number;
    testing: number;
    completed: number;
  };
  components_by_state_type: {
    redux: number;
    context_api: number;
    local_state: number;
  };
  total_estimated_hours: number;
  total_actual_hours: number;
  completion_percentage: number;
  active_developers: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    review: number;
    done: number;
    blocked: number;
  };
  overdue_tasks_count: number;
}