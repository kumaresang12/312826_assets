export const STUDENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'under_review'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['id_card', 'transcript', 'vaccination', 'insurance', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const PROGRESS_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type ProgressStatus = typeof PROGRESS_STATUS_OPTIONS[number];
export const STUDENT_SORT_OPTIONS = ['created_at', 'last_name', 'status'] as const;
export type StudentSortBy = typeof STUDENT_SORT_OPTIONS[number];
export const DOCUMENT_SORT_OPTIONS = ['created_at', 'document_type', 'status'] as const;
export type DocumentSortBy = typeof DOCUMENT_SORT_OPTIONS[number];
export const MODULE_SORT_OPTIONS = ['sequence_order', 'title', 'created_at'] as const;
export type ModuleSortBy = typeof MODULE_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface StudentResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  date_of_birth: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  accessibility_needs: string | null;
  status: StudentStatus;
  profile_completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  email: string;
  first_name: string;
  last_name: string;
  phone?: string | null;
  date_of_birth?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  accessibility_needs?: string | null;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  date_of_birth?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  accessibility_needs?: string | null;
  status?: StudentStatus;
}

export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  sort_by?: StudentSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentResponse {
  id: string;
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  status: DocumentStatus;
  notes: string | null;
  reviewer_notes: string | null;
  created_at: string;
  updated_at: string;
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
  status?: DocumentStatus;
  reviewer_notes?: string | null;
  notes?: string | null;
}

export interface DocumentListParams {
  student_id?: string;
  status?: DocumentStatus;
  document_type?: DocumentType;
  sort_by?: DocumentSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface OrientationModuleResponse {
  id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  duration_minutes: number | null;
  sequence_order: number;
  is_required: boolean;
  passing_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface OrientationModuleCreate {
  title: string;
  description?: string | null;
  video_url?: string | null;
  duration_minutes?: number | null;
  sequence_order: number;
  is_required?: boolean;
  passing_score?: number | null;
}

export interface OrientationModuleUpdate {
  title?: string;
  description?: string | null;
  video_url?: string | null;
  duration_minutes?: number | null;
  sequence_order?: number;
  is_required?: boolean;
  passing_score?: number | null;
}

export interface OrientationModuleListParams {
  is_required?: boolean;
  sort_by?: ModuleSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface OrientationModuleListResponse {
  items: OrientationModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentProgressResponse {
  id: string;
  student_id: string;
  module_id: string;
  status: ProgressStatus;
  quiz_score: number | null;
  video_watch_percentage: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentProgressCreate {
  student_id: string;
  module_id: string;
  status?: ProgressStatus;
  quiz_score?: number | null;
  video_watch_percentage?: number;
}

export interface StudentProgressUpdate {
  status?: ProgressStatus;
  quiz_score?: number | null;
  video_watch_percentage?: number;
  completed_at?: string | null;
}

export interface StudentProgressListParams {
  student_id?: string;
  module_id?: string;
  status?: ProgressStatus;
  page?: number;
  page_size?: number;
}

export interface StudentProgressListResponse {
  items: StudentProgressResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_students: number;
  students_completed: number;
  students_in_progress: number;
  students_pending: number;
  documents_pending_review: number;
  documents_approved: number;
  documents_rejected: number;
  orientation_completion_rate: number;
}