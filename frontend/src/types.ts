/**
 * TypeScript types for Planify application
 */

// Enums as string literal unions
export type ProjectStatus = 'planning' | 'on_track' | 'at_risk' | 'overdue';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'overdue';
export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'inactive' | 'pending';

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

export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
}

export interface UserWithDetails extends User {
  assigned_projects: ProjectSummary[];
  task_count: number;
}

// Project types
export interface MemberSummary {
  id: string;
  full_name: string;
  initials: string;
  avatar_color: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  created_by: string | null;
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

export interface ProjectWithDetails extends Project {
  members: MemberSummary[];
  total_tasks: number;
  completed_tasks: number;
  progress_percent: number;
}

// Task types
export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  assigned_to: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  project_id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  due_date?: string | null;
  assigned_to?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  due_date?: string | null;
  assigned_to?: string | null;
}

export interface TaskSummary {
  completed: number;
  in_progress: number;
  overdue: number;
  total: number;
}

// Project member types
export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  assigned_at: string;
  assigned_by: string | null;
}

export interface ProjectMemberCreate {
  user_id: string;
}

// Dashboard types
export interface DashboardStats {
  total_projects: number;
  on_track_projects: number;
  at_risk_projects: number;
  planning_projects: number;
  overdue_projects: number;
  total_tasks: number;
  total_users: number;
  admin_users: number;
  member_users: number;
  active_users: number;
  pending_users: number;
}

// Pagination types
export interface ProjectsListResponse {
  items: ProjectWithDetails[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UsersListResponse {
  items: UserWithDetails[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Avatar colors for the color picker
export const AVATAR_COLORS = [
  '#6366F1', // indigo
  '#8B5CF6', // purple
  '#818CF8', // violet
  '#F472B6', // pink
  '#34D399', // emerald
  '#10B981', // teal
  '#F97316', // orange
  '#FBBF24', // amber
  '#60A5FA', // blue
  '#EF4444', // red
  '#A78BFA', // lavender
];
