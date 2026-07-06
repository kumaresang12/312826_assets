export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface StudentRegistrationRequest {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  date_of_birth: string;
  phone: string | null;
  course_id: string;
  terms_accepted: boolean;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  date_of_birth?: string;
}

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  phone: string | null;
  email_verified: boolean;
  enrolled_course: CourseResponse | null;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  student: StudentResponse;
}

export interface CourseCreateRequest {
  title: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  duration_weeks: number;
  max_students: number;
  price?: number;
  start_date: string;
  end_date?: string | null;
}

export interface CourseUpdateRequest {
  title?: string;
  description?: string;
  level?: CourseLevel;
  duration_weeks?: number;
  max_students?: number;
  price?: number;
  start_date?: string;
  end_date?: string | null;
  status?: CourseStatus;
}

export interface CourseResponse {
  id: string;
  title: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  duration_weeks: number;
  max_students: number;
  enrolled_count: number;
  price: number;
  start_date: string;
  end_date: string | null;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentResponse {
  id: string;
  student: StudentResponse;
  course: CourseResponse;
  status: EnrollmentStatus;
  enrolled_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const COURSE_CATEGORY_OPTIONS = ['technology', 'business', 'design', 'marketing'] as const;
export type CourseCategory = typeof COURSE_CATEGORY_OPTIONS[number];

export const COURSE_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type CourseLevel = typeof COURSE_LEVEL_OPTIONS[number];

export const COURSE_STATUS_OPTIONS = ['active', 'upcoming', 'archived'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'completed', 'dropped'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export interface CourseListParams {
  category?: CourseCategory;
  level?: CourseLevel;
  status?: CourseStatus;
}

export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  status?: EnrollmentStatus;
}