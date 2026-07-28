export type TaskStatus = "Review" | "Approval" | "Completed" | "Input Required";

export interface UserResponse {
  id: string;
  name: string;
  role: string;
}

export interface WorklistTaskResponse {
  id: string;
  client: string;
  project: string;
  step: string;
  task: string;
  status: TaskStatus;
  canMarkCompleted: boolean;
}

export interface PaginationResponse {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startItem: number;
  endItem: number;
}

export interface TasksResponse {
  items: WorklistTaskResponse[];
  pagination: PaginationResponse;
}

export interface GroupedTaskResponse {
  id: string;
  step: string;
  task: string;
  status: TaskStatus;
  canMarkCompleted: boolean;
}

export interface ProjectGroupResponse {
  project: string;
  stepCount: number;
  taskCount: number;
  tasks: GroupedTaskResponse[];
}

export interface ClientGroupResponse {
  client: string;
  projectCount: number;
  taskCount: number;
  projects: ProjectGroupResponse[];
}

export interface GroupedSummaryResponse {
  totalTasks: number;
  totalClients: number;
}

export interface GroupedTasksResponse {
  clients: ClientGroupResponse[];
  summary: GroupedSummaryResponse;
  pagination: PaginationResponse;
}

export interface ClientsResponse {
  clients: string[];
}

export interface ChatResponse {
  id: string;
  title: string;
  prompt: string;
  createdAt: string;
}

export interface ChatsResponse {
  items: ChatResponse[];
}

export interface CreateChatRequest {
  prompt: string;
}

export interface ErrorResponse {
  detail: string;
}

export interface HealthResponse {
  status: string;
}

export interface TaskQuery {
  page?: number;
  pageSize?: number;
  clients?: string[];
  search?: string;
}

export interface GroupedTaskQuery {
  page?: number;
  pageSize?: number;
  clients?: string[];
  search?: string;
}
