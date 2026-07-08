export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ModuleRequest {
  name: string;
  description: string;
  java_technology: string;
  python_technology: string;
  priority: ModulePriority;
  status?: ModuleStatus;
  estimated_hours?: number;
  completion_percentage?: number;
}

export interface ModuleResponse {
  id: string;
  name: string;
  description: string;
  java_technology: string;
  python_technology: string;
  priority: ModulePriority;
  status: ModuleStatus;
  estimated_hours: number | null;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface PipelineRequest {
  name: string;
  description: string;
  type: PipelineType;
  schedule_cron: string;
  status?: PipelineStatus;
  java_class?: string;
  python_dag?: string;
  config_json?: object;
}

export interface PipelineResponse {
  id: string;
  name: string;
  description: string;
  type: PipelineType;
  schedule_cron: string;
  status: PipelineStatus;
  java_class: string | null;
  python_dag: string | null;
  config_json: object;
  created_at: string;
  updated_at: string;
}

export interface TaskRequest {
  title: string;
  description: string;
  type: TaskType;
  status?: TaskStatus;
  assignee?: string;
  module_id: string;
  estimated_hours?: number;
  actual_hours?: number;
  due_date?: string;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  assignee: string | null;
  module_id: string;
  estimated_hours: number | null;
  actual_hours: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export const MODULE_PRIORITY_OPTIONS = ['high', 'medium', 'low'] as const;
export type ModulePriority = typeof MODULE_PRIORITY_OPTIONS[number];

export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'on_hold'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];

export const PIPELINE_TYPE_OPTIONS = ['batch', 'streaming', 'api'] as const;
export type PipelineType = typeof PIPELINE_TYPE_OPTIONS[number];

export const PIPELINE_STATUS_OPTIONS = ['active', 'inactive', 'migrated', 'deprecated'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];

export const TASK_TYPE_OPTIONS = ['analysis', 'coding', 'testing', 'documentation', 'deployment'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface ModuleListParams {
  status?: ModuleStatus;
  priority?: ModulePriority;
  technology?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PipelineListParams {
  status?: PipelineStatus;
  type?: PipelineType;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface PipelineListResponse {
  items: PipelineResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TaskListParams {
  status?: TaskStatus;
  assignee?: string;
  module_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: string;
}