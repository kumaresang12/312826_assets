export const STATUS_OPTIONS = ['pending', 'active', 'suspended', 'graduated'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PROFILE_STATUS_OPTIONS = ['incomplete', 'complete', 'verified'] as const;
export type ProfileStatus = typeof PROFILE_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const EDUCATION_OPTIONS = ['high_school', 'bachelors', 'masters', 'doctorate', 'other'] as const;
export type Education = typeof EDUCATION_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['identity', 'academic', 'address_proof', 'photo'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'processing', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const VERIFICATION_ACTION_OPTIONS = ['verified', 'rejected'] as const;
export type VerificationAction = typeof VERIFICATION_ACTION_OPTIONS[number];
export const MIME_TYPE_OPTIONS = ['application/pdf', 'image/jpeg', 'image/png', 'image/tiff'] as const;
export type MimeType = typeof MIME_TYPE_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_id: string;
  email: string;
  full_name: string;
  date_of_birth: string | null;
  phone_number: string | null;
  nationality: string | null;
  status: Status;
  profile_status: ProfileStatus;
  profile_completion_percent: number;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  email: string;
  password: string;
  full_name: string;
  date_of_birth?: string | null;
  phone_number?: string | null;
  nationality?: string | null;
}
export interface StudentUpdate {
  full_name?: string;
  date_of_birth?: string | null;
  phone_number?: string | null;
  nationality?: string | null;
  status?: Status;
}
export interface StudentListParams {
  search?: string;
  status?: Status;
  profile_status?: ProfileStatus;
  sort_by?: 'created_at' | 'full_name' | 'student_id';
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
export interface ProfileResponse {
  id: string;
  student_id: string;
  gender: Gender | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state_province: string | null;
  postal_code: string | null;
  country: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  highest_education: Education | null;
  institution_name: string | null;
  graduation_year: number | null;
  completion_percent: number;
  created_at: string;
  updated_at: string;
}
export interface ProfileUpdate {
  gender?: Gender | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state_province?: string | null;
  postal_code?: string | null;
  country?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  highest_education?: Education | null;
  institution_name?: string | null;
  graduation_year?: number | null;
}
export interface DocumentResponse {
  id: string;
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  mime_type: string;
  verification_status: VerificationStatus;
  rejection_reason: string | null;
  reviewer_notes: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
  mime_type?: MimeType;
}
export interface DocumentUpdate {
  document_type?: DocumentType;
  file_name?: string;
  notes?: string | null;
}
export interface DocumentVerification {
  verification_status: VerificationAction;
  rejection_reason?: string | null;
  reviewer_notes?: string | null;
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
export interface DashboardStats {
  total_students: number;
  pending_students: number;
  active_students: number;
  total_documents: number;
  pending_documents: number;
  verified_documents: number;
  rejected_documents: number;
  average_profile_completion: number;
}