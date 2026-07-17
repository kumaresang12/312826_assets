export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface CreateStudentRequest {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

export interface UpdateStudentRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  learning_preferences?: Record<string, unknown>;
  accessibility_needs?: Record<string, unknown>;
  status?: StudentStatus;
}

export const STUDENT_STATUS_OPTIONS = ['pending', 'active', 'inactive', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['not_enrolled', 'enrolled', 'completed'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: StudentStatus;
  email_verified: boolean;
  profile_completion_percentage: number;
  enrollment_status: EnrollmentStatus;
  learning_preferences: Record<string, unknown> | null;
  accessibility_needs: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  enrollment_status?: EnrollmentStatus;
  sort_by?: 'first_name' | 'last_name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface CreateCourseRequest {
  name: string;
  code: string;
  description?: string;
  category: CourseCategory;
  level: CourseLevel;
  credits: number;
  max_enrollment?: number;
  prerequisites?: string[];
  schedule?: Record<string, unknown>;
  instructor?: string;
}

export interface UpdateCourseRequest {
  name?: string;
  description?: string;
  category?: CourseCategory;
  level?: CourseLevel;
  credits?: number;
  max_enrollment?: number;
  prerequisites?: string[];
  schedule?: Record<string, unknown>;
  instructor?: string;
  status?: CourseStatus;
}

export const COURSE_CATEGORY_OPTIONS = ['mathematics', 'science', 'language', 'arts', 'business', 'technology'] as const;
export type CourseCategory = typeof COURSE_CATEGORY_OPTIONS[number];

export const COURSE_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type CourseLevel = typeof COURSE_LEVEL_OPTIONS[number];

export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];

export interface CourseResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  category: CourseCategory;
  level: CourseLevel;
  credits: number;
  max_enrollment: number | null;
  current_enrollment: number;
  prerequisites: string[];
  schedule: Record<string, unknown> | null;
  instructor: string | null;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}

export interface CourseListParams {
  search?: string;
  category?: CourseCategory;
  level?: CourseLevel;
  status?: CourseStatus;
  available_only?: boolean;
  sort_by?: 'name' | 'code' | 'credits' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface CreateEnrollmentRequest {
  student_id: string;
  course_id: string;
  semester?: string;
  notes?: string;
}

export interface UpdateEnrollmentRequest {
  status?: EnrollmentResponseStatus;
  grade?: string;
  completion_date?: string;
  notes?: string;
}

export const ENROLLMENT_RESPONSE_STATUS_OPTIONS = ['pending', 'enrolled', 'waitlisted', 'completed', 'dropped'] as const;
export type EnrollmentResponseStatus = typeof ENROLLMENT_RESPONSE_STATUS_OPTIONS[number];

export interface EnrollmentResponse {
  id: string;
  enrollment_number: string;
  student_id: string;
  course_id: string;
  student_name: string;
  course_name: string;
  course_code: string;
  status: EnrollmentResponseStatus;
  semester: string | null;
  grade: string | null;
  completion_date: string | null;
  notes: string | null;
  enrolled_at: string;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  status?: EnrollmentResponseStatus;
  semester?: string;
  sort_by?: 'enrolled_at' | 'student_name' | 'course_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface UploadDocumentRequest {
  student_id: string;
  document_type: DocumentType;
  file: File;
  description?: string;
}

export interface UpdateDocumentRequest {
  status?: DocumentStatus;
  verification_notes?: string;
  verified_by?: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_document', 'diploma', 'certificate', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected', 'expired'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface DocumentResponse {
  id: string;
  student_id: string;
  student_name: string;
  document_type: DocumentType;
  filename: string;
  file_size: number;
  mime_type: string;
  file_url: string;
  description: string | null;
  status: DocumentStatus;
  verification_notes: string | null;
  verified_by: string | null;
  verified_at: string | null;
  uploaded_at: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentListParams {
  student_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  sort_by?: 'uploaded_at' | 'document_type' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}