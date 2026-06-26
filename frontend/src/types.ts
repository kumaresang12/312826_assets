export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface StudentCreateRequest {
  sis_id?: string;
  email: string;
  legal_name: string;
  preferred_name?: string;
  date_of_birth: string;
  gender_identity?: GenderIdentity;
  phone?: string;
  permanent_address?: Record<string, unknown>;
  current_address?: Record<string, unknown>;
  emergency_contact?: Record<string, unknown>;
  accessibility_needs?: string;
  program_id: string;
}

export interface StudentUpdateRequest {
  preferred_name?: string;
  phone?: string;
  permanent_address?: Record<string, unknown>;
  current_address?: Record<string, unknown>;
  emergency_contact?: Record<string, unknown>;
  accessibility_needs?: string;
}

export interface StudentResponse {
  id: string;
  sis_id?: string;
  email: string;
  legal_name: string;
  preferred_name?: string;
  date_of_birth: string;
  gender_identity?: GenderIdentity;
  phone?: string;
  permanent_address?: Record<string, unknown>;
  current_address?: Record<string, unknown>;
  emergency_contact?: Record<string, unknown>;
  accessibility_needs?: string;
  profile_completion_pct?: number;
  status: StudentStatus;
  program: ProgramResponse;
  created_at: string;
  updated_at: string;
}

export interface ProgramResponse {
  id: string;
  code: string;
  name: string;
  description?: string;
  program_type: ProgramType;
  credit_hours?: number;
  duration_terms?: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseResponse {
  id: string;
  code: string;
  title: string;
  description?: string;
  credits?: number;
  term: string;
  instructor?: string;
  meeting_times?: string;
  location?: string;
  capacity?: number;
  enrolled?: number;
  waitlist?: number;
  prerequisites?: string;
  available: boolean;
  created_at: string;
  updated_at: string;
}

export interface RegistrationCreateRequest {
  student_id: string;
  course_id: string;
}

export interface RegistrationResponse {
  id: string;
  student_id: string;
  course: CourseResponse;
  status: RegistrationStatus;
  registered_at: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentResponse {
  id: string;
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size?: number;
  mime_type?: string;
  upload_date: string;
  verification_status: VerificationStatus;
  verification_date?: string;
  verified_by?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  program_type?: ProgramType;
  status?: StudentStatus;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ProgramListParams {
  program_type?: ProgramType;
  active?: boolean;
}

export interface CourseListParams {
  term: string;
  search?: string;
  subject?: string;
  instructor?: string;
  available_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface CourseListResponse {
  courses: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface RegistrationListParams {
  student_id?: string;
  term?: string;
  status?: RegistrationStatus[];
}

export interface DocumentListParams {
  student_id: string;
  document_type?: DocumentType[];
  status?: VerificationStatus[];
}

export interface DashboardStats {
  total_students: number;
  active_students: number;
  pending_documents: number;
  current_registrations: number;
  completion_rate: number;
}

export const GENDER_IDENTITY_OPTIONS = ['male', 'female', 'non_binary', 'prefer_not_to_say'] as const;
export type GenderIdentity = typeof GENDER_IDENTITY_OPTIONS[number];

export const STUDENT_STATUS_OPTIONS = ['pending', 'active', 'complete', 'hold'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const PROGRAM_TYPE_OPTIONS = ['undergraduate', 'graduate', 'professional', 'certificate'] as const;
export type ProgramType = typeof PROGRAM_TYPE_OPTIONS[number];

export const REGISTRATION_STATUS_OPTIONS = ['registered', 'waitlisted', 'dropped'] as const;
export type RegistrationStatus = typeof REGISTRATION_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['identity', 'transcript', 'diploma', 'immunization', 'background_check'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const VERIFICATION_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'resubmit'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];