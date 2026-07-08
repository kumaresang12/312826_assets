export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface StudentRequest {
  first_name: string;
  last_name: string;
  student_id: string;
  email: string;
  grade_level?: string;
  status?: StudentStatus;
}

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  student_id: string;
  email: string;
  grade_level: string;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}

export interface ClassRequest {
  name: string;
  description?: string;
  teacher_id: string;
  schedule: {
    days: DayOfWeek[];
    start_time: string;
    end_time: string;
  };
  room?: string;
}

export interface ClassResponse {
  id: string;
  name: string;
  description: string;
  teacher_id: string;
  teacher_name: string;
  schedule: {
    days: DayOfWeek[];
    start_time: string;
    end_time: string;
  };
  room: string;
  enrollment_count: number;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  check_in_time?: string;
  notes?: string;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  check_in_method: CheckInMethod;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface StudentsListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassesListResponse {
  classes: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListResponse {
  attendance: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentsListParams {
  class_id?: string;
  status?: StudentStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ClassesListParams {
  teacher_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}

export interface ClassRosterResponse {
  class: ClassResponse;
  students: Array<{
    student: StudentResponse;
    attendance_status: AttendanceStatus;
    check_in_time: string | null;
  }>;
}

export interface CheckInRequest {
  method: CheckInMethod;
  student_id?: string;
  qr_code?: string;
  class_id?: string;
}

export interface CheckInResponse {
  success: boolean;
  student: StudentResponse;
  attendance: AttendanceResponse;
  message: string;
}

export interface AttendanceReportParams {
  class_id?: string;
  date_from: string;
  date_to: string;
  format?: 'json' | 'csv' | 'pdf';
}

export interface AttendanceReportResponse {
  report_date: string;
  date_range: {
    from: string;
    to: string;
  };
  summary: {
    total_students: number;
    total_days: number;
    present_count: number;
    late_count: number;
    absent_count: number;
    excused_count: number;
    attendance_rate: number;
  };
  students: Array<{
    student: StudentResponse;
    attendance_percentage: number;
    present_days: number;
    late_days: number;
    absent_days: number;
    excused_days: number;
  }>;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'late', 'absent', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const DAY_OF_WEEK_OPTIONS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const;
export type DayOfWeek = typeof DAY_OF_WEEK_OPTIONS[number];

export const CHECK_IN_METHOD_OPTIONS = ['student_id', 'qr_code', 'manual'] as const;
export type CheckInMethod = typeof CHECK_IN_METHOD_OPTIONS[number];

export type CreateStudentRequest = Omit<StudentRequest, 'id' | 'created_at' | 'updated_at'>;
export type UpdateStudentRequest = Omit<StudentRequest, 'id' | 'created_at' | 'updated_at'>;
export type CreateClassRequest = Omit<ClassRequest, 'id' | 'created_at' | 'updated_at' | 'teacher_name' | 'enrollment_count'>;
export type UpdateClassRequest = Omit<ClassRequest, 'id' | 'created_at' | 'updated_at' | 'teacher_name' | 'enrollment_count'>;
export type CreateAttendanceRequest = Omit<AttendanceRequest, 'id' | 'created_at' | 'updated_at' | 'student_name' | 'class_name' | 'check_in_method'>;
export type UpdateAttendanceRequest = Omit<AttendanceRequest, 'id' | 'created_at' | 'updated_at' | 'student_name' | 'class_name' | 'check_in_method'>;