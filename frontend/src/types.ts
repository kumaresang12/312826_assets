/**
 * TypeScript types for AIRE Worklist API.
 */

// Task status enumeration
export type TaskStatus = "REVIEW" | "COMPLETED" | "INPUT_REQUIRED" | "APPROVAL";

// Task action enumeration
export type TaskAction = "MARK_COMPLETED";

// Task item in worklist response
export interface TaskResponse {
  id: string;
  stepName: string;
  taskName: string;
  status: TaskStatus;
  actions: TaskAction[];
}

// Project with tasks in worklist response
export interface ProjectResponse {
  id: string;
  name: string;
  stepCount: number;
  taskCount: number;
  tasks: TaskResponse[];
}

// Client with projects in worklist response
export interface ClientResponse {
  id: string;
  name: string;
  projectCount: number;
  taskCount: number;
  projects: ProjectResponse[];
}

// Data portion of worklist response
export interface WorklistDataResponse {
  totalTasks: number;
  totalClients: number;
  clients: ClientResponse[];
}

// Pagination metadata
export interface PaginationResponse {
  page: number;
  pageSize: number;
  totalPages: number;
  totalResults: number;
}

// Full worklist response with pagination
export interface WorklistResponse {
  data: WorklistDataResponse;
  pagination: PaginationResponse;
}

// Flat task row for table view
export interface FlatTaskRow {
  id: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  stepName: string;
  taskName: string;
  status: TaskStatus;
  actions: TaskAction[];
}

// Data portion of flat worklist response
export interface FlatWorklistDataResponse {
  totalTasks: number;
  totalClients: number;
  tasks: FlatTaskRow[];
}

// Flat worklist response for table view
export interface FlatWorklistResponse {
  data: FlatWorklistDataResponse;
  pagination: PaginationResponse;
}

// Client item for filter dropdown
export interface ClientFilterItem {
  id: string;
  name: string;
}

// Response for clients filter list
export interface ClientsFilterResponse {
  clients: ClientFilterItem[];
}

// Project filter item
export interface ProjectFilterItem {
  id: string;
  name: string;
  clientId: string;
}

// Response for projects filter list
export interface ProjectsFilterResponse {
  projects: ProjectFilterItem[];
}

// Request to update task status
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

// Response after task status update
export interface TaskStatusUpdateResponse {
  id: string;
  status: TaskStatus;
  updatedAt: string;
}

// Filter state for worklist
export interface WorklistFilters {
  search?: string;
  clientIds?: string[];
  projectIds?: string[];
  statuses?: TaskStatus[];
  page: number;
  pageSize: number;
}
