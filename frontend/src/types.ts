export const PROJECT_STATUS_OPTIONS = ['active', 'archived', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['admin', 'manager', 'developer', 'designer', 'viewer'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  color: string;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  color?: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  color?: string;
}
export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Task {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  due_date: string | null;
  is_overdue: boolean;
  project_id: string;
  project_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  due_date?: string | null;
  project_id: string;
  assignee_id?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  due_date?: string | null;
  project_id?: string;
  assignee_id?: string | null;
}
export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskListParams {
  search?: string;
  project_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee_id?: string;
  due_before?: string;
  due_after?: string;
  sort_by?: 'title' | 'due_date' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar_url: string | null;
  is_active: boolean;
  assigned_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  avatar_url?: string | null;
  is_active?: boolean;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  avatar_url?: string | null;
  is_active?: boolean;
}
export interface TeamMemberListResponse {
  items: TeamMember[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  total_tasks: number;
  tasks_todo: number;
  tasks_in_progress: number;
  tasks_in_review: number;
  tasks_done: number;
  overdue_tasks: number;
  total_team_members: number;
  active_team_members: number;
}