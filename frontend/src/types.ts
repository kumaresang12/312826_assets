export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface UserCreateRequest {
  email: string;
  password?: string;
  role: UserRole;
  first_name?: string;
  last_name?: string;
  is_active?: boolean;
}

export interface UserUpdateRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  is_active?: boolean;
}

export interface UserResponse {
  id: string;
  email: string;
  role: UserRole;
  first_name: string | null;
  last_name: string | null;
  sso_provider: SsoProvider | null;
  sso_id: string | null;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileCreateRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  program: string;
  year_level: YearLevel;
  student_id?: string;
}

export interface ProfileUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  program?: string;
  year_level?: YearLevel;
}

export interface ProfileResponse {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  phone: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  program: string;
  year_level: YearLevel;
  student_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourseCreateRequest {
  code: string;
  title: string;
  description?: string;
  credits: number;
  level: CourseLevel;
  category?: string;
  instructor?: string;
  capacity: number;
  start_date: string;
  end_date: string;
  semester?: string;
  prerequisites?: string;
  is_active?: boolean;
}

export interface CourseUpdateRequest {
  title?: string;
  description?: string;
  credits?: number;
  level?: CourseLevel;
  category?: string;
  instructor?: string;
  capacity?: number;
  start_date?: string;
  end_date?: string;
  semester?: string;
  prerequisites?: string;
  is_active?: boolean;
}

export interface CourseResponse {
  id: string;
  code: string;
  title: string;
  description: string | null;
  credits: number;
  level: CourseLevel;
  category: string | null;
  instructor: string | null;
  capacity: number;
  enrolled_count: number;
  start_date: string;
  end_date: string;
  semester: string | null;
  prerequisites: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentRequestCreateRequest {
  course_id: string;
  notes?: string;
}

export interface EnrollmentRequestResponse {
  id: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  course_code: string;
  status: EnrollmentRequestStatus;
  notes: string | null;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface EnrollmentResponse {
  id: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  course_code: string;
  enrollment_date: string;
  semester: string | null;
  grade: string | null;
  created_at: string;
}

export interface AuditLogResponse {
  id: string;
  user_id: string;
  user_email: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  changes: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  timestamp: string;
}

export interface UserListParams {
  search?: string;
  role?: UserRole;
  sso_provider?: SsoProvider;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ProfileListParams {
  search?: string;
  program?: string;
  year_level?: string;
  page?: number;
  page_size?: number;
}

export interface ProfileListResponse {
  items: ProfileResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CourseListParams {
  search?: string;
  category?: string;
  level?: CourseLevel;
  semester?: string;
  is_active?: boolean;
  sort_by?: CourseSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EnrollmentRequestListParams {
  student_id?: string;
  course_id?: string;
  status?: EnrollmentRequestStatus[];
  semester?: string;
  sort_by?: EnrollmentRequestSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface EnrollmentRequestListResponse {
  items: EnrollmentRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  semester?: string;
  sort_by?: EnrollmentSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AuditLogListParams {
  user_id?: string;
  action?: string;
  resource_type?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: AuditLogSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const USER_ROLE_OPTIONS = ['student', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const SSO_PROVIDER_OPTIONS = ['google', 'microsoft', 'local'] as const;
export type SsoProvider = typeof SSO_PROVIDER_OPTIONS[number];

export const YEAR_LEVEL_OPTIONS = ['1', '2', '3', '4', 'graduate'] as const;
export type YearLevel = typeof YEAR_LEVEL_OPTIONS[number];

export const COURSE_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type CourseLevel = typeof COURSE_LEVEL_OPTIONS[number];

export const ENROLLMENT_REQUEST_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type EnrollmentRequestStatus = typeof ENROLLMENT_REQUEST_STATUS_OPTIONS[number];

export const COURSE_SORT_BY_OPTIONS = ['title', 'code', 'credits', 'start_date'] as const;
export type CourseSortBy = typeof COURSE_SORT_BY_OPTIONS[number];

export const ENROLLMENT_REQUEST_SORT_BY_OPTIONS = ['created_at', 'student_name', 'course_title'] as const;
export type EnrollmentRequestSortBy = typeof ENROLLMENT_REQUEST_SORT_BY_OPTIONS[number];

export const ENROLLMENT_SORT_BY_OPTIONS = ['enrollment_date', 'student_name', 'course_title'] as const;
export type EnrollmentSortBy = typeof ENROLLMENT_SORT_BY_OPTIONS[number];

export const AUDIT_LOG_SORT_BY_OPTIONS = ['timestamp', 'action'] as const;
export type AuditLogSortBy = typeof AUDIT_LOG_SORT_BY_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const LOGIN_TYPE_OPTIONS = ['credentials', 'google', 'microsoft'] as const;
export type LoginType = typeof LOGIN_TYPE_OPTIONS[number];