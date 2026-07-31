export const COMPONENT_TYPE_OPTIONS = ['presentational', 'container', 'smart', 'shared', 'legacy'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['developer', 'lead', 'architect', 'qa'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  angular_path: string;
  react_path: string | null;
  component_type: ComponentType;
  status: ComponentStatus;
  phase: number;
  priority: Priority;
  complexity_score: number;
  test_coverage: number | null;
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  angular_path: string;
  react_path?: string | null;
  component_type: ComponentType;
  status?: ComponentStatus;
  phase: number;
  priority: Priority;
  complexity_score: number;
  test_coverage?: number | null;
  assigned_to?: string | null;
  notes?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  react_path?: string | null;
  component_type?: ComponentType;
  status?: ComponentStatus;
  phase?: number;
  priority?: Priority;
  complexity_score?: number;
  test_coverage?: number | null;
  assigned_to?: string | null;
  notes?: string | null;
}

export interface ComponentListParams {
  search?: string;
  component_type?: ComponentType;
  status?: ComponentStatus;
  phase?: number;
  assigned_to?: string;
  sort_by?: 'name' | 'status' | 'priority' | 'created_at' | 'updated_at';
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

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  react_proficiency: number;
  angular_proficiency: number;
  is_active: boolean;
  components_completed: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  react_proficiency: number;
  angular_proficiency: number;
  is_active?: boolean;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  react_proficiency?: number;
  angular_proficiency?: number;
  is_active?: boolean;
}

export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  is_active?: boolean;
  sort_by?: 'name' | 'role' | 'react_proficiency' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TeamMemberListResponse {
  items: TeamMember[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MigrationTask {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  component_id: string | null;
  assigned_to: string | null;
  status: TaskStatus;
  priority: Priority;
  estimated_hours: number | null;
  actual_hours: number | null;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface MigrationTaskCreate {
  title: string;
  description?: string | null;
  component_id?: string | null;
  assigned_to?: string | null;
  status?: TaskStatus;
  priority: Priority;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  due_date?: string | null;
}

export interface MigrationTaskUpdate {
  title?: string;
  description?: string | null;
  component_id?: string | null;
  assigned_to?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  due_date?: string | null;
}

export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: Priority;
  component_id?: string;
  assigned_to?: string;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MigrationTaskListResponse {
  items: MigrationTask[];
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
    testing: number;
    completed: number;
    blocked: number;
  };
  components_by_type: {
    presentational: number;
    container: number;
    smart: number;
    shared: number;
    legacy: number;
  };
  total_team_members: number;
  active_team_members: number;
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    review: number;
    done: number;
    blocked: number;
  };
  overdue_tasks: number;
  avg_react_proficiency: number;
  completion_percentage: number;
}