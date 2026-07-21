/**
 * TypeScript types for Planify application.
 * Mirrors the backend Pydantic schemas.
 */

// ============ ENUMS ============

export type ProjectStatus = "Planning" | "On track" | "At risk" | "Overdue";
export type UserRole = "Admin" | "Member";
export type UserStatus = "Active" | "Pending";
export type TaskStatus = "To Do" | "In Progress" | "Completed";

// ============ USER TYPES ============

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

export interface UserWithDetails extends User {
  assigned_projects: string[];
  assigned_project_ids: string[];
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

export interface UserProjectAssignment {
  project_ids: string[];
}

// ============ PROJECT TYPES ============

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  id: string;
  initials: string;
  full_name: string;
  avatar_color: string;
}

export interface TaskSummary {
  completed: number;
  in_progress: number;
  overdue: number;
  total: number;
}

export interface ProjectWithDetails extends Project {
  members: ProjectMember[];
  task_summary: TaskSummary;
  progress: number;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  due_date?: string | null;
  member_ids: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

// ============ TASK TYPES ============

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  project_id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  due_date?: string | null;
  assignee_id?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  due_date?: string | null;
  assignee_id?: string | null;
}

// ============ STATS TYPES ============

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

// ============ RESPONSE TYPES ============

export interface ProjectsListResponse {
  projects: ProjectWithDetails[];
  stats: ProjectStats;
}

export interface UsersListResponse {
  users: UserWithDetails[];
  stats: UserStats;
}

export interface HealthResponse {
  status: string;
}
