export const STUDENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'on_hold'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_CATEGORY_OPTIONS = ['document', 'form', 'orientation', 'payment', 'other'] as const;
export type TaskCategory = typeof TASK_CATEGORY_OPTIONS[number];
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  program?: string | null;
  enrollment_term?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  program?: string | null;
  enrollment_term?: string | null;
  status?: StudentStatus;
}
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string | null;
  address: string | null;
  program: string | null;
  enrollment_term: string | null;
  status: StudentStatus;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  sort_by?: 'created_at' | 'last_name' | 'progress_percentage';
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
export interface DocumentCreate {
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
  notes?: string | null;
}
export interface DocumentUpdate {
  document_type?: DocumentType;
  notes?: string | null;
}
export interface DocumentVerification {
  verification_status: 'verified' | 'rejected';
  reviewer_notes?: string | null;
}
export interface DocumentResponse {
  id: string;
  student_id: string;
  student_name: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  verification_status: VerificationStatus;
  reviewer_notes: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentListParams {
  student_id?: string;
  document_type?: DocumentType;
  verification_status?: VerificationStatus;
  sort_by?: 'created_at' | 'document_type' | 'verification_status';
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
export interface TaskCreate {
  student_id: string;
  title: string;
  description?: string | null;
  due_date: string;
  category?: TaskCategory;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  due_date?: string;
  status?: TaskStatus;
  category?: TaskCategory;
}
export interface TaskResponse {
  id: string;
  student_id: string;
  student_name: string;
  title: string;
  description: string | null;
  due_date: string;
  status: TaskStatus;
  category: TaskCategory;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskListParams {
  student_id?: string;
  status?: TaskStatus;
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
export interface DashboardStats {
  total_students: number;
  students_pending: number;
  students_in_progress: number;
  students_completed: number;
  total_documents: number;
  documents_pending_review: number;
  documents_verified: number;
  documents_rejected: number;
  total_tasks: number;
  tasks_overdue: number;
  average_progress_percentage: number;
}