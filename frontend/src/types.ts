// User types
export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'pending';

export interface MemberSummary {
  id: string;
  full_name: string | null;
  email: string;
  avatar_color: string;
  initials: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: 'on_track' | 'at_risk' | 'planning' | 'overdue';
  due_date: string | null;
  completed_tasks: number;
  total_tasks: number;
}

export interface UserResponse {
  id: string;
  full_name: string | null;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  initials: string;
  assigned_projects: ProjectSummary[];
  task_count: number;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface UserDetailResponse {
  id: string;
  full_name: string | null;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  initials: string;
  assigned_projects: ProjectSummary[];
  all_projects: ProjectSummary[];
  task_count: number;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface UserListResponse {
  items: UserResponse[];
  pagination: PaginationMeta;
}

export interface UserStatsResponse {
  total: number;
  admins: number;
  members: number;
  active: number;
  pending: number;
  total_tasks: number;
}

export interface CreateUserRequest {
  full_name?: string | null;
  email: string;
  role: UserRole;
  avatar_color?: string;
}

export interface UpdateUserRequest {
  full_name?: string | null;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
  project_ids?: string[];
}

export interface SuccessResponse {
  success: boolean;
  message: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

// Project types
export type ProjectStatus = 'on_track' | 'at_risk' | 'planning' | 'overdue';

export interface TaskSummary {
  completed: number;
  in_progress: number;
  overdue: number;
  total: number;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: MemberSummary[];
  completed_tasks: number;
  total_tasks: number;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: MemberSummary[];
  task_summary: TaskSummary;
  completed_tasks: number;
  total_tasks: number;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface CreateProjectRequest {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}
