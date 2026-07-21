// Enums as string literal unions
export type ProjectStatus = "on_track" | "at_risk" | "overdue" | "planning";
export type UserRole = "admin" | "member";
export type UserStatus = "active" | "pending" | "inactive";
export type TaskStatus = "todo" | "in_progress" | "completed" | "overdue";

// User types
export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  joined_at: string | null;
  created_at: string;
  updated_at: string;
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

export interface AssignedProject {
  id: string;
  name: string;
  status: string;
  color: string;
}

export interface UserWithStats extends User {
  assigned_projects: AssignedProject[];
  task_count: number;
}

// Project types
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string;
  status: ProjectStatus;
  due_date: string;
  member_ids: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string;
  member_ids?: string[];
}

export interface ProjectMember {
  user_id: string;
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

export interface ProjectWithStats extends Project {
  members: ProjectMember[];
  task_summary: TaskSummary;
  progress_percent: number;
}

// Task types
export interface Task {
  id: string;
  project_id: string;
  assigned_to: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  project_id: string;
  assigned_to?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  due_date?: string;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  due_date?: string;
  assigned_to?: string;
}

// Invitation types
export interface Invitation {
  id: string;
  email: string;
  token: string;
  invited_by: string | null;
  expires_at: string;
  created_at: string;
}

export interface InvitationCreate {
  email: string;
}

// Statistics types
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

// Assignment types (for user assignment UI)
export interface ProjectAssignment {
  id: string;
  name: string;
  status: string;
  due_date: string;
  completed_tasks: number;
  total_tasks: number;
}
