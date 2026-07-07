export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LoginResponse {
  user: UserResponse;
  token: string;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'STUDENT' | 'FACULTY' | 'ADMIN';
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: 'STUDENT' | 'FACULTY' | 'ADMIN';
  password: string;
}

export interface UserListResponse {
  users: UserResponse[];
  pagination: PaginationResponse;
}

export interface CohortResponse {
  id: string;
  name: string;
  description: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  enrollment_start: string;
  enrollment_end: string;
  capacity: number;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateCohortRequest {
  name: string;
  description: string;
  enrollment_start: string;
  enrollment_end: string;
  capacity: number;
}

export interface UpdateCohortRequest {
  name?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  enrollment_start?: string;
  enrollment_end?: string;
  capacity?: number;
}

export interface CohortListResponse {
  cohorts: CohortResponse[];
  pagination: PaginationResponse;
}

export interface CourseResponse {
  id: string;
  code: string;
  title: string;
  description: string;
  instructor: string;
  capacity: number;
  credits: number;
  prerequisites: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateCourseRequest {
  code: string;
  title: string;
  description: string;
  instructor: string;
  capacity: number;
  credits: number;
  prerequisites: string[];
}

export interface UpdateCourseRequest {
  title?: string;
  description?: string;
  instructor?: string;
  capacity?: number;
  credits?: number;
  prerequisites?: string[];
}

export interface CourseListResponse {
  courses: CourseResponse[];
  pagination: PaginationResponse;
}

export interface CartResponse {
  id: string;
  student_id: string;
  items: CartItemResponse[];
  total_credits: number;
  created_at: string;
  updated_at: string;
}

export interface CartItemResponse {
  id: string;
  course: CourseResponse;
  added_at: string;
}

export interface EnrollmentResponse {
  id: string;
  student: UserResponse;
  cohort: CohortResponse;
  courses: CourseResponse[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'APPROVED_WITH_CONDITIONS';
  feedback: string | null;
  reviewed_by: UserResponse | null;
  reviewed_at: string | null;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentListResponse {
  enrollments: EnrollmentResponse[];
  pagination: PaginationResponse;
}

export interface FacultyDashboardResponse {
  pending_count: number;
  total_reviewed: number;
  approval_rate: number;
  recent_activity: EnrollmentResponse[];
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AddCartItemRequest {
  course_id: string;
}

export interface ReviewEnrollmentRequest {
  status: 'APPROVED' | 'REJECTED' | 'APPROVED_WITH_CONDITIONS';
  feedback: string;
}

export interface CohortCoursesParams {
  page?: number;
  page_size?: number;
}

export interface StudentEnrollmentsParams {
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'APPROVED_WITH_CONDITIONS';
}

export interface FacultyEnrollmentsParams {
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'APPROVED_WITH_CONDITIONS';
  cohort_id?: string;
  course_id?: string;
  page?: number;
  page_size?: number;
}

export interface CohortsParams {
  status?: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
}

export interface AdminCoursesParams {
  search?: string;
  instructor?: string;
}

export interface UsersParams {
  role?: 'STUDENT' | 'FACULTY' | 'ADMIN';
  search?: string;
}

export const ROLE_OPTIONS = ['STUDENT', 'FACULTY', 'ADMIN'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED', 'APPROVED_WITH_CONDITIONS'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const COHORT_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'ARCHIVED'] as const;
export type CohortStatus = typeof COHORT_STATUS_OPTIONS[number];

export const REVIEW_STATUS_OPTIONS = ['APPROVED', 'REJECTED', 'APPROVED_WITH_CONDITIONS'] as const;
export type ReviewStatus = typeof REVIEW_STATUS_OPTIONS[number];