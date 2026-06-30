export const GENDER_OPTIONS = ['male', 'female', 'non_binary', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const GRADE_LEVEL_OPTIONS = ['grade_9', 'grade_10', 'grade_11', 'grade_12', 'undergraduate', 'graduate', 'other'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];
export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];
export const REGISTRATION_STATUS_OPTIONS = ['pending_verification', 'in_progress', 'submitted', 'pushed_to_admissions', 'failed'] as const;
export type RegistrationStatus = typeof REGISTRATION_STATUS_OPTIONS[number];
export const PUSH_STATUS_OPTIONS = ['pending', 'success', 'failed'] as const;
export type PushStatus = typeof PUSH_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface InitiateRegistrationRequest {
  email: string;
  captcha_token: string;
}
export interface VerifyEmailRequest {
  session_id: string;
  token?: string;
  code?: string;
}
export interface PersonalInfoRequest {
  first_name: string;
  middle_name?: string;
  last_name: string;
  preferred_name?: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  alternative_phone?: string;
  street_address: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
}
export interface EducationRequest {
  school_name: string;
  grade_level: GradeLevel;
  expected_graduation_year: number;
  country_of_education: string;
  board_curriculum?: string;
  gpa?: string;
}
export interface ProgramInterestRequest {
  program_ids: string[];
  intended_start_semester?: Semester;
  intended_start_year?: number;
}
export interface RegistrationSessionResponse {
  id: string;
  email: string;
  email_verified: boolean;
  current_step: number;
  personal_info?: PersonalInfoRequest;
  education?: EducationRequest;
  program_interest?: ProgramInterestRequest;
  expires_at: string;
  created_at: string;
}
export interface StudentResponse {
  id: string;
  registration_number: string;
  email: string;
  full_name: string;
  registration_status: RegistrationStatus;
  created_at: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentDetailResponse {
  id: string;
  registration_number: string;
  email: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  preferred_name?: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  alternative_phone?: string;
  street_address: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  school_name: string;
  grade_level: string;
  expected_graduation_year: number;
  country_of_education: string;
  board_curriculum?: string;
  gpa?: string;
  program_interests: ProgramResponse[];
  intended_start_semester?: string;
  intended_start_year?: number;
  registration_status: RegistrationStatus;
  admissions_push_status?: PushStatus;
  admissions_push_attempts?: number;
  last_push_error?: string;
  created_at: string;
  updated_at: string;
}
export interface ProgramResponse {
  id: string;
  name: string;
  code: string;
  description?: string;
  department: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProgramCreateRequest {
  name: string;
  code: string;
  description?: string;
  department: string;
  is_active?: boolean;
}
export interface ProgramUpdateRequest {
  name?: string;
  code?: string;
  description?: string;
  department?: string;
  is_active?: boolean;
}
export interface DashboardStatsResponse {
  total_registrations: number;
  registrations_today: number;
  registrations_this_week: number;
  registrations_this_month: number;
  pending_verification_count: number;
  email_verification_rate: number;
  submission_success_rate: number;
  admissions_push_success_rate: number;
  failed_submissions_count: number;
  registrations_by_program: ProgramStatItem[];
  registrations_by_country: CountryStatItem[];
}
export interface ProgramStatItem {
  program_id: string;
  program_name: string;
  count: number;
}
export interface CountryStatItem {
  country: string;
  count: number;
}
export interface AdmissionsPushResponse {
  student_id: string;
  push_status: PushStatus;
  attempt_count: number;
  message: string;
}
export interface FailedSubmissionListResponse {
  items: FailedSubmissionItem[];
  total: number;
  page: number;
  page_size: number;
}
export interface FailedSubmissionItem {
  student_id: string;
  registration_number: string;
  email: string;
  full_name: string;
  attempt_count: number;
  last_error: string;
  last_attempt_at: string;
}
export interface StudentListParams {
  search?: string;
  registration_status?: RegistrationStatus;
  program_id?: string;
  country?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'full_name' | 'email';
  order?: 'asc' | 'desc';
}
export interface ProgramListParams {
  search?: string;
  is_active?: boolean;
}
export interface DashboardStatsParams {
  date_from?: string;
  date_to?: string;
}
export interface FailedSubmissionParams {
  page?: number;
  page_size?: number;
}
export interface ExportParams {
  registration_status?: RegistrationStatus;
  program_id?: string;
  date_from?: string;
  date_to?: string;
}