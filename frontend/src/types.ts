/**
 * TypeScript interfaces for AIRE Worklist API
 */

// Task status enum values
export type TaskStatus = 'Review' | 'Completed' | 'Input Required' | 'Approval';

// Task within a project
export interface Task {
  id: string;
  stepName: string;
  taskName: string;
  status: TaskStatus;
  canComplete: boolean;
}

// Project within a client
export interface Project {
  id: string;
  name: string;
  stepCount: number;
  taskCount: number;
  tasks: Task[];
}

// Client with nested projects
export interface Client {
  id: string;
  name: string;
  projectCount: number;
  taskCount: number;
  projects: Project[];
}

// Worklist data payload
export interface WorklistData {
  clients: Client[];
  totalTasks: number;
  totalClients: number;
}

// Pagination metadata
export interface Pagination {
  page: number;
  pageSize: number;
  totalPages: number;
  totalResults: number;
}

// Full worklist response
export interface WorklistResponse {
  data: WorklistData;
  pagination: Pagination;
}

// Filter client option
export interface FilterClient {
  id: string;
  name: string;
  taskCount: number;
}

// Filter options response
export interface FilterResponse {
  clients: FilterClient[];
}

// Task status update request
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

// Task status update response
export interface TaskStatusUpdateResponse {
  id: string;
  status: TaskStatus;
  updatedAt: string;
}

// User profile
export interface UserProfile {
  id: string;
  name: string;
  role: string;
  avatar: string;
}

// Chat session
export interface Chat {
  id: string;
  title: string;
  projectId: string;
  lastActivity: string;
}

// Recent chats response
export interface RecentChatsResponse {
  chats: Chat[];
}

// Health check response
export interface HealthResponse {
  status: string;
  timestamp: string;
}

// Frontend-specific UI state types

export interface ClientUIState extends Client {
  isExpanded: boolean;
}

export interface ProjectUIState extends Project {
  isExpanded: boolean;
}

export interface TaskUIState extends Task {
  isUpdating: boolean;
}

export interface WorklistFilters {
  search: string;
  clientIds: string[];
  page: number;
  pageSize: number;
}
