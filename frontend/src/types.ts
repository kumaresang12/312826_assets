export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['utility', 'leaf', 'container', 'feature', 'root'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['lead', 'senior_developer', 'mid_developer', 'qa_engineer', 'devops'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'review', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  wave: number;
  status: ComponentStatus;
  priority: number;
  angular_path: string;
  react_path: string | null;
  estimated_hours: number;
  actual_hours: number | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  component_type: ComponentType;
  wave: number;
  status?: ComponentStatus;
  priority?: number;
  angular_path: string;
  react_path?: string | null;
  estimated_hours: number;
  actual_hours?: number | null;
  assigned_to_id?: string | null;
  notes?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  component_type?: ComponentType;
  wave?: number;
  status?: ComponentStatus;
  priority?: number;
  angular_path?: string;
  react_path?: string | null;
  estimated_hours?: number;
  actual_hours?: number | null;
  assigned_to_id?: string | null;
  notes?: string | null;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  wave?: number;
  component_type?: ComponentType;
  assigned_to_id?: string;
  sort_by?: string;
  order?: SortOrder;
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

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  proficiency_score: number;
  training_hours_completed: number;
  is_active: boolean;
  assigned_components_count: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  proficiency_score?: number;
  training_hours_completed?: number;
  is_active?: boolean;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  proficiency_score?: number;
  training_hours_completed?: number;
  is_active?: boolean;
}

export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  sort_by?: string;
  order?: SortOrder;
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

export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue: boolean;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
  updated_at: string;
}

export interface MigrationTaskCreate {
  title: string;
  description?: string | null;
  component_id: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
}

export interface MigrationTaskUpdate {
  title?: string;
  description?: string | null;
  component_id?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
}

export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  component_id?: string;
  assignee_id?: string;
  sort_by?: string;
  order?: SortOrder;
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

export interface DashboardSummary {
  total_components: number;
  components_by_status: {
    not_started: number;
    in_progress: number;
    testing: number;
    completed: number;
    blocked: number;
  };
  components_by_wave: {
    wave_0: number;
    wave_1: number;
    wave_2: number;
    wave_3: number;
    wave_4: number;
    wave_5: number;
  };
  completion_percentage: number;
  total_tasks: number;
  tasks_by_status: {
    pending: number;
    in_progress: number;
    review: number;
    completed: number;
    blocked: number;
  };
  overdue_tasks_count: number;
  team_members_count: number;
  average_proficiency_score: number;
}