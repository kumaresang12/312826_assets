export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface RegisterRequest {
  email: string;
  password: string;
  confirm_password: string;
  terms_accepted: boolean;
}
export const STUDENT_STATUS_OPTIONS = ['pending', 'verified', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export interface RegisterResponse {
  id: string;
  email: string;
  status: StudentStatus;
  message: string;
  created_at: string;
}
export interface VerifyResponse {
  message: string;
  email: string;
  verified_at: string;
}
export interface ResendVerificationRequest {
  email: string;
}
export interface ResendVerificationResponse {
  message: string;
  email: string;
}
export interface StudentResponse {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  date_of_birth: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
  verified_at: string | null;
}
export interface UpdateStudentRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  date_of_birth?: string;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  sort_by?: 'email' | 'created_at' | 'first_name' | 'last_name';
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
export const DEGREE_TYPE_OPTIONS = ['bachelor', 'master', 'doctorate', 'certificate'] as const;
export type DegreeType = typeof DEGREE_TYPE_OPTIONS[number];
export interface ProgramResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  department: string;
  degree_type: DegreeType;
  duration_months: number;
  credits_required: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateProgramRequest {
  name: string;
  code: string;
  description?: string;
  department: string;
  degree_type: DegreeType;
  duration_months: number;
  credits_required: number;
  is_active?: boolean;
}
export interface UpdateProgramRequest {
  name?: string;
  description?: string;
  department?: string;
  degree_type?: DegreeType;
  duration_months?: number;
  credits_required?: number;
  is_active?: boolean;
}
export interface ProgramListParams {
  search?: string;
  department?: string;
  degree_type?: DegreeType;
  page?: number;
  page_size?: number;
}
export interface ProgramListResponse {
  items: ProgramResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export const ENROLLMENT_STATUS_OPTIONS = ['pending', 'active', 'completed', 'withdrawn'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  program_id: string;
  student_email: string;
  program_name: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  started_at: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface CreateEnrollmentRequest {
  student_id: string;
  program_id: string;
  notes?: string;
}
export interface UpdateEnrollmentRequest {
  status?: EnrollmentStatus;
  started_at?: string;
  completed_at?: string;
  notes?: string;
}
export interface EnrollmentListParams {
  student_id?: string;
  program_id?: string;
  status?: EnrollmentStatus;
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