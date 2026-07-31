/**
 * TypeScript types for Planify API
 */

// Enums as string literal unions
export type ProjectStatus = "on_track" | "at_risk" | "overdue" | "planning";
export type TaskStatus = "todo" | "in_progress" | "completed" | "overdue";
export type UserRole = "admin" | "member";
export type UserStatus = "active" | "pending";

// User types
export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  joined_at: string;
  task_count: number;
  project_ids: string[];
}

export interface UserCreate {
  full_name: string;
  email: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
}

// Project types
export interface ProjectMember {
  id: string;
  full_name: string;
  initials: string;
  avatar_color: string;
}

export interface TaskSummary {
  completed: number;
  in_progress: number;
  overdue: number;
  total: number;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  created_at: string;
  members: ProjectMember[];
  task_summary: TaskSummary;
  progress: number;
}

export interface ProjectCreate {
  name: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string;
  member_ids?: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string;
  member_ids?: string[];
}

// Task types
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  project_id: string;
  created_at: string;
  assignee_ids: string[];
}

export interface TaskCreate {
  title: string;
  project_id: string;
  description?: string;
  status?: TaskStatus;
  due_date?: string;
  assignee_ids?: string[];
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  due_date?: string;
  assignee_ids?: string[];
}

// Stats types
export interface ProjectStats {
  total: number;
  on_track: number;
  at_risk: number;
  overdue: number;
  planning: number;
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

// Response types
export interface ProjectListResponse {
  projects: Project[];
  stats: ProjectStats;
}

export interface UserListResponse {
  users: User[];
  stats: UserStats;
}
