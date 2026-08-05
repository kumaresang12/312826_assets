export const ONBOARDING_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type OnboardingStatus = typeof ONBOARDING_STATUS_OPTIONS[number];
export const DEPARTMENT_OPTIONS = ['engineering', 'sales', 'operations', 'hr', 'finance', 'marketing'] as const;
export type Department = typeof DEPARTMENT_OPTIONS[number];
export const JOB_LEVEL_OPTIONS = ['ic', 'manager', 'director', 'executive'] as const;
export type JobLevel = typeof JOB_LEVEL_OPTIONS[number];
export const WORK_LOCATION_OPTIONS = ['remote', 'office', 'hybrid'] as const;
export type WorkLocation = typeof WORK_LOCATION_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked', 'overdue'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_CATEGORY_OPTIONS = ['document', 'provisioning', 'equipment', 'orientation'] as const;
export type TaskCategory = typeof TASK_CATEGORY_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const ASSIGNED_ROLE_OPTIONS = ['hr_operations', 'it_operations', 'it_security', 'hiring_manager', 'compliance', 'payroll'] as const;
export type AssignedRole = typeof ASSIGNED_ROLE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['i9_section1', 'i9_section2', 'w4', 'state_tax', 'direct_deposit', 'background_check', 'policy_acknowledgment', 'emergency_contact'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending', 'submitted', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const VERIFY_ACTION_OPTIONS = ['verify', 'reject'] as const;
export type VerifyAction = typeof VERIFY_ACTION_OPTIONS[number];

export interface EmployeeCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department: Department;
  job_title: string;
  job_level?: JobLevel;
  start_date: string;
  manager_name: string;
  manager_email?: string;
  work_location?: WorkLocation;
}

export interface EmployeeUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  department?: Department;
  job_title?: string;
  job_level?: JobLevel;
  start_date?: string;
  manager_name?: string;
  manager_email?: string;
  work_location?: WorkLocation;
  onboarding_status?: OnboardingStatus;
}

export interface EmployeeResponse {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department: Department;
  job_title: string;
  job_level: JobLevel;
  start_date: string;
  manager_name: string;
  manager_email: string;
  work_location: WorkLocation;
  onboarding_status: OnboardingStatus;
  gate1_cleared: boolean;
  gate1_cleared_at: string | null;
  gate2_cleared: boolean;
  gate2_cleared_at: string | null;
  gate3_cleared: boolean;
  gate3_cleared_at: string | null;
  gate4_cleared: boolean;
  gate4_cleared_at: string | null;
  days_until_start: number;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface EmployeeListParams {
  search?: string;
  status?: OnboardingStatus;
  department?: Department;
  sort_by?: 'start_date' | 'last_name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TaskCreate {
  employee_id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  priority?: TaskPriority;
  due_date: string;
  assigned_to?: string;
  assigned_role?: AssignedRole;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  category?: TaskCategory;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string;
  assigned_to?: string;
  assigned_role?: AssignedRole;
  completion_notes?: string;
}

export interface TaskResponse {
  id: string;
  task_number: string;
  employee_id: string;
  employee_name: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  assigned_to: string;
  assigned_role: AssignedRole;
  completion_notes: string;
  completed_at: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskListParams {
  employee_id?: string;
  status?: TaskStatus;
  category?: TaskCategory;
  assigned_to?: string;
  sort_by?: 'due_date' | 'created_at' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentCreate {
  employee_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url?: string;
  notes?: string;
}

export interface DocumentUpdate {
  file_name?: string;
  file_url?: string;
  notes?: string;
  status?: DocumentStatus;
  rejection_reason?: string;
}

export interface DocumentResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  status: DocumentStatus;
  notes: string;
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentListParams {
  employee_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  sort_by?: 'created_at' | 'document_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_active_onboardings: number;
  starting_this_week: number;
  gate1_pending: number;
  gate2_pending: number;
  blocked_employees: number;
  overdue_tasks: number;
  documents_pending_review: number;
  completion_rate: number;
}

export interface AtRiskEmployee {
  id: string;
  employee_number: string;
  full_name: string;
  department: string;
  start_date: string;
  days_until_start: number;
  risk_reason: string;
  current_gate: number;
  blocked_tasks_count: number;
}

export interface AtRiskListParams {
  page?: number;
  page_size?: number;
}

export interface AtRiskListResponse {
  items: AtRiskEmployee[];
  total: number;
  page: number;
  page_size: number;
}