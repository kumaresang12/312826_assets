export const STUDENT_STATUS_OPTIONS = ['pending', 'documents_submitted', 'orientation_scheduled', 'completed'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['id_proof', 'transcript', 'photo', 'medical_form', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending_review', 'approved', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const SESSION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['enrolled', 'attended', 'no_show'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  program: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  program?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: StudentStatus;
}
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  program: string;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: 'created_at' | 'last_name' | 'status';
  order?: 'asc' | 'desc';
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
export interface DocumentCreate {
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  notes?: string;
}
export interface DocumentUpdate {
  status?: DocumentStatus;
  review_notes?: string;
}
export interface DocumentResponse {
  id: string;
  student_id: string;
  student_name: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  status: DocumentStatus;
  notes: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentListParams {
  student_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface OrientationSessionCreate {
  title: string;
  description?: string;
  session_date: string;
  start_time: string;
  end_time: string;
  location: string;
  capacity: number;
}
export interface OrientationSessionUpdate {
  title?: string;
  description?: string;
  session_date?: string;
  start_time?: string;
  end_time?: string;
  location?: string;
  capacity?: number;
  status?: SessionStatus;
}
export interface EnrollmentResponse {
  id: string;
  session_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  attendance_status: AttendanceStatus;
  created_at: string;
}
export interface EnrollmentUpdate {
  attendance_status?: AttendanceStatus;
}
export interface OrientationSessionResponse {
  id: string;
  title: string;
  description: string | null;
  session_date: string;
  start_time: string;
  end_time: string;
  location: string;
  capacity: number;
  enrolled_count: number;
  status: SessionStatus;
  enrollments: EnrollmentResponse[];
  created_at: string;
  updated_at: string;
}
export interface SessionListParams {
  status?: SessionStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface SessionListResponse {
  items: OrientationSessionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StatusBreakdown {
  pending: number;
  documents_submitted: number;
  orientation_scheduled: number;
  completed: number;
}
export interface DashboardStats {
  total_students: number;
  students_pending: number;
  students_completed: number;
  documents_pending_review: number;
  upcoming_sessions: number;
  recent_registrations: StudentResponse[];
  status_breakdown: StatusBreakdown;
}