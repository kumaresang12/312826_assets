/* TypeScript interfaces for Planify API */

export type ProjectStatus = 'on_track' | 'at_risk' | 'planning' | 'overdue';
export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'pending';
export type TaskStatus = 'completed' | 'in_progress' | 'overdue' | 'todo';

export interface UserSummary {
  id: string;
  full_name: string;
  email: string;
  avatar_color: string | null;
  initials: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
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
  updated_at: string;
}

export interface ProjectWithDetails extends Project {
  members: UserSummary[];
  tasks_completed: number;
  tasks_total: number;
  progress: number;
  task_summary: TaskSummary;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string | null;
  initials: string;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface UserWithProjects extends User {
  assigned_projects: ProjectSummary[];
  task_count: number;
}

export interface UserCreate {
  full_name: string;
  email: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string | null;
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string | null;
}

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

export interface ProjectAssignment {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  tasks_completed: number;
  tasks_total: number;
  assigned: boolean;
}

export interface UpdateUserProjects {
  project_ids: string[];
}
