export const ENROLLMENT_STATUS_OPTIONS = ['ACTIVE', 'WITHDRAWN'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['PRESENT', 'ABSENT'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export interface ClassResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  schedule: string | null;
  capacity: number | null;
  academic_year: string;
  is_active: boolean;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  name: string;
  code: string;
  academic_year: string;
  description?: string | null;
  schedule?: string | null;
  capacity?: number | null;
}

export interface ClassUpdate {
  name?: string;
  code?: string;
  description?: string | null;
  schedule?: string | null;
  capacity?: number | null;
  academic_year?: string;
  is_active?: boolean;
}

export interface ClassListParams {
  search?: string;
  is_active?: boolean;
  academic_year?: string;
  sort_by?: 'name' | 'code' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  student_number: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string | null;
  email?: string | null;
}

export interface StudentUpdate {
  student_number?: string;
  first_name?: string;
  last_name?: string;
  date_of_birth?: string | null;
  email?: string | null;
  is_active?: boolean;
}

export interface StudentListParams {
  search?: string;
  is_active?: boolean;
  sort_by?: 'last_name' | 'first_name' | 'student_number' | 'created_at';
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

export interface EnrollmentCreate {
  student_id: string;
}

export interface EnrollmentResponse {
  id: string;
  student_id: string;
  class_id: string;
  enrolled_date: string;
  withdrawn_date: string | null;
  status: EnrollmentStatus;
  student: StudentResponse;
  created_at: string;
  updated_at: string;
}

export interface ClassRosterResponse {
  class_id: string;
  class_name: string;
  items: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
}

export interface AttendanceSubmit {
  date: string;
  records: AttendanceRecordInput[];
}

export interface AttendanceSubmitResponse {
  class_id: string;
  date: string;
  record_count: number;
  present_count: number;
  absent_count: number;
  submitted_at: string;
}

export interface AttendanceUpdate {
  status: AttendanceStatus;
  notes?: string | null;
}

export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  student_name: string;
  created_at: string;
  updated_at: string;
}

export interface ClassAttendanceResponse {
  class_id: string;
  class_name: string;
  date: string;
  is_submitted: boolean;
  records: AttendanceRecordResponse[];
  present_count: number;
  absent_count: number;
  total_students: number;
}

export interface AttendanceHistoryParams {
  class_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceHistoryResponse {
  student_id: string;
  student_name: string;
  items: AttendanceRecordResponse[];
  total: number;
  present_count: number;
  absent_count: number;
  attendance_percentage: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DailyAttendanceSummary {
  date: string;
  present_count: number;
  absent_count: number;
  total_students: number;
  attendance_percentage: number;
}

export interface ClassAttendanceHistoryParams {
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface ClassAttendanceHistoryResponse {
  class_id: string;
  class_name: string;
  items: DailyAttendanceSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ClassRosterParams {
  search?: string;
  page?: number;
  page_size?: number;
}