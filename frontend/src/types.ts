export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface StudentRequest {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  phone?: string | null;
  status?: StudentStatus;
}

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  phone?: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}

export interface InstructorRequest {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  phone?: string | null;
  status?: InstructorStatus;
}

export interface InstructorResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  phone?: string | null;
  status: InstructorStatus;
  created_at: string;
  updated_at: string;
}

export interface ClassRequest {
  class_code: string;
  class_name: string;
  instructor_id: string;
  department: string;
  start_time: string;
  end_time: string;
  room: string;
  days_of_week?: DayOfWeek[];
  capacity?: number;
  status?: ClassStatus;
}

export interface ClassResponse {
  id: string;
  class_code: string;
  class_name: string;
  instructor_id: string;
  instructor_name: string;
  department: string;
  start_time: string;
  end_time: string;
  room: string;
  days_of_week?: DayOfWeek[];
  capacity?: number;
  status: ClassStatus;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRequest {
  student_id: string;
  class_id: string;
  class_date: string;
  status: AttendanceStatus;
  recording_method: RecordingMethod;
  check_in_time?: string | null;
  absence_reason?: string | null;
  instructor_notes?: string | null;
}

export interface AttendanceUpdateRequest {
  status: AttendanceStatus;
  check_in_time?: string | null;
  absence_reason?: string | null;
  instructor_notes?: string | null;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  class_date: string;
  status: AttendanceStatus;
  recording_method: RecordingMethod;
  check_in_time?: string | null;
  absence_reason?: string | null;
  instructor_notes?: string | null;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  department?: string;
  status?: StudentStatus;
  sort_by?: 'first_name' | 'last_name' | 'student_id' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface InstructorListParams {
  search?: string;
  department?: string;
  status?: InstructorStatus;
  sort_by?: 'first_name' | 'last_name' | 'employee_id' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface InstructorListResponse {
  items: InstructorResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassListParams {
  search?: string;
  instructor_id?: string;
  department?: string;
  status?: ClassStatus;
  sort_by?: 'class_name' | 'class_code' | 'start_time' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListParams {
  student_id?: string;
  class_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus[];
  recording_method?: RecordingMethod[];
  sort_by?: 'recorded_at' | 'class_date' | 'student_name' | 'class_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const INSTRUCTOR_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type InstructorStatus = typeof INSTRUCTOR_STATUS_OPTIONS[number];

export const CLASS_STATUS_OPTIONS = ['active', 'completed', 'cancelled'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const RECORDING_METHOD_OPTIONS = ['manual', 'self_checkin', 'biometric', 'qr_code'] as const;
export type RecordingMethod = typeof RECORDING_METHOD_OPTIONS[number];

export const DAY_OF_WEEK_OPTIONS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type DayOfWeek = typeof DAY_OF_WEEK_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];