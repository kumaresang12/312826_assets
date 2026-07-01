export const SERVICE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'rolled_back'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export interface ServiceResponse {
  id: string;
  name: string;
  description: string | null;
  target_latency_ms: number;
  status: ServiceStatus;
  repository_url: string | null;
  owner: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceCreate {
  name: string;
  description?: string;
  target_latency_ms: number;
  repository_url?: string;
  owner?: string;
}

export interface ServiceUpdate {
  name?: string;
  description?: string;
  target_latency_ms?: number;
  status?: ServiceStatus;
  repository_url?: string;
  owner?: string;
}

export interface ServiceListParams {
  search?: string;
  status?: ServiceStatus;
  sort_by?: 'name' | 'created_at' | 'target_latency_ms';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ServiceListResponse {
  items: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface BenchmarkResponse {
  id: string;
  service_id: string;
  service_name: string;
  p99_latency_ms: number;
  p95_latency_ms: number;
  p50_latency_ms: number;
  requests_per_second: number;
  error_rate: number;
  passed: boolean;
  notes: string | null;
  created_at: string;
}

export interface BenchmarkCreate {
  service_id: string;
  p99_latency_ms: number;
  p95_latency_ms: number;
  p50_latency_ms: number;
  requests_per_second: number;
  error_rate: number;
  notes?: string;
}

export interface BenchmarkListParams {
  service_id?: string;
  passed?: boolean;
  sort_by?: 'created_at' | 'p99_latency_ms';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface BenchmarkListResponse {
  items: BenchmarkResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskResponse {
  id: string;
  service_id: string;
  service_name: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string | null;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  service_id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  assignee?: string;
  due_date?: string;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  due_date?: string;
}

export interface TaskListParams {
  service_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
  sort_by?: 'created_at' | 'priority' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_services: number;
  services_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    rolled_back: number;
  };
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    review: number;
    done: number;
  };
  overdue_tasks: number;
  recent_benchmarks_passed: number;
  recent_benchmarks_failed: number;
  avg_p99_latency_ms: number | null;
}