/**
 * TypeScript types for Planify API
 */

// Enums as string literal unions
export type ProjectStatus = "on_track" | "at_risk" | "overdue" | "planning";
export type UserRole = "admin" | "member";
export type UserStatus = "active" | "pending";
export type TaskStatus = "todo" | "in_progress" | "completed" | "overdue";

// User types
export interface UserSummary {
  id: string;
  full_name: string;
  email: string;
  avatar_color: string;
  initials: string;
}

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
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string;
  completed_tasks: number;
  total_tasks: number;
}

export interface UserWithProjects extends User {
  assigned_projects: ProjectSummary[];
  task_count: number;
}

export interface UserCreate {
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
}

// Project types
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithDetails extends Project {
  members: UserSummary[];
  completed_tasks: number;
  in_progress_tasks: number;
  overdue_tasks: number;
  total_tasks: number;
  progress: number;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  due_date: string;
  member_ids: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string;
  member_ids?: string[];
}

// Statistics types
export interface ProjectStats {
  total_projects: number;
  on_track: number;
  at_risk: number;
  overdue: number;
  planning: number;
  total_tasks: number;
}

export interface UserStats {
  total_users: number;
  admins: number;
  members: number;
  active: number;
  pending: number;
  total_tasks: number;
}
