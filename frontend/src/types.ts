export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ApplicationCreateRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
  program: string;
  gpa?: number;
  sat_score?: number;
  act_score?: number;
  essay: string;
}

export interface ApplicationUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  gpa?: number;
  sat_score?: number;
  act_score?: number;
  essay?: string;
  status?: 'submitted' | 'under_review' | 'admitted' | 'rejected' | 'hold';
  admin_notes?: string;
}

export interface ApplicationResponse {
  id: string;
  application_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  program: string;
  gpa: number;
  sat_score: number;
  act_score: number;
  essay: string;
  status: 'submitted' | 'under_review' | 'admitted' | 'rejected' | 'hold';
  admission_score: number;
  admin_notes: string;
  submitted_at: string;
  decision_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListParams {
  status?: string;
  program?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  data: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DocumentCreateRequest {
  application_id: string;
  document_type: 'transcript' | 'test_scores' | 'recommendation_letter' | 'essay' | 'other';
  filename: string;
  file_data: string;
  description?: string;
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: 'transcript' | 'test_scores' | 'recommendation_letter' | 'essay' | 'other';
  filename: string;
  file_size: number;
  mime_type: string;
  status: 'uploaded' | 'processing' | 'verified' | 'rejected';
  description: string;
  upload_url: string;
  created_at: string;
  updated_at: string;
}

export interface StudentUpdateRequest {
  phone?: string;
  address?: string;
  emergency_contact?: string;
  enrollment_status?: 'enrolled' | 'deferred' | 'withdrawn';
  advisor_notes?: string;
}

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  program: string;
  enrollment_status: 'enrolled' | 'deferred' | 'withdrawn';
  enrollment_date: string;
  gpa: number;
  credit_hours: number;
  emergency_contact: string;
  advisor_notes: string;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  program?: string;
  enrollment_status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  data: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStatsResponse {
  total_applications: number;
  pending_review: number;
  admitted_students: number;
  enrolled_students: number;
  documents_pending: number;
  avg_processing_days: number;
  applications_by_status: Record<string, number>;
}

export const APPLICATION_STATUS_OPTIONS = ['submitted', 'under_review', 'admitted', 'rejected', 'hold'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'deferred', 'withdrawn'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'test_scores', 'recommendation_letter', 'essay', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];