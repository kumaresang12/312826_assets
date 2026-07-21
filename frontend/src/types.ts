/**
 * TypeScript types for Planify API
 */

// Enums
export type ProjectStatus = 'planning' | 'on_track' | 'at_risk' | 'overdue';
export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'pending';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'overdue';

// Member Summary (for project context)
export interface MemberSummary {
  id: string;
  name: string;
  initials: string;
  avatar_color: string;
}

// Task Stats
export interface TaskStats {
  total: number;
  completed: number;
  in_progress: number;
  overdue: number;
}

// Task
export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assignee_id: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  project_id: string;
  title: string;
  description?: string | null;
  status?: TaskStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

// Project Summary (for user context)
export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string;
  task_count: number;
  color: string;
}

// Project
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string;
  members: MemberSummary[];
  task_stats: TaskStats;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date: string;
  member_ids?: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string;
  member_ids?: string[];
}

// User List Item
export interface UserListItem {
  id: string;
  full_name: string;
  email: string;
  initials: string;
  avatar_color: string;
  role: UserRole;
  status: UserStatus;
  assigned_projects: ProjectSummary[];
  task_count: number;
  joined_at: string | null;
}

// User
export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  assigned_projects: ProjectSummary[];
  task_count: number;
  joined_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  full_name: string;
  email: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
  project_ids?: string[];
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
  project_ids?: string[];
}

// Summary Statistics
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

// List Responses
export interface ProjectsListResponse {
  data: Project[];
  meta: ProjectsSummary;
}

export interface UsersListResponse {
  data: UserListItem[];
  meta: UsersSummary;
}
