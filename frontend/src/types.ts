export type ProjectStatus = 'planning' | 'on_track' | 'at_risk' | 'completed';

export type UserRole = 'admin' | 'member';

export type UserStatus = 'active' | 'pending' | 'inactive';

export interface TaskSummary {
  total: number;
  completed: number;
  in_progress: number;
  overdue: number;
}

export interface ProjectMemberSummary {
  id: string;
  full_name: string | null;
  email: string;
  avatar_color: string | null;
}

export interface ProjectMemberDetail {
  id: string;
  full_name: string | null;
  email: string;
  avatar_color: string | null;
  assigned_at: string;
}

export interface ProjectListItem {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  members: ProjectMemberSummary[];
  task_summary: TaskSummary;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: ProjectMemberDetail[];
  task_summary: TaskSummary;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ProjectListResponse {
  items: ProjectListItem[];
  pagination: PaginationInfo;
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

export interface UserProjectSummary {
  id: string;
  name: string;
}

export interface UserProjectDetail {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  assigned_at: string;
}

export interface UserListItem {
  id: string;
  full_name: string | null;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string | null;
  assigned_projects: UserProjectSummary[];
  task_count: number;
  joined_at: string | null;
  invitation_sent_at: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface UserDetail {
  id: string;
  full_name: string | null;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string | null;
  assigned_projects: UserProjectDetail[];
  task_count: number;
  joined_at: string | null;
  invitation_sent_at: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface UserListResponse {
  items: UserListItem[];
  pagination: PaginationInfo;
}

export interface InviteUserRequest {
  email: string;
  full_name?: string | null;
  role?: UserRole;
  avatar_color?: string | null;
  project_ids?: string[];
}

export interface UpdateUserRequest {
  full_name?: string | null;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string | null;
  project_ids?: string[];
}

export interface AddMemberRequest {
  user_id: string;
}

export interface AddMemberResponse {
  project_id: string;
  user_id: string;
  assigned_at: string;
}

export interface ResendInviteResponse {
  message: string;
  invitation_sent_at: string;
}

export interface HealthResponse {
  status: string;
}
