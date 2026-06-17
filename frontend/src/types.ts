export const STUDENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'expired'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_CATEGORY_OPTIONS = ['academic', 'administrative', 'financial', 'compliance'] as const;
export type TaskCategory = typeof TASK_CATEGORY_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['reminder', 'approval', 'rejection', 'system', 'deadline'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const REVIEW_DECISION_OPTIONS = ['approved', 'rejected'] as const;
export type ReviewDecision = typeof REVIEW_DECISION_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  email: string;
  full_name: string;
  phone_number: string | null;
  date_of_birth: string | null;
  address: string | null;
  program: string | null;
  enrollment_term: string | null;
  status: StudentStatus;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  email: string;
  full_name: string;
  phone_number?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  program?: string | null;
  enrollment_term?: string | null;
}
export interface StudentUpdate {
  full_name?: string;
  phone_number?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  program?: string | null;
  enrollment_term?: string | null;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  sort_by?: 'created_at' | 'full_name' | 'progress_percentage';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentResponse {
  id: string;
  student_id: string;
  student_name: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  mime_type: string | null;
  status: DocumentStatus;
  notes: string | null;
  reviewer_notes: string | null;
  reviewed_at: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  mime_type?: string | null;
  notes?: string | null;
}
export interface DocumentUpdate {
  document_type?: DocumentType;
  notes?: string | null;
}
export interface DocumentReview {
  decision: ReviewDecision;
  reviewer_notes?: string | null;
}
export interface DocumentListParams {
  student_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  sort_by?: 'created_at' | 'document_type' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskResponse {
  id: string;
  student_id: string;
  student_name: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  status: TaskStatus;
  due_date: string | null;
  is_overdue: boolean;
  depends_on_task_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  student_id: string;
  title: string;
  description?: string | null;
  category: TaskCategory;
  due_date?: string | null;
  depends_on_task_id?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  category?: TaskCategory;
  status?: TaskStatus;
  due_date?: string | null;
  depends_on_task_id?: string | null;
}
export interface TaskListParams {
  student_id?: string;
  status?: TaskStatus;
  category?: TaskCategory;
  is_overdue?: boolean;
  sort_by?: 'created_at' | 'due_date' | 'title' | 'status';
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
export interface NotificationResponse {
  id: string;
  student_id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}
export interface NotificationCreate {
  student_id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
}
export interface NotificationUpdate {
  is_read?: boolean;
}
export interface NotificationListParams {
  student_id?: string;
  is_read?: boolean;
  notification_type?: NotificationType;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_students: number;
  students_pending: number;
  students_in_progress: number;
  students_completed: number;
  students_blocked: number;
  documents_pending_review: number;
  documents_approved: number;
  documents_rejected: number;
  tasks_overdue: number;
  average_progress_percentage: number;
}