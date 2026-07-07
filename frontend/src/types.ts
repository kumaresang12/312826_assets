export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Pagination {
  page: number;
  page_size: number;
  total: number;
  pages: number;
}

export interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  start_date: string;
  manager_email: string;
  employee_id: string;
  status: 'pending' | 'in_progress' | 'completed' | 'archived';
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export const EMPLOYEE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'archived'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export interface CreateEmployeeRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department: string;
  position: string;
  start_date: string;
  manager_email?: string;
}

export interface UpdateEmployeeRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  department?: string;
  position?: string;
  start_date?: string;
  manager_email?: string;
  status?: 'pending' | 'in_progress' | 'completed' | 'archived';
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  status?: string;
  sort_by?: 'name' | 'email' | 'start_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  data: Employee[];
  pagination: Pagination;
}

export interface Document {
  id: string;
  employee_id: string;
  document_type: 'i9' | 'w4' | 'direct_deposit' | 'id_verification' | 'other';
  file_name: string;
  file_size: number;
  file_url: string;
  status: 'pending' | 'verified' | 'rejected' | 'expired';
  verification_notes: string;
  expires_at: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['i9', 'w4', 'direct_deposit', 'id_verification', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected', 'expired'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface CreateDocumentRequest {
  employee_id: string;
  document_type: 'i9' | 'w4' | 'direct_deposit' | 'id_verification' | 'other';
  file_name: string;
  file_size: number;
  expires_at?: string | null;
}

export interface UpdateDocumentRequest {
  status?: 'pending' | 'verified' | 'rejected' | 'expired';
  verification_notes?: string;
  expires_at?: string | null;
  verified_by?: string | null;
}

export interface DocumentListParams {
  employee_id?: string;
  document_type?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  data: Document[];
  pagination: Pagination;
}

export interface Task {
  id: string;
  employee_id: string;
  title: string;
  description: string;
  category: 'hr' | 'it' | 'facilities' | 'security' | 'training';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  assigned_to: string | null;
  due_date: string;
  completed_at: string | null;
  completion_notes: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export const TASK_CATEGORY_OPTIONS = ['hr', 'it', 'facilities', 'security', 'training'] as const;
export type TaskCategory = typeof TASK_CATEGORY_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'overdue'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface CreateTaskRequest {
  employee_id: string;
  title: string;
  description?: string;
  category: 'hr' | 'it' | 'facilities' | 'security' | 'training';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assigned_to?: string | null;
  due_date: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  category?: 'hr' | 'it' | 'facilities' | 'security' | 'training';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  status?: 'pending' | 'in_progress' | 'completed' | 'overdue';
  assigned_to?: string | null;
  due_date?: string;
  completion_notes?: string;
}

export interface TaskListParams {
  employee_id?: string;
  assigned_to?: string;
  status?: string[];
  category?: string[];
  sort_by?: 'title' | 'due_date' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  data: Task[];
  pagination: Pagination;
}

export interface DashboardStats {
  total_employees: number;
  pending_employees: number;
  in_progress_employees: number;
  completed_employees: number;
  total_tasks: number;
  overdue_tasks: number;
  pending_documents: number;
  average_completion_days: number;
}

export interface HealthResponse {
  status: string;
}