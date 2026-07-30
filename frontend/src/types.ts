export const ROLE_OPTIONS = ['STUDENT', 'ADMIN'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['ID_PROOF', 'ADDRESS_PROOF', 'EDUCATIONAL_CERTIFICATE'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const CONTENT_TYPE_OPTIONS = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type ContentType = typeof CONTENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['PENDING', 'UPLOADED', 'VERIFIED', 'REJECTED'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const DECISION_OPTIONS = ['APPROVED', 'REJECTED'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['APPLICATION_APPROVED', 'APPLICATION_REJECTED', 'COURSE_CREATED', 'COURSE_UPDATED', 'COURSE_DELETED'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['APPLICATION', 'COURSE'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface UserRegistrationRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface RefreshTokenRequest {
  refresh_token: string;
}
export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
export interface UserUpdateRequest {
  name?: string;
  phone?: string;
}
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  email_verified?: boolean;
  created_at: string;
  updated_at?: string;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface UserListParams {
  role?: Role;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface CourseCreateRequest {
  name: string;
  description: string;
  capacity: number;
  start_date: string;
  end_date: string;
  status?: CourseStatus;
}
export interface CourseUpdateRequest {
  name?: string;
  description?: string;
  capacity?: number;
  start_date?: string;
  end_date?: string;
  status?: CourseStatus;
}
export interface CourseResponse {
  id: string;
  name: string;
  description: string;
  capacity: number;
  enrolled_count: number;
  available_seats?: number;
  start_date: string;
  end_date: string;
  status: CourseStatus;
  created_at: string;
  updated_at?: string;
}
export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface CourseListParams {
  search?: string;
  status?: CourseStatus;
  page?: number;
  page_size?: number;
}
export interface DocumentUploadRequest {
  document_type: DocumentType;
  file_name: string;
  content_type: ContentType;
  file_size: number;
}
export interface DocumentUploadResponse {
  id: string;
  upload_url: string;
  expires_at: string;
}
export interface DocumentResponse {
  id: string;
  user_id: string;
  document_type: DocumentType;
  file_name: string;
  content_type: string;
  file_size: number;
  status: DocumentStatus;
  download_url?: string | null;
  created_at: string;
  updated_at?: string;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
}
export interface ApplicationCreateRequest {
  course_id: string;
}
export interface ApplicationUpdateRequest {
  course_id?: string;
}
export interface ApplicationReviewRequest {
  decision: Decision;
  review_comments?: string;
}
export interface ApplicationResponse {
  id: string;
  user_id: string;
  course_id: string;
  status: ApplicationStatus;
  review_comments?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  submitted_at?: string | null;
  created_at: string;
  updated_at?: string;
}
export interface ApplicationDetailResponse {
  id: string;
  user_id: string;
  course_id: string;
  status: ApplicationStatus;
  review_comments?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  submitted_at?: string | null;
  user: UserResponse;
  course: CourseResponse;
  documents: DocumentResponse[];
  created_at: string;
  updated_at?: string;
}
export interface ApplicationListResponse {
  items: ApplicationDetailResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogResponse {
  id: string;
  admin_id: string;
  admin_name?: string;
  action: AuditAction;
  entity_type: EntityType;
  entity_id: string;
  details?: Record<string, unknown> | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AuditLogListParams {
  action?: AuditAction;
  admin_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_students: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_courses: number;
  active_courses: number;
}