export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  task_count?: number;
  completed_task_count?: number;
  created_at: string;
  updated_at: string;
}
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectCreate {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  due_date?: string | null;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
}
export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  project_id: string;
  project_name?: string;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  is_overdue?: boolean;
  created_at: string;
  updated_at: string;
}
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export interface TaskCreate {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  project_id: string;
  assignee_id?: string | null;
  due_date?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string;
  assignee_id?: string | null;
  due_date?: string | null;
}
export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
}
export interface TaskListParams {
  search?: string;
  project_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'title' | 'created_at' | 'due_date' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  avatar_url: string | null;
  is_active: boolean;
  assigned_task_count?: number;
  created_at: string;
  updated_at: string;
}
export const TEAM_MEMBER_ROLE_OPTIONS = ['admin', 'manager', 'developer', 'designer', 'qa'] as const;
export type TeamMemberRole = typeof TEAM_MEMBER_ROLE_OPTIONS[number];
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamMemberRole;
  avatar_url?: string | null;
  is_active?: boolean;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamMemberRole;
  avatar_url?: string | null;
  is_active?: boolean;
}
export interface TeamMemberListResponse {
  items: TeamMember[];
  total: number;
  page: number;
  page_size: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamMemberRole;
  is_active?: boolean;
  sort_by?: 'name' | 'created_at' | 'role';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    review: number;
    done: number;
  };
  tasks_by_priority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  overdue_tasks: number;
  team_member_count: number;
}