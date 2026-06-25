export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const FRAMEWORK_OPTIONS = ['angular', 'react', 'hybrid'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const CHECK_TYPE_OPTIONS = ['unit_test', 'integration_test', 'e2e_test', 'performance', 'accessibility'] as const;
export type CheckType = typeof CHECK_TYPE_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  complexity: Complexity;
  priority: number;
  status: ModuleStatus;
  framework: Framework;
  progress_percent: number;
  estimated_hours: number | null;
  actual_hours: number | null;
  dependencies: string[];
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description?: string;
  complexity: Complexity;
  priority: number;
  estimated_hours?: number;
  dependencies?: string[];
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  complexity?: Complexity;
  priority?: number;
  status?: ModuleStatus;
  framework?: Framework;
  progress_percent?: number;
  estimated_hours?: number;
  actual_hours?: number;
  dependencies?: string[];
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  complexity?: Complexity;
  framework?: Framework;
  sort_by?: 'name' | 'priority' | 'created_at' | 'progress_percent';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  module_id: string;
  module_name: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignee: string | null;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string;
  module_id: string;
  priority: TaskPriority;
  assignee?: string;
  due_date?: string;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assignee?: string;
  due_date?: string;
}

export interface TaskListParams {
  search?: string;
  module_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sort_by?: 'title' | 'priority' | 'due_date' | 'created_at';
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

export interface QualityCheckResponse {
  id: string;
  module_id: string;
  module_name: string;
  check_type: CheckType;
  passed: boolean;
  coverage_percent: number | null;
  metric_value: number | null;
  metric_unit: string | null;
  notes: string | null;
  created_at: string;
}

export interface QualityCheckCreate {
  module_id: string;
  check_type: CheckType;
  passed: boolean;
  coverage_percent?: number;
  metric_value?: number;
  metric_unit?: string;
  notes?: string;
}

export interface QualityCheckListParams {
  module_id?: string;
  check_type?: CheckType;
  passed?: boolean;
  page?: number;
  page_size?: number;
}

export interface QualityCheckListResponse {
  items: QualityCheckResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_modules: number;
  modules_completed: number;
  modules_in_progress: number;
  modules_pending: number;
  modules_blocked: number;
  overall_progress_percent: number;
  total_tasks: number;
  tasks_completed: number;
  tasks_overdue: number;
  average_test_coverage: number;
  quality_gates_passed: number;
  quality_gates_failed: number;
}