/**
 * TypeScript types for AIRE Worklist
 */

// Enums as string literal unions
export type UserRole = "Admin" | "Member";
export type UserStatus = "Active" | "Inactive" | "Pending";
export type ProjectStatus = "On track" | "At risk" | "Planning" | "Overdue";
export type TaskStatus = "Completed" | "In Progress" | "Overdue" | "Todo";

// Member summary for project lists
export interface MemberSummary {
  id: string;
  fullName: string;
  initials: string;
  avatarColor: string;
}

// Task summary for projects
export interface TaskSummary {
  completed: number;
  inProgress: number;
  overdue: number;
  total: number;
}

// Minimal project info for user assignment lists
export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  dueDate: string | null;
  taskCount: number;
  completedTaskCount: number;
}

// User types
export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatarColor: string;
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserWithProjects extends User {
  assignedProjects: ProjectSummary[];
  taskCount: number;
}

export interface UserCreate {
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatarColor: string;
}

export interface UserUpdate {
  fullName?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatarColor?: string;
}

// Project types
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectWithDetails extends Project {
  members: MemberSummary[];
  taskSummary: TaskSummary;
  completedTasks: number;
  totalTasks: number;
  progressPercent: number;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  dueDate?: string | null;
  memberIds: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  dueDate?: string | null;
  memberIds?: string[];
}

// Statistics types
export interface ProjectStats {
  total: number;
  onTrack: number;
  atRisk: number;
  planning: number;
  overdue: number;
  totalTasks: number;
}

export interface UserStats {
  total: number;
  admins: number;
  members: number;
  active: number;
  pending: number;
  totalTasks: number;
}
