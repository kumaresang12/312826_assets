export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface StudentCreateRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  program: string;
  preferred_language?: PreferredLanguage;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  program?: string;
  preferred_language?: PreferredLanguage;
  status?: StudentStatus;
}

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  program: string;
  status: StudentStatus;
  preferred_language: PreferredLanguage;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: 'name' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskCreateRequest {
  student_id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  priority?: TaskPriority;
  due_date: string;
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string;
  completion_notes?: string;
}

export interface TaskResponse {
  id: string;
  student_id: string;
  title: string;
  description: string;
  category: TaskCategory;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string;
  completion_notes: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface TaskListParams {
  student_id?: string;
  status?: TaskStatus;
  category?: TaskCategory[];
  sort_by?: 'due_date' | 'created_at' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DocumentCreateRequest {
  student_id: string;
  name: string;
  description?: string;
  document_type: DocumentType;
  file_url: string;
  file_size?: number;
}

export interface DocumentUpdateRequest {
  name?: string;
  description?: string;
  status?: DocumentStatus;
  verification_notes?: string;
}

export interface DocumentResponse {
  id: string;
  student_id: string;
  name: string;
  description: string;
  document_type: DocumentType;
  status: DocumentStatus;
  file_url: string;
  file_size: number;
  verification_notes: string;
  uploaded_at: string;
  verified_at: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface DocumentListParams {
  student_id?: string;
  status?: DocumentStatus;
  document_type?: DocumentType[];
  sort_by?: 'name' | 'uploaded_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface NotificationCreateRequest {
  student_id: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  priority?: NotificationPriority;
}

export interface NotificationUpdateRequest {
  status?: NotificationStatus;
}

export interface NotificationResponse {
  id: string;
  student_id: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  priority: NotificationPriority;
  sent_at: string;
  read_at: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface NotificationListParams {
  student_id?: string;
  status?: NotificationStatus;
  channel?: NotificationChannel[];
  sort_by?: 'created_at' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export const PREFERRED_LANGUAGE_OPTIONS = ['en', 'es', 'zh', 'fr', 'ar', 'vi', 'ko', 'pt'] as const;
export type PreferredLanguage = typeof PREFERRED_LANGUAGE_OPTIONS[number];

export const STUDENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_CATEGORY_OPTIONS = ['enrollment', 'documents', 'financial_aid', 'orientation'] as const;
export type TaskCategory = typeof TASK_CATEGORY_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_document', 'financial', 'medical', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'submitted', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const NOTIFICATION_CHANNEL_OPTIONS = ['email', 'sms', 'push', 'in_app'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];

export const NOTIFICATION_STATUS_OPTIONS = ['unread', 'read', 'archived'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];

export const NOTIFICATION_PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type NotificationPriority = typeof NOTIFICATION_PRIORITY_OPTIONS[number];