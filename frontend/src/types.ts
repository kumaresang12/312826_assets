/**
 * TypeScript types for Planify API
 */

// Enums as string literal unions
export type ProjectStatus = "on_track" | "at_risk" | "overdue" | "planning";
export type UserRole = "admin" | "member";
export type UserStatus = "active" | "pending";
export type TaskStatus = "completed" | "in_progress" | "overdue" | "pending";

// User summary for project member lists
export interface UserSummary {
  id: string;
  full_name: string;
  email: string;
  avatar_color: string;
  initials: string;
}

// Project summary for user assignment lists
export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  completed_task_count: number;
}

// Full Project type
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  members: UserSummary[];
  task_count: number;
  completed_task_count: number;
  in_progress_task_count: number;
  overdue_task_count: number;
  progress_percentage: number;
}

// Full User type
export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  joined_at: string;
  created_at: string;
  updated_at: string;
  assigned_projects: ProjectSummary[];
  task_count: number;
}

// Request types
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

export interface CreateUserRequest {
  full_name: string;
  email: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
  project_ids?: string[];
}

export interface UpdateUserRequest {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
  project_ids?: string[];
}

export interface AssignProjectsRequest {
  project_ids: string[];
}

// Response types
export interface ProjectListResponse {
  projects: Project[];
  total: number;
}

export interface UserListResponse {
  users: User[];
  total: number;
}

export interface TaskSummary {
  completed: number;
  in_progress: number;
  overdue: number;
  pending: number;
  total: number;
}

export interface ProjectsSummary {
  total_projects: number;
  on_track: number;
  at_risk: number;
  overdue: number;
  planning: number;
  total_tasks: number;
}

export interface UsersSummary {
  total_users: number;
  admins: number;
  members: number;
  active: number;
  pending: number;
  total_tasks: number;
}

export interface MessageResponse {
  message: string;
}
