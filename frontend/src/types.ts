export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const TEAM_ROLE_OPTIONS = ['admin', 'manager', 'developer', 'designer', 'qa'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'due_date' | 'status';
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

export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string | null;
  project_id: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  project_id?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}

export interface TaskListParams {
  search?: string;
  project_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sort_by?: 'title' | 'created_at' | 'due_date' | 'priority' | 'status';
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

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  avatar_url: string | null;
  is_active: boolean;
  assigned_task_count: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  avatar_url?: string | null;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  avatar_url?: string | null;
  is_active?: boolean;
}

export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  is_active?: boolean;
  sort_by?: 'name' | 'email' | 'created_at' | 'role';
  order?: 'asc' | 'desc';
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

export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  total_tasks: number;
  tasks_todo: number;
  tasks_in_progress: number;
  tasks_completed: number;
  overdue_tasks: number;
  total_team_members: number;
  active_team_members: number;
}