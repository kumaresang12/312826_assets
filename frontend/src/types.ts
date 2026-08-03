export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectRequest {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  completed_tasks: number;
  created_at: string;
  updated_at: string;
}

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export interface TaskRequest {
  title: string;
  description: string | null;
  project_id: string;
  assignee_id: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_avatar: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export const TEAM_MEMBER_ROLE_OPTIONS = ['admin', 'manager', 'developer', 'designer', 'qa'] as const;
export type TeamMemberRole = typeof TEAM_MEMBER_ROLE_OPTIONS[number];

export interface TeamMemberRequest {
  name: string;
  email: string;
  role: TeamMemberRole;
  avatar_url: string | null;
}

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  avatar_url: string | null;
  assigned_tasks: number;
  completed_tasks: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListParams {
  status?: ProjectStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  data: ProjectResponse[];
  pagination: PaginationInfo;
}

export interface TaskListParams {
  project_id?: string;
  status?: TaskStatus[];
  priority?: TaskPriority[];
  assignee_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  data: TaskResponse[];
  pagination: PaginationInfo;
}

export interface TeamMemberListParams {
  role?: TeamMemberRole;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TeamMemberListResponse {
  data: TeamMemberResponse[];
  pagination: PaginationInfo;
}

export interface HealthResponse {
  status: string;
}