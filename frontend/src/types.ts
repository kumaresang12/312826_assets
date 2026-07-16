export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    role: 'teacher' | 'admin';
  };
  role: 'teacher' | 'admin';
  token: string;
}

export interface StudentRequest {
  student_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  grade_level: string;
  enrollment_status?: 'active' | 'inactive';
}

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  grade_level: string;
  enrollment_status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface ClassRequest {
  class_code: string;
  name: string;
  grade_level: string;
  teacher_id: string;
  capacity?: number;
  schedule?: string;
}

export interface ClassResponse {
  id: string;
  class_code: string;
  name: string;
  grade_level: string;
  teacher_id: string;
  teacher_name: string;
  capacity: number;
  enrollment_count: number;
  schedule: string;
  created_at: string;
  updated_at: string;
}

export interface TeacherRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  department: string;
  qualification?: string;
}

export interface TeacherResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  department: string;
  qualification: string;
  class_count: number;
  created_at: string;
  updated_at: string;
}

export interface BulkAttendanceRequest {
  class_id: string;
  attendance_date: string;
  records: {
    student_id: string;
    status: 'present' | 'absent' | 'late' | 'excused';
    notes?: string;
  }[];
}

export interface AttendanceUpdateRequest {
  status: 'present' | 'absent' | 'late' | 'excused';
  notes?: string;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  attendance_date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  marked_by_name: string;
  marked_at: string;
  edited_at: string | null;
  notes: string;
  can_edit: boolean;
}

export interface ExportRequest {
  class_id?: string;
  student_id?: string;
  date_from: string;
  date_to: string;
  status?: 'present' | 'absent' | 'late' | 'excused';
}

export interface TeacherDashboard {
  assigned_classes: {
    class_id: string;
    class_name: string;
    student_count: number;
    attendance_marked_today: boolean;
    last_attendance_date: string | null;
  }[];
  recent_attendance: AttendanceResponse[];
}

export interface AdminDashboard {
  stats: {
    total_students: number;
    total_teachers: number;
    total_classes: number;
    attendance_rate_today: number;
  };
  attendance_summary: {
    class_id: string;
    class_name: string;
    present_count: number;
    absent_count: number;
    late_count: number;
    excused_count: number;
  }[];
}

export interface StudentListParams {
  grade_level?: string;
  enrollment_status?: 'active' | 'inactive';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassListParams {
  teacher_id?: string;
  grade_level?: string;
  page?: number;
  page_size?: number;
}

export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TeacherListParams {
  department?: string;
  page?: number;
  page_size?: number;
}

export interface TeacherListResponse {
  items: TeacherResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: 'present' | 'absent' | 'late' | 'excused';
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ENROLLMENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const ROLE_OPTIONS = ['teacher', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];