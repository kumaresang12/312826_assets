// Enums as string literal unions
export type ProjectStatus = 'on_track' | 'at_risk' | 'planning' | 'overdue';
export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'pending';
export type TaskStatus = 'completed' | 'in_progress' | 'overdue' | 'pending';

// User interfaces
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

export interface UserSummary {
  id: string;
  full_name: string;
  email: string;
  avatar_color: string;
  initials: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  completed_task_count: number;
}

export interface UserWithProjects extends User {
  assigned_projects: ProjectSummary[];
  task_count: number;
}

export interface UserStats {
  total_users: number;
  admins: number;
  members: number;
  active: number;
  pending: number;
  total_tasks: number;
}

// Project interfaces
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string;
  status: ProjectStatus;
  due_date?: string;
  member_ids: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string;
  member_ids?: string[];
}

export interface ProjectWithDetails extends Project {
  members: UserSummary[];
  completed_tasks: number;
  in_progress_tasks: number;
  overdue_tasks: number;
  total_tasks: number;
  progress: number;
}

export interface ProjectStats {
  total_projects: number;
  on_track: number;
  at_risk: number;
  planning: number;
  overdue: number;
  total_tasks: number;
}

// Task interfaces
export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  project_id: string;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  status: TaskStatus;
  project_id: string;
  assignee_id?: string;
}

export interface TaskUpdate {
  title?: string;
  status?: TaskStatus;
  assignee_id?: string;
}

// Project Member interfaces
export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  assigned_at: string;
}

export interface ProjectMemberAdd {
  user_id: string;
}
