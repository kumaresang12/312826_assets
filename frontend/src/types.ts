export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface StudentRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
  program?: string;
  status?: StudentStatus;
}

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  program: string;
  status: StudentStatus;
  progress: number;
  created_at: string;
  updated_at: string;
}

export const STUDENT_STATUS_OPTIONS = ['pending', 'active', 'completed', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export interface StudentsListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentsListParams {
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TaskRequest {
  student_id: string;
  title: string;
  description?: string;
  type: TaskType;
  due_date?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface TaskResponse {
  id: string;
  student_id: string;
  title: string;
  description: string;
  type: TaskType;
  due_date: string;
  status: TaskStatus;
  priority: TaskPriority;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const TASK_TYPE_OPTIONS = ['document_upload', 'form_completion', 'meeting', 'verification', 'other'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'overdue'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export interface TasksListResponse {
  tasks: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TasksListParams {
  student_id?: string;
  status?: string;
  type?: string[];
  page?: number;
  page_size?: number;
}

export interface DocumentRequest {
  student_id: string;
  name: string;
  type: DocumentType;
  file_url: string;
  file_size?: number;
  mime_type?: string;
  status?: DocumentStatus;
}

export interface DocumentResponse {
  id: string;
  student_id: string;
  name: string;
  type: DocumentType;
  file_url: string;
  file_size: number;
  mime_type: string;
  status: DocumentStatus;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_card', 'photo', 'application', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface DocumentsListResponse {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentsListParams {
  student_id?: string;
  type?: string;
  status?: string;
  page?: number;
  page_size?: number;
}