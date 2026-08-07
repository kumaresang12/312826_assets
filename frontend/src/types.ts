export const ONBOARDING_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type OnboardingStatus = typeof ONBOARDING_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked', 'skipped'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const OWNER_TYPE_OPTIONS = ['HR', 'IT', 'Facilities', 'Compliance', 'Manager'] as const;
export type OwnerType = typeof OWNER_TYPE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const EXCEPTION_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'escalated'] as const;
export type ExceptionStatus = typeof EXCEPTION_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['P1', 'P2', 'P3', 'P4', 'P5'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const CATEGORY_OPTIONS = ['background_check', 'document', 'compliance', 'access', 'equipment'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export interface OnboardingResponse {
  id: string;
  onboarding_number: string;
  employee_name: string;
  employee_email: string;
  department: string;
  job_title: string;
  job_family?: string;
  start_date: string;
  location: string;
  manager_name: string;
  manager_email: string;
  status: OnboardingStatus;
  progress_percent: number;
  tasks_total: number;
  tasks_completed: number;
  exceptions_count: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface OnboardingCreate {
  employee_name: string;
  employee_email: string;
  department: string;
  job_title: string;
  job_family?: string;
  start_date: string;
  location: string;
  manager_name: string;
  manager_email: string;
  notes?: string;
}
export interface OnboardingUpdate {
  department?: string;
  job_title?: string;
  job_family?: string;
  start_date?: string;
  location?: string;
  manager_name?: string;
  manager_email?: string;
  status?: OnboardingStatus;
  notes?: string;
}
export interface OnboardingListParams {
  status?: string;
  department?: string;
  assignee_id?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface OnboardingListResponse {
  items: OnboardingResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TaskResponse {
  id: string;
  onboarding_id: string;
  employee_name: string;
  title: string;
  description?: string;
  owner_type: OwnerType;
  assignee_name?: string;
  assignee_email?: string;
  priority: Priority;
  status: TaskStatus;
  due_date: string;
  is_overdue: boolean;
  depends_on_task_id?: string;
  is_blocking: boolean;
  completed_at?: string;
  completion_notes?: string;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  onboarding_id: string;
  title: string;
  description?: string;
  owner_type: OwnerType;
  assignee_name?: string;
  assignee_email?: string;
  priority?: Priority;
  due_date: string;
  depends_on_task_id?: string;
  is_blocking?: boolean;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  owner_type?: OwnerType;
  assignee_name?: string;
  assignee_email?: string;
  priority?: Priority;
  status?: TaskStatus;
  due_date?: string;
  is_blocking?: boolean;
}
export interface TaskListParams {
  onboarding_id?: string;
  status?: string;
  owner_type?: string;
  priority?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ExceptionResponse {
  id: string;
  exception_number: string;
  onboarding_id: string;
  employee_name: string;
  task_id?: string;
  title: string;
  description?: string;
  category: Category;
  severity: Severity;
  status: ExceptionStatus;
  assigned_to_name?: string;
  assigned_to_email?: string;
  resolution_notes?: string;
  escalation_reason?: string;
  escalated_to?: string;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
}
export interface ExceptionCreate {
  onboarding_id: string;
  task_id?: string;
  title: string;
  description?: string;
  category: Category;
  severity: Severity;
  assigned_to_name?: string;
  assigned_to_email?: string;
}
export interface ExceptionUpdate {
  title?: string;
  description?: string;
  category?: Category;
  severity?: Severity;
  status?: ExceptionStatus;
  assigned_to_name?: string;
  assigned_to_email?: string;
}
export interface ExceptionListParams {
  onboarding_id?: string;
  severity?: string;
  status?: string;
  category?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ExceptionListResponse {
  items: ExceptionResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_onboardings: number;
  pending_onboardings: number;
  in_progress_onboardings: number;
  completed_onboardings: number;
  blocked_onboardings: number;
  total_tasks: number;
  pending_tasks: number;
  overdue_tasks: number;
  open_exceptions: number;
  p1_exceptions: number;
  p2_exceptions: number;
  upcoming_start_dates: number;
}