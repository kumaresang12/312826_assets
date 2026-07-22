export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface StudentRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  class_id: string;
  parent_name?: string;
  parent_phone?: string;
  parent_email?: string;
  address?: string;
  status?: 'active' | 'inactive' | 'graduated';
  notes?: string;
}

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  class_id: string;
  class_name: string;
  parent_name: string;
  parent_phone: string;
  parent_email: string;
  address: string;
  status: 'active' | 'inactive' | 'graduated';
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface StudentsListParams {
  search?: string;
  class_id?: string;
  status?: 'active' | 'inactive' | 'graduated';
  page?: number;
  page_size?: number;
}

export interface StudentsListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassRequest {
  name: string;
  grade: string;
  academic_year: string;
  teacher_id?: string;
  capacity?: number;
  room_number?: string;
}

export interface ClassResponse {
  id: string;
  name: string;
  grade: string;
  academic_year: string;
  teacher_id: string;
  teacher_name: string;
  capacity: number;
  current_enrollment: number;
  room_number: string;
  created_at: string;
  updated_at: string;
}

export interface ClassesListParams {
  academic_year?: string;
  grade?: string;
}

export interface ClassesListResponse {
  classes: ClassResponse[];
}

export interface AttendanceRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  notes?: string;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  notes: string;
  marked_by: string;
  marked_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  attendance: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BulkAttendanceRequest {
  class_id: string;
  date: string;
  records: {
    student_id: string;
    status: 'present' | 'absent' | 'late' | 'excused';
  }[];
}

export interface BulkAttendanceResponse {
  marked_count: number;
  class_id: string;
  date: string;
}

export interface StaffRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'principal' | 'admissions_officer' | 'teacher';
  hire_date?: string;
  active?: boolean;
  qualifications?: string;
  subjects?: string[];
}

export interface StaffResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'admin' | 'principal' | 'admissions_officer' | 'teacher';
  hire_date: string;
  active: boolean;
  qualifications: string;
  subjects: string[];
  classes_assigned: string[];
  created_at: string;
  updated_at: string;
}

export interface StaffListParams {
  search?: string;
  role?: 'admin' | 'principal' | 'admissions_officer' | 'teacher';
  active?: boolean;
  page?: number;
  page_size?: number;
}

export interface StaffListResponse {
  staff: StaffResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApplicationRequest {
  applicant_first_name: string;
  applicant_last_name: string;
  date_of_birth: string;
  grade_applied: string;
  parent_name: string;
  parent_email: string;
  parent_phone?: string;
  address?: string;
  previous_school?: string;
  status?: 'pending' | 'under_review' | 'interview_scheduled' | 'approved' | 'rejected';
  interview_date?: string;
  notes?: string;
}

export interface ApplicationResponse {
  id: string;
  application_number: string;
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_full_name: string;
  date_of_birth: string;
  grade_applied: string;
  parent_name: string;
  parent_email: string;
  parent_phone: string;
  address: string;
  previous_school: string;
  status: 'pending' | 'under_review' | 'interview_scheduled' | 'approved' | 'rejected';
  interview_date: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ApplicationsListParams {
  search?: string;
  status?: 'pending' | 'under_review' | 'interview_scheduled' | 'approved' | 'rejected';
  grade?: string;
  page?: number;
  page_size?: number;
}

export interface ApplicationsListResponse {
  applications: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const STAFF_ROLE_OPTIONS = ['admin', 'principal', 'admissions_officer', 'teacher'] as const;
export type StaffRole = typeof STAFF_ROLE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['pending', 'under_review', 'interview_scheduled', 'approved', 'rejected'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];