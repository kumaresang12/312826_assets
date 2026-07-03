export interface EmployeeRequest {
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  role: string;
  manager_id: string;
  hire_date: string;
  phone?: string;
  office_location?: string;
  employee_type?: EmployeeType;
  status?: EmployeeStatus;
}

export interface EmployeeResponse {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  role: string;
  manager_id: string;
  manager_name: string;
  hire_date: string;
  phone: string;
  office_location: string;
  employee_type: EmployeeType;
  status: EmployeeStatus;
  onboarding_progress: number;
  created_at: string;
  updated_at: string;
}

export interface OnboardingTaskRequest {
  title: string;
  description: string;
  employee_id: string;
  assignee_id?: string;
  category: TaskCategory;
  priority: TaskPriority;
  due_date: string;
  estimated_hours?: number;
  status?: TaskStatus;
  workflow_id?: string;
}

export interface OnboardingTaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string;
  employee_id: string;
  employee_name: string;
  assignee_id: string;
  assignee_name: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  estimated_hours: number;
  completion_date: string | null;
  completion_notes: string;
  workflow_id: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkflowRequest {
  name: string;
  department: string;
  role?: string;
  description: string;
  template_tasks?: string;
  is_active?: boolean;
  estimated_days?: number;
}

export interface WorkflowResponse {
  id: string;
  name: string;
  department: string;
  role: string;
  description: string;
  template_tasks: string;
  is_active: boolean;
  estimated_days: number;
  usage_count: number;
  created_at: string;
  updated_at: string;
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  status?: EmployeeStatus;
  sort_by?: 'first_name' | 'last_name' | 'hire_date' | 'department';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  employees: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TaskListParams {
  employee_id?: string;
  status?: TaskStatus[];
  category?: TaskCategory[];
  assignee_id?: string;
  sort_by?: 'due_date' | 'priority' | 'title' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  tasks: OnboardingTaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface WorkflowListParams {
  department?: string;
  role?: string;
  active?: boolean;
  sort_by?: 'name' | 'created_at' | 'department';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WorkflowListResponse {
  workflows: WorkflowResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  active_employees: number;
  pending_onboarding: number;
  overdue_tasks: number;
  completed_this_month: number;
  avg_completion_days: number;
  recent_hires: EmployeeResponse[];
}

export interface CompletionRequest {
  completion_notes?: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const EMPLOYEE_STATUS_OPTIONS = ['active', 'pending', 'inactive'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export const EMPLOYEE_TYPE_OPTIONS = ['full_time', 'part_time', 'contract', 'intern'] as const;
export type EmployeeType = typeof EMPLOYEE_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'overdue'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_CATEGORY_OPTIONS = ['hr', 'it', 'facilities', 'training', 'documentation'] as const;
export type TaskCategory = typeof TASK_CATEGORY_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const EMPLOYEE_SORT_OPTIONS = ['first_name', 'last_name', 'hire_date', 'department'] as const;
export type EmployeeSortBy = typeof EMPLOYEE_SORT_OPTIONS[number];

export const TASK_SORT_OPTIONS = ['due_date', 'priority', 'title', 'created_at'] as const;
export type TaskSortBy = typeof TASK_SORT_OPTIONS[number];

export const WORKFLOW_SORT_OPTIONS = ['name', 'created_at', 'department'] as const;
export type WorkflowSortBy = typeof WORKFLOW_SORT_OPTIONS[number];