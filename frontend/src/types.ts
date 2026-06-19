export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const ONBOARDING_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type OnboardingStatus = typeof ONBOARDING_STATUS_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'completed', 'dropped'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'diploma', 'id', 'proof_of_address', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const PROGRESS_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'skipped'] as const;
export type ProgressStatus = typeof PROGRESS_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  status: StudentStatus;
  onboarding_status: OnboardingStatus;
  onboarding_progress_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  email: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  date_of_birth?: string;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  status?: StudentStatus;
}
export interface ProfileResponse {
  id: string;
  student_id: string;
  phone_number: string;
  date_of_birth: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  bio: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  created_at: string;
  updated_at: string;
}
export interface ProfileUpdate {
  phone_number?: string;
  date_of_birth?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  bio?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface OnboardingStepResponse {
  id: string;
  title: string;
  description: string;
  order_index: number;
  required: boolean;
  created_at: string;
}
export interface OnboardingStepCreate {
  title: string;
  description?: string;
  order_index: number;
  required?: boolean;
}
export interface OnboardingStepUpdate {
  title?: string;
  description?: string;
  order_index?: number;
  required?: boolean;
}
export interface OnboardingProgressResponse {
  id: string;
  student_id: string;
  step_id: string;
  step_title: string;
  step_order_index: number;
  status: ProgressStatus;
  started_at: string;
  completed_at: string;
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
export interface OnboardingProgressUpdate {
  status: ProgressStatus;
  data?: Record<string, unknown>;
}
export interface CourseResponse {
  id: string;
  title: string;
  description: string;
  code: string;
  credits: number;
  status: CourseStatus;
  start_date: string;
  end_date: string;
  capacity: number;
  enrolled_count: number;
  available_seats: number;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  title: string;
  description?: string;
  code: string;
  credits?: number;
  status?: CourseStatus;
  start_date?: string;
  end_date?: string;
  capacity?: number;
}
export interface CourseUpdate {
  title?: string;
  description?: string;
  credits?: number;
  status?: CourseStatus;
  start_date?: string;
  end_date?: string;
  capacity?: number;
}
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  course_code: string;
  status: EnrollmentStatus;
  progress_percentage: number;
  grade: string;
  enrolled_at: string;
  completed_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
  course_id: string;
}
export interface EnrollmentUpdate {
  status?: EnrollmentStatus;
  progress_percentage?: number;
  grade?: string;
}
export interface DocumentResponse {
  id: string;
  student_id: string;
  student_name: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  file_type: string;
  verification_status: VerificationStatus;
  rejection_reason: string;
  verified_at: string;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  file_type?: string;
  s3_key: string;
}
export interface DocumentUpdate {
  verification_status?: VerificationStatus;
  rejection_reason?: string;
}
export interface DashboardStats {
  total_students: number;
  active_students: number;
  students_onboarding_complete: number;
  students_onboarding_in_progress: number;
  total_courses: number;
  published_courses: number;
  total_enrollments: number;
  pending_documents: number;
}
export interface StudentListParams {
  search?: string;
  status?: string;
  onboarding_status?: string;
  sort_by?: string;
  order?: string;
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
export interface CourseListParams {
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentListParams {
  student_id?: string;
  document_type?: string;
  verification_status?: string;
  sort_by?: string;
  order?: string;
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
export interface OnboardingStepsListResponse {
  items: OnboardingStepResponse[];
  total: number;
}
export interface OnboardingProgressListResponse {
  items: OnboardingProgressResponse[];
  total_steps: number;
  completed_steps: number;
  overall_progress_percentage: number;
}