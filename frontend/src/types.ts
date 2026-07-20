export type ProjectStatus = 'planning' | 'on_track' | 'at_risk' | 'overdue' | 'completed';
export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'pending' | 'inactive';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ProjectMemberResponse {
  id: string;
  full_name: string;
  email: string;
  avatar_color: string;
  initials: string;
}

export interface TaskSummary {
  total: number;
  completed: number;
  in_progress: number;
  overdue: number;
}

export interface ProjectListItem {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  members: ProjectMemberResponse[];
  tasks_completed: number;
  tasks_total: number;
  progress: number;
}

export interface ProjectListResponse {
  items: ProjectListItem[];
  pagination: PaginationMeta;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: ProjectMemberResponse[];
  task_summary: TaskSummary;
  progress: number;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface ProjectStatsResponse {
  total_projects: number;
  on_track: number;
  at_risk: number;
  overdue: number;
  planning: number;
  completed: number;
  total_tasks: number;
}

export interface ProjectCreateInput {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface ProjectUpdateInput {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface UserProjectBrief {
  id: string;
  name: string;
}

export interface UserListItem {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  initials: string;
  joined_at: string;
  assigned_projects: UserProjectBrief[];
  tasks_count: number;
}

export interface UserListResponse {
  items: UserListItem[];
  pagination: PaginationMeta;
}

export interface UserStatsResponse {
  total_users: number;
  admins: number;
  members: number;
  active: number;
  pending: number;
  inactive: number;
  total_tasks: number;
}

export interface UserCreateInput {
  full_name: string;
  email: string;
  role?: UserRole;
  avatar_color?: string;
  project_ids?: string[];
}

export interface UserUpdateInput {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
}

export interface UserProjectResponse {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  tasks_completed: number;
  tasks_total: number;
}

export interface UserResponse {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  initials: string;
  joined_at: string;
  assigned_projects: UserProjectResponse[];
  tasks_count: number;
  invited_by: string | null;
  invite_expiry: string | null;
  resend_count: number;
}

export interface ProjectMembersResponse {
  members: ProjectMemberResponse[];
}

export interface AddProjectMemberInput {
  user_id: string;
}

export interface UserProjectsResponse {
  projects: UserProjectResponse[];
  total_tasks_assigned: number;
}

export interface UpdateUserProjectsInput {
  project_ids: string[];
}
