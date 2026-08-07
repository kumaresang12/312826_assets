export const UPLOAD_BATCH_STATUS_OPTIONS = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] as const;
export type UploadBatchStatus = typeof UPLOAD_BATCH_STATUS_OPTIONS[number];
export const STUDENT_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED', 'EXPORTED'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const VALIDATION_RULE_CODE_OPTIONS = ['REQ_FIELD_CHECK', 'EMAIL_FORMAT', 'DUPLICATE_STUDENT_ID', 'DUPLICATE_EMAIL', 'AGE_REQUIREMENT', 'CITIZENSHIP_RESTRICTION', 'GPA_THRESHOLD', 'ENROLLMENT_CAPACITY'] as const;
export type ValidationRuleCode = typeof VALIDATION_RULE_CODE_OPTIONS[number];
export const VALIDATION_CHECKPOINT_OPTIONS = ['DATA_QUALITY', 'ELIGIBILITY'] as const;
export type ValidationCheckpoint = typeof VALIDATION_CHECKPOINT_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['FAILED', 'PASSED', 'OVERRIDDEN'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface UploadBatchResponse {
  id: string;
  filename: string;
  status: UploadBatchStatus;
  total_records: number;
  valid_records: number;
  invalid_records: number;
  uploaded_by: string;
  error_summary: string | null;
  created_at: string;
  updated_at: string;
}
export interface UploadBatchListResponse {
  items: UploadBatchResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UploadBatchListParams {
  status?: UploadBatchStatus;
  uploaded_by?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}
export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  phone: string | null;
  citizenship_status: string;
  status: StudentStatus;
  program_id: string;
  program_name: string;
  enrollment_term_id: string;
  enrollment_term_name: string;
  upload_batch_id: string;
  validation_error_count: number;
  created_at: string;
  updated_at: string;
}
export interface StudentDetailResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  phone: string | null;
  citizenship_status: string;
  status: StudentStatus;
  program_id: string;
  program_name: string;
  program_code: string;
  enrollment_term_id: string;
  enrollment_term_name: string;
  upload_batch_id: string;
  upload_batch_filename: string;
  validations: ValidationResponse[];
  approval_notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentListParams {
  status?: StudentStatus;
  program_id?: string;
  enrollment_term_id?: string;
  search?: string;
  has_validation_errors?: boolean;
  page?: number;
  page_size?: number;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  date_of_birth?: string;
  phone?: string | null;
  citizenship_status?: string;
  program_id?: string;
  enrollment_term_id?: string;
}
export interface ApprovalRequest {
  approved_by: string;
  notes?: string | null;
}
export interface RejectionRequest {
  rejected_by: string;
  reason: string;
}
export interface ValidationResponse {
  id: string;
  student_id: string;
  rule_code: ValidationRuleCode;
  checkpoint: ValidationCheckpoint;
  status: ValidationStatus;
  error_message: string | null;
  field_name: string | null;
  expected_value: string | null;
  actual_value: string | null;
  is_overridable: boolean;
  overridden_by: string | null;
  override_reason: string | null;
  overridden_at: string | null;
  created_at: string;
}
export interface ValidationListResponse {
  items: ValidationResponse[];
  total_errors: number;
  overridable_count: number;
}
export interface ValidationOverrideRequest {
  overridden_by: string;
  reason: string;
}
export interface ProgramResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  min_age: number | null;
  max_age: number | null;
  min_gpa: number | null;
  capacity: number | null;
  current_enrollment: number;
  allowed_citizenship_statuses: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProgramListResponse {
  items: ProgramResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProgramListParams {
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface ProgramCreateRequest {
  code: string;
  name: string;
  description?: string | null;
  min_age?: number | null;
  max_age?: number | null;
  min_gpa?: number | null;
  capacity?: number | null;
  allowed_citizenship_statuses?: string | null;
  is_active?: boolean;
}
export interface ProgramUpdateRequest {
  name?: string;
  description?: string | null;
  min_age?: number | null;
  max_age?: number | null;
  min_gpa?: number | null;
  capacity?: number | null;
  allowed_citizenship_statuses?: string | null;
  is_active?: boolean;
}
export interface EnrollmentTermResponse {
  id: string;
  code: string;
  name: string;
  start_date: string;
  end_date: string;
  registration_deadline: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentTermListResponse {
  items: EnrollmentTermResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnrollmentTermListParams {
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface EnrollmentTermCreateRequest {
  code: string;
  name: string;
  start_date: string;
  end_date: string;
  registration_deadline: string;
  is_active?: boolean;
}
export interface EnrollmentTermUpdateRequest {
  name?: string;
  start_date?: string;
  end_date?: string;
  registration_deadline?: string;
  is_active?: boolean;
}
export interface DashboardStatsResponse {
  total_students: number;
  pending_review: number;
  approved_today: number;
  rejected_today: number;
  exported_today: number;
  uploads_this_week: number;
  validation_errors_pending: number;
}
export interface RecentUploadsResponse {
  items: UploadBatchResponse[];
}
export interface PendingReviewsResponse {
  items: StudentResponse[];
}