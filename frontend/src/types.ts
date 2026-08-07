export const APPLICATION_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'VALIDATING', 'PENDING_REVIEW', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const QUALIFICATION_OPTIONS = ['HIGH_SCHOOL', 'ASSOCIATE', 'BACHELOR', 'MASTER', 'DOCTORAL'] as const;
export type Qualification = typeof QUALIFICATION_OPTIONS[number];
export const GUARDIAN_RELATIONSHIP_OPTIONS = ['PARENT', 'GUARDIAN', 'SPOUSE', 'SIBLING', 'OTHER'] as const;
export type GuardianRelationship = typeof GUARDIAN_RELATIONSHIP_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['SELF_PAY', 'SPONSOR', 'SCHOLARSHIP', 'LOAN'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PROGRAM_LEVEL_OPTIONS = ['UNDERGRADUATE', 'GRADUATE', 'DOCTORAL', 'CERTIFICATE'] as const;
export type ProgramLevel = typeof PROGRAM_LEVEL_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['TRANSCRIPT', 'PASSPORT', 'NATIONAL_ID', 'FINANCIAL', 'OTHER'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const SCAN_STATUS_OPTIONS = ['PENDING', 'CLEAN', 'INFECTED', 'ERROR'] as const;
export type ScanStatus = typeof SCAN_STATUS_OPTIONS[number];
export const REVIEW_ACTION_OPTIONS = ['APPROVE', 'REJECT', 'REQUEST_CHANGES'] as const;
export type ReviewAction = typeof REVIEW_ACTION_OPTIONS[number];
export interface ApplicationCreateRequest {
  first_name: string;
  middle_name?: string;
  last_name: string;
  email: string;
  phone: string;
  alternate_phone?: string;
  date_of_birth: string;
  gender: Gender;
  nationality: string;
  national_id?: string;
  current_address?: string;
  permanent_address?: string;
  program_id: string;
  intake_term: string;
  is_transfer_student?: boolean;
  previous_institution?: string;
  highest_qualification?: Qualification;
  guardian_name?: string;
  guardian_relationship?: GuardianRelationship;
  guardian_phone?: string;
  guardian_email?: string;
  payment_method?: PaymentMethod;
  sponsor_name?: string;
}
export interface ApplicationUpdateRequest {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  phone?: string;
  alternate_phone?: string;
  current_address?: string;
  permanent_address?: string;
  program_id?: string;
  intake_term?: string;
  is_transfer_student?: boolean;
  previous_institution?: string;
  highest_qualification?: Qualification;
  guardian_name?: string;
  guardian_relationship?: GuardianRelationship;
  guardian_phone?: string;
  guardian_email?: string;
  payment_method?: PaymentMethod;
  sponsor_name?: string;
}
export interface ApplicationResponse {
  id: string;
  application_number: string;
  status: ApplicationStatus;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string;
  phone: string;
  alternate_phone: string | null;
  date_of_birth: string;
  gender: Gender;
  nationality: string;
  national_id: string | null;
  current_address: string | null;
  permanent_address: string | null;
  program_id: string;
  program_name: string;
  intake_term: string;
  is_transfer_student: boolean;
  previous_institution: string | null;
  highest_qualification: Qualification | null;
  guardian_name: string | null;
  guardian_relationship: GuardianRelationship | null;
  guardian_phone: string | null;
  guardian_email: string | null;
  payment_method: PaymentMethod | null;
  sponsor_name: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListResponse {
  id: string;
  application_number: string;
  status: ApplicationStatus;
  first_name: string;
  last_name: string;
  email: string;
  program_name: string;
  intake_term: string;
  created_at: string;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  program_id?: string;
  intake_term?: string;
  search?: string;
  sort_by?: 'created_at' | 'updated_at' | 'applicant_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ReviewActionRequest {
  action: ReviewAction;
  notes?: string;
}
export interface ProgramCreateRequest {
  code: string;
  name: string;
  description?: string;
  level: ProgramLevel;
  duration_months: number;
  tuition_fee?: number;
  is_active?: boolean;
}
export interface ProgramUpdateRequest {
  name?: string;
  description?: string;
  level?: ProgramLevel;
  duration_months?: number;
  tuition_fee?: number;
  is_active?: boolean;
}
export interface ProgramResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  level: ProgramLevel;
  duration_months: number;
  tuition_fee: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProgramListParams {
  search?: string;
  level?: ProgramLevel;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface DocumentCreateRequest {
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_content_base64: string;
  description?: string;
}
export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  scan_status: ScanStatus;
  description: string | null;
  uploaded_at: string;
}
export interface DocumentListParams {
  application_id: string;
  document_type?: DocumentType;
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_applications: number;
  draft_count: number;
  submitted_count: number;
  pending_review_count: number;
  approved_count: number;
  rejected_count: number;
  applications_this_week: number;
  applications_this_month: number;
}