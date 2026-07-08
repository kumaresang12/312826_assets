export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
}

export interface StudentRegistrationRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: Address;
  emergency_contact: EmergencyContact;
  terms_accepted: true;
  privacy_accepted: true;
}

export const SUBMISSION_STATUS_OPTIONS = ['draft', 'pending', 'under_review', 'approved', 'rejected', 'revision_requested'] as const;
export type SubmissionStatus = typeof SUBMISSION_STATUS_OPTIONS[number];

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: Address;
  emergency_contact: EmergencyContact;
  submission_status: SubmissionStatus;
  created_at: string;
  updated_at: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['government_id', 'proof_of_address', 'academic_transcript', 'emergency_contact_form', 'health_insurance_info', 'proof_of_enrollment'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export interface DocumentUploadRequest {
  file: File;
  document_type: DocumentType;
}

export const VIRUS_SCAN_STATUS_OPTIONS = ['pending', 'clean', 'infected', 'error'] as const;
export type VirusScanStatus = typeof VIRUS_SCAN_STATUS_OPTIONS[number];

export interface DocumentResponse {
  id: string;
  submission_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  virus_scan_status: VirusScanStatus;
  uploaded_at: string;
}

export const REQUIRED_DOCUMENT_TYPE_OPTIONS = ['government_id', 'proof_of_address', 'academic_transcript', 'emergency_contact_form'] as const;
export type RequiredDocumentType = typeof REQUIRED_DOCUMENT_TYPE_OPTIONS[number];

export const OPTIONAL_DOCUMENT_TYPE_OPTIONS = ['health_insurance_info', 'proof_of_enrollment'] as const;
export type OptionalDocumentType = typeof OPTIONAL_DOCUMENT_TYPE_OPTIONS[number];

export const CHECKLIST_STATUS_OPTIONS = ['missing', 'pending_scan', 'clean', 'infected', 'error'] as const;
export type ChecklistStatus = typeof CHECKLIST_STATUS_OPTIONS[number];

export interface RequiredDocumentItem {
  document_type: RequiredDocumentType;
  uploaded: boolean;
  status: ChecklistStatus;
}

export interface OptionalDocumentItem {
  document_type: OptionalDocumentType;
  uploaded: boolean;
  status: ChecklistStatus;
}

export interface ChecklistResponse {
  student_id: string;
  completion_percentage: number;
  required_documents: RequiredDocumentItem[];
  optional_documents: OptionalDocumentItem[];
}

export const STATUS_OPTIONS = ['pending', 'under_review', 'approved', 'rejected', 'revision_requested'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface SubmissionResponse {
  id: string;
  student_id: string;
  submission_date: string;
  status: Status;
  notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export const ROLE_OPTIONS = ['reviewer', 'admin', 'super_admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: Role;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  admin_user: AdminUser;
}

export interface SubmissionListItem {
  id: string;
  student_name: string;
  student_email: string;
  submission_date: string;
  status: Status;
  documents_count: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

export interface Pagination {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface SubmissionsListResponse {
  submissions: SubmissionListItem[];
  pagination: Pagination;
}

export interface SubmissionDetailResponse {
  id: string;
  student: StudentResponse;
  submission_date: string;
  status: Status;
  notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  documents: DocumentResponse[];
}

export const REVIEW_STATUS_OPTIONS = ['approved', 'rejected', 'revision_requested'] as const;
export type ReviewStatus = typeof REVIEW_STATUS_OPTIONS[number];

export interface ReviewSubmissionRequest {
  status: ReviewStatus;
  notes?: string;
}

export interface RecentSubmission {
  date: string;
  count: number;
}

export interface DashboardStatsResponse {
  total_submissions: number;
  pending_review: number;
  approved_count: number;
  rejected_count: number;
  average_processing_days?: number;
  recent_submissions: RecentSubmission[];
}

export interface SubmissionsListParams {
  status?: Status;
  date_from?: string;
  date_to?: string;
  search?: string;
  sort_by?: 'submission_date' | 'last_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}