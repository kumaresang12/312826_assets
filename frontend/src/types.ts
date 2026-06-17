export const STUDENT_STATUS_OPTIONS = ['pending', 'active', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const EXAM_STATUS_OPTIONS = ['draft', 'published', 'completed', 'cancelled'] as const;
export type ExamStatus = typeof EXAM_STATUS_OPTIONS[number];
export const REGISTRATION_STATUS_OPTIONS = ['pending', 'confirmed', 'cancelled', 'completed'] as const;
export type RegistrationStatus = typeof REGISTRATION_STATUS_OPTIONS[number];
export const RESULT_STATUS_OPTIONS = ['pending', 'published'] as const;
export type ResultStatus = typeof RESULT_STATUS_OPTIONS[number];
export const GRADE_OPTIONS = ['A', 'B', 'C', 'D', 'F'] as const;
export type Grade = typeof GRADE_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  email: string;
  full_name: string;
  phone: string | null;
  program: string;
  department: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}
export interface StudentCreateRequest {
  email: string;
  full_name: string;
  phone?: string;
  program: string;
  department?: string;
}
export interface StudentUpdateRequest {
  full_name?: string;
  phone?: string;
  program?: string;
  department?: string;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  status?: string;
  program?: string;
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
export interface ExamResponse {
  id: string;
  title: string;
  exam_code: string;
  description: string | null;
  exam_date: string;
  duration_minutes: number;
  max_score: number;
  passing_score: number | null;
  location: string | null;
  eligible_programs: string[];
  status: ExamStatus;
  registered_count: number;
  created_at: string;
  updated_at: string;
}
export interface ExamCreateRequest {
  title: string;
  exam_code: string;
  description?: string;
  exam_date: string;
  duration_minutes: number;
  max_score: number;
  passing_score?: number;
  location?: string;
  eligible_programs?: string[];
}
export interface ExamUpdateRequest {
  title?: string;
  description?: string;
  exam_date?: string;
  duration_minutes?: number;
  max_score?: number;
  passing_score?: number;
  location?: string;
  eligible_programs?: string[];
  status?: ExamStatus;
}
export interface ExamListParams {
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ExamListResponse {
  items: ExamResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RegistrationResponse {
  id: string;
  student_id: string;
  exam_id: string;
  student_name: string;
  student_number: string;
  exam_title: string;
  exam_code: string;
  exam_date: string;
  status: RegistrationStatus;
  notes: string | null;
  registration_date: string;
  created_at: string;
  updated_at: string;
}
export interface RegistrationCreateRequest {
  student_id: string;
  exam_id: string;
  notes?: string;
}
export interface RegistrationUpdateRequest {
  status?: RegistrationStatus;
  notes?: string;
}
export interface RegistrationListParams {
  student_id?: string;
  exam_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface RegistrationListResponse {
  items: RegistrationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ResultResponse {
  id: string;
  student_id: string;
  exam_id: string;
  student_name: string;
  student_number: string;
  exam_title: string;
  exam_code: string;
  score: number;
  max_score: number;
  percentage: number;
  grade: Grade;
  passed: boolean;
  remarks: string | null;
  status: ResultStatus;
  created_at: string;
  updated_at: string;
}
export interface ResultCreateRequest {
  student_id: string;
  exam_id: string;
  score: number;
  remarks?: string;
}
export interface ResultUpdateRequest {
  score?: number;
  grade?: Grade;
  remarks?: string;
  status?: ResultStatus;
}
export interface ResultListParams {
  student_id?: string;
  exam_id?: string;
  status?: string;
  grade?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ResultListResponse {
  items: ResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_students: number;
  active_students: number;
  total_exams: number;
  upcoming_exams: number;
  total_registrations: number;
  pending_results: number;
  recent_exams: ExamResponse[];
  recent_registrations: RegistrationResponse[];
}