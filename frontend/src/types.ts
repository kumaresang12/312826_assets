export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPONENT_TYPE_OPTIONS = ['leaf', 'container', 'feature_module'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const ROLE_OPTIONS = ['architect', 'senior_dev', 'mid_dev', 'junior_dev', 'qa_engineer', 'mentor'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['backlog', 'todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  angular_path: string;
  react_path: string | null;
  component_type: ComponentType;
  status: ComponentStatus;
  priority: Priority;
  complexity_score: number;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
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
  priority: Priority;
  complexity_score: number;
  assigned_to_id?: string | null;
  notes?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  react_path?: string | null;
  component_type?: ComponentType;
  status?: ComponentStatus;
  priority?: Priority;
  complexity_score?: number;
  assigned_to_id?: string | null;
  notes?: string | null;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  component_type?: ComponentType;
  priority?: Priority;
  assigned_to_id?: string;
  sort_by?: string;
  order?: string;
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
  fte_allocation: number;
  is_active: boolean;
  skills: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  fte_allocation: number;
  is_active?: boolean;
  skills?: string | null;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  fte_allocation?: number;
  is_active?: boolean;
  skills?: string | null;
}

export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  is_active?: boolean;
  sort_by?: string;
  order?: string;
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
  status: TaskStatus;
  component_id: string | null;
  component_name: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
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
  status?: TaskStatus;
  component_id?: string | null;
  assigned_to_id?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  due_date?: string | null;
}

export interface MigrationTaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  component_id?: string | null;
  assigned_to_id?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  due_date?: string | null;
}

export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  component_id?: string;
  assigned_to_id?: string;
  sort_by?: string;
  order?: string;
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
    migrated: number;
    testing: number;
    deployed: number;
  };
  total_tasks: number;
  tasks_by_status: {
    backlog: number;
    todo: number;
    in_progress: number;
    review: number;
    done: number;
  };
  overdue_tasks: number;
  active_team_members: number;
  total_fte: number;
}