export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const STUDENT_ROLE_OPTIONS = ['student', 'admin'] as const;
export type StudentRole = typeof STUDENT_ROLE_OPTIONS[number];
export const EXAM_STATUS_OPTIONS = ['draft', 'published', 'completed', 'cancelled'] as const;
export type ExamStatus = typeof EXAM_STATUS_OPTIONS[number];
export const REGISTRATION_STATUS_OPTIONS = ['pending', 'confirmed', 'cancelled'] as const;
export type RegistrationStatus = typeof REGISTRATION_STATUS_OPTIONS[number];
export const RESULT_STATUS_OPTIONS = ['pending', 'published'] as const;
export type ResultStatus = typeof RESULT_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface StudentRegistrationRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
  program?: string;
  department?: string;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  program?: string;
  department?: string;
  status?: StudentStatus;
}
export interface StudentResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  program: string | null;
  department: string | null;
  status: StudentStatus;
  role: StudentRole;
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
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: StudentResponse;
}
export interface ExamCreateRequest {
  name: string;
  code: string;
  description?: string;
  exam_date: string;
  duration_minutes: number;
  location?: string;
  max_score: number;
  passing_score: number;
  registration_deadline?: string;
  status?: ExamStatus;
}
export interface ExamUpdateRequest {
  name?: string;
  description?: string;
  exam_date?: string;
  duration_minutes?: number;
  location?: string;
  max_score?: number;
  passing_score?: number;
  registration_deadline?: string;
  status?: ExamStatus;
}
export interface ExamResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  exam_date: string;
  duration_minutes: number;
  location: string | null;
  max_score: number;
  passing_score: number;
  registration_deadline: string | null;
  status: ExamStatus;
  registered_count: number;
  created_at: string;
  updated_at: string;
}
export interface ExamListResponse {
  items: ExamResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExamListParams {
  search?: string;
  status?: ExamStatus;
  sort_by?: 'name' | 'exam_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RegistrationCreateRequest {
  student_id: string;
  exam_id: string;
}
export interface RegistrationUpdateRequest {
  status?: RegistrationStatus;
}
export interface RegistrationResponse {
  id: string;
  student_id: string;
  exam_id: string;
  student_name: string;
  student_email: string;
  exam_name: string;
  exam_code: string;
  exam_date: string;
  status: RegistrationStatus;
  registered_at: string;
  updated_at: string;
}
export interface RegistrationListResponse {
  items: RegistrationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RegistrationListParams {
  student_id?: string;
  exam_id?: string;
  status?: RegistrationStatus;
  sort_by?: 'registered_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ResultCreateRequest {
  student_id: string;
  exam_id: string;
  score: number;
  remarks?: string;
}
export interface ResultUpdateRequest {
  score?: number;
  remarks?: string;
}
export interface ResultResponse {
  id: string;
  student_id: string;
  exam_id: string;
  student_name: string;
  student_email: string;
  exam_name: string;
  exam_code: string;
  score: number;
  max_score: number;
  passing_score: number;
  passed: boolean;
  percentage: number;
  remarks: string | null;
  status: ResultStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ResultListResponse {
  items: ResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ResultListParams {
  student_id?: string;
  exam_id?: string;
  status?: ResultStatus;
  passed?: boolean;
  sort_by?: 'score' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_students: number;
  active_students: number;
  total_exams: number;
  upcoming_exams: number;
  total_registrations: number;
  pending_results: number;
  pass_rate: number;
}