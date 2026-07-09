export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface StudentRequest {
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  enrollment_term: string;
  program?: string;
  student_id_number?: string;
}

export const STUDENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export interface StudentResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  enrollment_term: string;
  program: string;
  student_id_number: string;
  status: StudentStatus;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  enrollment_term?: string;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const CHECKLIST_CATEGORY_OPTIONS = ['registration', 'documents', 'academic', 'housing', 'financial'] as const;
export type ChecklistCategory = typeof CHECKLIST_CATEGORY_OPTIONS[number];

export const CHECKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type ChecklistStatus = typeof CHECKLIST_STATUS_OPTIONS[number];

export interface ChecklistItemResponse {
  id: string;
  student_id: string;
  title: string;
  description: string;
  category: ChecklistCategory;
  status: ChecklistStatus;
  required: boolean;
  order_index: number;
  notes: string;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItemUpdateRequest {
  status: ChecklistStatus;
  notes?: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_document', 'photo', 'immunization', 'financial', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['uploaded', 'pending_review', 'approved', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface DocumentRequest {
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size?: number;
  description?: string;
}

export interface DocumentResponse {
  id: string;
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size: number;
  description: string;
  status: DocumentStatus;
  review_notes: string;
  uploaded_at: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentUpdateRequest {
  status?: DocumentStatus;
  review_notes?: string;
}

export interface DocumentListParams {
  student_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const SYSTEM_TYPE_OPTIONS = ['sis', 'lms', 'email', 'library', 'housing', 'finance'] as const;
export type SystemType = typeof SYSTEM_TYPE_OPTIONS[number];

export const INTEGRATION_STATUS_OPTIONS = ['active', 'inactive', 'error', 'maintenance'] as const;
export type IntegrationStatus = typeof INTEGRATION_STATUS_OPTIONS[number];

export interface IntegrationRequest {
  name: string;
  system_type: SystemType;
  endpoint_url: string;
  api_key?: string;
  configuration?: Record<string, unknown>;
  enabled?: boolean;
}

export interface IntegrationResponse {
  id: string;
  name: string;
  system_type: SystemType;
  endpoint_url: string;
  configuration: Record<string, unknown>;
  enabled: boolean;
  status: IntegrationStatus;
  last_sync_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface IntegrationListParams {
  system_type?: SystemType;
  status?: IntegrationStatus;
}

export interface SyncRequest {
  student_id?: string;
}

export interface SyncResponse {
  message: string;
  sync_id: string;
}

export interface DashboardStats {
  total_students: number;
  pending_students: number;
  completed_students: number;
  pending_documents: number;
  active_integrations: number;
  recent_registrations: number;
}

export interface HealthResponse {
  status: string;
}