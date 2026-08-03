export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, any> | null;
}

export interface UserRegistrationRequest {
  email: string;
  password: string;
  role: 'student' | 'admin';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: UserResponse;
}

export interface EmailVerificationRequest {
  token: string;
}

export interface UserResponse {
  id: string;
  email: string;
  role: 'student' | 'admin';
  is_verified: boolean;
  created_at: string;
}

export interface StudentProfileRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone: string;
  address: string;
  previous_education_level: 'high_school' | 'undergraduate' | 'graduate' | 'postgraduate';
  previous_institution?: string;
  gpa?: number;
  work_experience_years?: number;
}

export interface StudentProfileResponse {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone: string;
  address: string;
  previous_education_level: 'high_school' | 'undergraduate' | 'graduate' | 'postgraduate';
  previous_institution?: string | null;
  gpa?: number | null;
  work_experience_years?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRequest {
  primary_program_id: string;
  secondary_program_id?: string | null;
  personal_statement: string;
  additional_information?: string | null;
}

export interface ApplicationResponse {
  id: string;
  student_id: string;
  primary_program_id: string;
  secondary_program_id?: string | null;
  personal_statement: string;
  additional_information?: string | null;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  submitted_at?: string | null;
  decision_date?: string | null;
  decision_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListResponse {
  applications: AdminApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminApplicationResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  primary_program_id: string;
  primary_program_name: string;
  secondary_program_id?: string | null;
  secondary_program_name?: string | null;
  personal_statement: string;
  additional_information?: string | null;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  submitted_at?: string | null;
  decision_date?: string | null;
  decision_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDecisionRequest {
  decision: 'approved' | 'rejected';
  notes?: string | null;
}

export interface DocumentUploadRequest {
  file: File;
  document_type: 'transcript' | 'id_document' | 'certificate' | 'recommendation_letter';
}

export interface DocumentResponse {
  id: string;
  student_id: string;
  document_type: 'transcript' | 'id_document' | 'certificate' | 'recommendation_letter';
  filename: string;
  file_size: number;
  verification_status: 'pending' | 'verified' | 'rejected';
  verification_notes?: string | null;
  created_at: string;
}

export interface ProgramRequest {
  name: string;
  category: 'undergraduate' | 'graduate' | 'certificate' | 'diploma';
  duration_months: number;
  description: string;
  requirements: string;
  tuition_fee?: number;
  application_deadline?: string | null;
  is_active: boolean;
}

export interface ProgramResponse {
  id: string;
  name: string;
  category: 'undergraduate' | 'graduate' | 'certificate' | 'diploma';
  duration_months: number;
  description: string;
  requirements: string;
  tuition_fee?: number | null;
  application_deadline?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsResponse {
  total_applications: number;
  applications_by_status: {
    submitted?: number;
    under_review?: number;
    approved?: number;
    rejected?: number;
  };
  applications_by_program: Array<{
    program_name?: string;
    count?: number;
  }>;
  recent_activity: Array<{
    date?: string;
    applications_count?: number;
  }>;
}

export const ROLE_OPTIONS = ['student', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const EDUCATION_LEVEL_OPTIONS = ['high_school', 'undergraduate', 'graduate', 'postgraduate'] as const;
export type EducationLevel = typeof EDUCATION_LEVEL_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_document', 'certificate', 'recommendation_letter'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];

export const PROGRAM_CATEGORY_OPTIONS = ['undergraduate', 'graduate', 'certificate', 'diploma'] as const;
export type ProgramCategory = typeof PROGRAM_CATEGORY_OPTIONS[number];

export const DECISION_OPTIONS = ['approved', 'rejected'] as const;
export type Decision = typeof DECISION_OPTIONS[number];