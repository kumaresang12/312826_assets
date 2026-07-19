// Enums as string literal unions
export type ProjectStatus = 'planning' | 'on_track' | 'at_risk' | 'completed';
export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'inactive' | 'pending';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'overdue';

// Pagination
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// Error Response
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

// User Summary
export interface UserSummary {
  id: string;
  full_name: string;
  email: string;
  avatar_color: string | null;
}

// Project Summary
export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  task_count?: number;
  completed_tasks?: number;
}

// Project with Assignment
export interface ProjectWithAssignment {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  completed_tasks: number;
  is_assigned: boolean;
}

// Task Summary
export interface TaskSummary {
  completed: number;
  in_progress: number;
  overdue: number;
  total: number;
}

// Project
export interface ProjectResponse {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: UserSummary[];
  task_count: number;
  completed_tasks: number;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetailResponse {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: UserSummary[];
  task_summary: TaskSummary;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

// Project Member
export interface ProjectMemberResponse {
  id: string;
  project_id: string;
  user_id: string;
  assigned_at: string;
  assigned_by: string;
}

export interface AddProjectMemberRequest {
  user_id: string;
}

// User
export interface UserResponse {
  id: string;
  tenant_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string | null;
  joined_at: string | null;
  invited_at: string;
  assigned_projects: ProjectSummary[];
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface UserDetailResponse {
  id: string;
  tenant_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string | null;
  joined_at: string | null;
  invited_at: string;
  assigned_projects: ProjectSummary[];
  all_projects: ProjectWithAssignment[];
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  items: UserResponse[];
  pagination: PaginationMeta;
}

export interface UserCreateRequest {
  full_name: string;
  email: string;
  role?: UserRole;
  avatar_color?: string | null;
}

export interface UserUpdateRequest {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string | null;
}

export interface UserProjectsResponse {
  projects: ProjectResponse[];
}

export interface UpdateUserProjectsRequest {
  project_ids: string[];
}

export interface ResendInviteResponse {
  message: string;
  sent_at: string;
}

// Task
export interface TaskResponse {
  id: string;
  project_id: string;
  project_name: string | null;
  assigned_to: string | null;
  assigned_user: UserSummary | null;
  title: string;
  status: TaskStatus;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskCreateRequest {
  project_id: string;
  assigned_to?: string | null;
  title: string;
  status?: TaskStatus;
  due_date?: string | null;
}

export interface TaskUpdateRequest {
  assigned_to?: string | null;
  title?: string;
  status?: TaskStatus;
  due_date?: string | null;
}

// Health
export interface HealthResponse {
  status: string;
}
