export const STUDENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'rejected'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const GRADE_LEVEL_OPTIONS = [9, 10, 11, 12] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];

export const RELATIONSHIP_OPTIONS = ['mother', 'father', 'guardian', 'grandparent', 'other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['birth_certificate', 'immunization_record', 'proof_of_residence', 'transcript', 'photo_id'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];

export const CHECKLIST_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type ChecklistStatus = typeof CHECKLIST_STATUS_OPTIONS[number];

export interface Student {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  grade_level: number;
  phone_number: string | null;
  address: string | null;
  status: StudentStatus;
  onboarding_progress: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  grade_level: number;
  phone_number?: string | null;
  address?: string | null;
  notes?: string | null;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  date_of_birth?: string;
  grade_level?: number;
  phone_number?: string | null;
  address?: string | null;
  status?: StudentStatus;
  notes?: string | null;
}

export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  grade_level?: number;
  sort_by?: 'last_name' | 'created_at' | 'grade_level';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Guardian {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  email: string;
  phone_number: string;
  is_primary: boolean;
  is_emergency_contact: boolean;
  created_at: string;
  updated_at: string;
}

export interface GuardianCreate {
  student_id: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  email: string;
  phone_number: string;
  is_primary?: boolean;
  is_emergency_contact?: boolean;
}

export interface GuardianUpdate {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  email?: string;
  phone_number?: string;
  is_primary?: boolean;
  is_emergency_contact?: boolean;
}

export interface GuardianListParams {
  search?: string;
  student_id?: string;
  page?: number;
  page_size?: number;
}

export interface GuardianListResponse {
  items: Guardian[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Document {
  id: string;
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  verification_status: VerificationStatus;
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentCreate {
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
}

export interface DocumentUpdate {
  verification_status?: VerificationStatus;
  rejection_reason?: string | null;
  verified_by?: string | null;
}

export interface DocumentListParams {
  student_id?: string;
  document_type?: DocumentType;
  verification_status?: VerificationStatus;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ChecklistItem {
  id: string;
  student_id: string;
  task_name: string;
  description: string | null;
  status: ChecklistStatus;
  due_date: string | null;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItemCreate {
  student_id: string;
  task_name: string;
  description?: string | null;
  due_date?: string | null;
  sort_order?: number;
}

export interface ChecklistItemUpdate {
  task_name?: string;
  description?: string | null;
  status?: ChecklistStatus;
  due_date?: string | null;
  sort_order?: number;
}

export interface ChecklistItemListParams {
  student_id: string;
  status?: ChecklistStatus;
  page?: number;
  page_size?: number;
}

export interface ChecklistItemListResponse {
  items: ChecklistItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_students: number;
  pending_students: number;
  in_progress_students: number;
  completed_students: number;
  pending_documents: number;
  documents_awaiting_verification: number;
  average_completion_rate: number;
}