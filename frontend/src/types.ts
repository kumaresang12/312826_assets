/**
 * TypeScript types for Planify API
 */

// Enums as string unions
export type ProjectStatus = "planning" | "on_track" | "at_risk" | "overdue";
export type UserStatus = "active" | "pending" | "inactive";
export type UserRole = "admin" | "member";
export type TaskStatus = "todo" | "in_progress" | "completed" | "overdue";

// User types
export interface UserSummary {
  id: string;
  full_name: string;
  initials: string;
  avatar_color: string;
}

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  initials: string;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  task_stats: TaskStats;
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
  project_ids: string[];
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
  project_ids?: string[];
}

// Project types
export interface TaskStats {
  total: number;
  completed: number;
  in_progress: number;
  overdue: number;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: UserSummary[];
  task_stats: TaskStats;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string;
  status: ProjectStatus;
  due_date?: string | null;
  member_ids: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

// Task types
export interface Task {
  id: string;
  project_id: string;
  assignee_id: string | null;
  assignee: UserSummary | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  project_id: string;
  assignee_id?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  due_date?: string | null;
}

export interface TaskUpdate {
  assignee_id?: string;
  title?: string;
  description?: string;
  status?: TaskStatus;
  due_date?: string | null;
}

// Statistics types
export interface ProjectStats {
  total: number;
  on_track: number;
  at_risk: number;
  planning: number;
  overdue: number;
  total_tasks: number;
}

export interface UserStats {
  total: number;
  admins: number;
  members: number;
  active: number;
  pending: number;
  total_tasks: number;
}
