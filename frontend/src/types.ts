export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface StudentCreateRequest {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  date_of_birth: string;
  address?: string;
  program: string;
  expected_start_date: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  program?: string;
  expected_start_date?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];

export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  program: string;
  expected_start_date: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  profile_picture_url: string | null;
  verification_status: VerificationStatus;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  status?: VerificationStatus;
  program?: string;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentUpdateRequest {
  type?: DocumentType;
  description?: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'diploma', 'id_document', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const VIRUS_SCAN_STATUS_OPTIONS = ['pending', 'clean', 'infected'] as const;
export type VirusScanStatus = typeof VIRUS_SCAN_STATUS_OPTIONS[number];

export interface DocumentResponse {
  id: string;
  student_id: string;
  filename: string;
  type: DocumentType;
  description: string | null;
  file_size: number;
  mime_type: string;
  file_url: string;
  status: DocumentStatus;
  rejection_reason: string | null;
  resubmission_count: number;
  virus_scan_status: VirusScanStatus;
  ocr_text: string | null;
  uploaded_at: string;
  verified_at: string | null;
}

export interface DocumentListParams {
  student_id?: string;
  type?: DocumentType;
  status?: DocumentStatus;
  sort_by?: 'name' | 'type' | 'uploaded_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const REQUEST_TYPE_OPTIONS = ['document_verification', 'profile_verification'] as const;
export type RequestType = typeof REQUEST_TYPE_OPTIONS[number];

export const VERIFICATION_REQUEST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type VerificationRequestStatus = typeof VERIFICATION_REQUEST_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'normal', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface VerificationRequestResponse {
  id: string;
  student_id: string;
  request_type: RequestType;
  status: VerificationRequestStatus;
  priority: Priority;
  notes: string | null;
  assigned_to: string | null;
  estimated_completion: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface VerificationRequestListParams {
  student_id?: string;
  status?: VerificationRequestStatus;
  sort_by?: 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface VerificationRequestListResponse {
  verification_requests: VerificationRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface UploadProfilePictureResponse {
  profile_picture_url: string;
}

export interface UploadDocumentsResponse {
  documents: DocumentResponse[];
}

export interface RejectDocumentRequest {
  rejection_reason: string;
}

export interface HealthResponse {
  status: string;
}