export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface EmployeeRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  hire_date: string;
  department: string;
  job_title: string;
  manager_id?: string | null;
  employee_id?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  bank_account_number?: string;
  bank_routing_number?: string;
}

export interface EmployeeResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  hire_date: string;
  department: string;
  job_title: string;
  manager_id: string | null;
  employee_id: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  bank_account_number: string;
  bank_routing_number: string;
  onboarding_status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  profile_completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export const ONBOARDING_STATUS_OPTIONS = ['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const;
export type OnboardingStatus = typeof ONBOARDING_STATUS_OPTIONS[number];

export interface EmployeeListParams {
  search?: string;
  department?: string;
  status?: OnboardingStatus;
  sort_by?: 'name' | 'hire_date' | 'department';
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

export interface DocumentRequest {
  employee_id: string;
  document_type: 'IDENTITY' | 'EDUCATION' | 'EMPLOYMENT' | 'PAYROLL' | 'BANKING' | 'SIGNED';
  name: string;
  description?: string;
}

export interface DocumentResponse {
  id: string;
  employee_id: string;
  document_type: 'IDENTITY' | 'EDUCATION' | 'EMPLOYMENT' | 'PAYROLL' | 'BANKING' | 'SIGNED';
  name: string;
  description: string;
  file_name: string;
  file_size: number;
  file_type: string;
  status: 'NOT_SUBMITTED' | 'RECEIVED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  review_notes: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  version: number;
  employee_name: string;
  created_at: string;
  updated_at: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['IDENTITY', 'EDUCATION', 'EMPLOYMENT', 'PAYROLL', 'BANKING', 'SIGNED'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['NOT_SUBMITTED', 'RECEIVED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface DocumentListParams {
  employee_id?: string;
  document_type?: DocumentType[];
  status?: DocumentStatus[];
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentStatusUpdate {
  status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  review_notes?: string;
}

export interface TaskRequest {
  employee_id: string;
  title: string;
  description?: string;
  assignee_type: 'HR' | 'MANAGER' | 'IT' | 'EMPLOYEE';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  due_date?: string | null;
  depends_on_task_id?: string | null;
}

export interface TaskResponse {
  id: string;
  employee_id: string;
  title: string;
  description: string;
  assignee_type: 'HR' | 'MANAGER' | 'IT' | 'EMPLOYEE';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';
  due_date: string | null;
  completed_at: string | null;
  depends_on_task_id: string | null;
  employee_name: string;
  is_overdue: boolean;
  days_until_due: number | null;
  created_at: string;
  updated_at: string;
}

export const ASSIGNEE_TYPE_OPTIONS = ['HR', 'MANAGER', 'IT', 'EMPLOYEE'] as const;
export type AssigneeType = typeof ASSIGNEE_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface TaskListParams {
  employee_id?: string;
  assignee_type?: AssigneeType[];
  status?: TaskStatus[];
  priority?: Priority;
  overdue_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TrainingModuleRequest {
  title: string;
  description?: string;
  module_type: 'MANDATORY' | 'ROLE_SPECIFIC' | 'DEPARTMENT';
  department?: string;
  estimated_hours?: number;
  materials_url?: string;
  is_active?: boolean;
}

export interface TrainingModuleResponse {
  id: string;
  title: string;
  description: string;
  module_type: 'MANDATORY' | 'ROLE_SPECIFIC' | 'DEPARTMENT';
  department: string;
  estimated_hours: number;
  materials_url: string;
  is_active: boolean;
  total_assignments: number;
  completed_assignments: number;
  created_at: string;
  updated_at: string;
}

export const MODULE_TYPE_OPTIONS = ['MANDATORY', 'ROLE_SPECIFIC', 'DEPARTMENT'] as const;
export type ModuleType = typeof MODULE_TYPE_OPTIONS[number];

export interface TrainingModuleListParams {
  module_type?: ModuleType;
  department?: string;
  page?: number;
  page_size?: number;
}

export interface TrainingModuleListResponse {
  items: TrainingModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TrainingAssignmentRequest {
  employee_id: string;
  module_id: string;
  due_date?: string | null;
}

export interface TrainingAssignmentResponse {
  id: string;
  employee_id: string;
  module_id: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  progress_percentage: number;
  due_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  employee_name: string;
  module_title: string;
  module_estimated_hours: number;
  created_at: string;
  updated_at: string;
}

export const TRAINING_STATUS_OPTIONS = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'] as const;
export type TrainingStatus = typeof TRAINING_STATUS_OPTIONS[number];

export interface TrainingAssignmentListParams {
  employee_id?: string;
  module_id?: string;
  status?: TrainingStatus;
  page?: number;
  page_size?: number;
}

export interface TrainingAssignmentListResponse {
  items: TrainingAssignmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TrainingProgressUpdate {
  progress_percentage: number;
  status?: 'IN_PROGRESS' | 'COMPLETED';
}

export interface HealthResponse {
  status: string;
}