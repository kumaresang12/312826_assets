export const STUDENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected', 'locked'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const SUBMISSION_STATUS_OPTIONS = ['draft', 'submitted', 'approved', 'rejected'] as const;
export type SubmissionStatus = typeof SUBMISSION_STATUS_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['full_time', 'part_time'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'non_binary', 'prefer_not_to_say', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const CITIZENSHIP_STATUS_OPTIONS = ['us_citizen', 'permanent_resident', 'international'] as const;
export type CitizenshipStatus = typeof CITIZENSHIP_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['government_id', 'visa', 'transcript', 'enrollment_proof', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  email: string;
  status: StudentStatus;
  email_verified: boolean;
  failed_login_attempts: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  email: string;
  password: string;
}
export interface StudentUpdate {
  email?: string;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  sort_by?: 'created_at' | 'email' | 'last_name';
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
  first_name: string;
  middle_name: string;
  last_name: string;
  preferred_name: string;
  date_of_birth: string;
  gender: Gender;
  pronouns: string;
  phone_number: string;
  degree_program: string;
  major: string;
  minor: string;
  expected_graduation: string;
  enrollment_status: EnrollmentStatus;
  is_transfer_student: boolean;
  is_first_generation: boolean;
  permanent_address: string;
  current_address: string;
  citizenship_status: CitizenshipStatus;
  visa_type: string;
  sevis_id: string;
  submission_status: SubmissionStatus;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  wizard_step: number;
  created_at: string;
  updated_at: string;
}
export interface ProfileCreate {
  student_id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  preferred_name?: string;
  date_of_birth: string;
  gender?: Gender;
  pronouns?: string;
  phone_number: string;
  degree_program?: string;
  major?: string;
  minor?: string;
  expected_graduation?: string;
  enrollment_status?: EnrollmentStatus;
  is_transfer_student?: boolean;
  is_first_generation?: boolean;
  permanent_address?: string;
  current_address?: string;
  citizenship_status?: CitizenshipStatus;
  visa_type?: string;
  sevis_id?: string;
}
export interface ProfileUpdate {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  preferred_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  pronouns?: string;
  phone_number?: string;
  degree_program?: string;
  major?: string;
  minor?: string;
  expected_graduation?: string;
  enrollment_status?: EnrollmentStatus;
  is_transfer_student?: boolean;
  is_first_generation?: boolean;
  permanent_address?: string;
  current_address?: string;
  citizenship_status?: CitizenshipStatus;
  visa_type?: string;
  sevis_id?: string;
}
export interface ProfileListParams {
  search?: string;
  submission_status?: SubmissionStatus;
  degree_program?: string;
  enrollment_status?: EnrollmentStatus;
  sort_by?: 'created_at' | 'submitted_at' | 'last_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProfileListResponse {
  items: ProfileResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EmergencyContactResponse {
  id: string;
  profile_id: string;
  contact_name: string;
  relationship: string;
  phone_number: string;
  email: string;
  address: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}
export interface EmergencyContactCreate {
  profile_id: string;
  contact_name: string;
  relationship: string;
  phone_number: string;
  email?: string;
  address?: string;
  is_primary?: boolean;
}
export interface EmergencyContactUpdate {
  contact_name?: string;
  relationship?: string;
  phone_number?: string;
  email?: string;
  address?: string;
  is_primary?: boolean;
}
export interface EmergencyContactListParams {
  profile_id?: string;
  page?: number;
  page_size?: number;
}
export interface EmergencyContactListResponse {
  items: EmergencyContactResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentResponse {
  id: string;
  profile_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  verification_status: VerificationStatus;
  rejection_reason: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  profile_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type?: string;
}
export interface DocumentListParams {
  profile_id?: string;
  document_type?: DocumentType;
  verification_status?: VerificationStatus;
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
  pending_registrations: number;
  verified_students: number;
  total_profiles: number;
  draft_profiles: number;
  submitted_profiles: number;
  approved_profiles: number;
  rejected_profiles: number;
  pending_documents: number;
}