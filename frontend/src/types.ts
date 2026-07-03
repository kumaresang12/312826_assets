export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const TEAM_MEMBER_ROLE_OPTIONS = ['admin', 'manager', 'developer', 'designer', 'qa'] as const;
export type TeamMemberRole = typeof TEAM_MEMBER_ROLE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string | null;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string | null;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskCreate {
  title: string;
  description?: string;
  project_id: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  project_id?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name?: string;
  assignee_id: string | null;
  assignee_name: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue?: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskListParams {
  search?: string;
  project_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  sort_by?: 'title' | 'created_at' | 'due_date' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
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
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  avatar_url: string | null;
  is_active: boolean;
  assigned_tasks_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamMemberRole;
  is_active?: boolean;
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
export interface TasksByStatus {
  todo: number;
  in_progress: number;
  review: number;
  done: number;
}
export interface TasksByPriority {
  low: number;
  medium: number;
  high: number;
  urgent: number;
}
export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  total_tasks: number;
  tasks_by_status: TasksByStatus;
  tasks_by_priority: TasksByPriority;
  overdue_tasks: number;
  total_team_members: number;
}