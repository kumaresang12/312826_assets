export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface DashboardStatsResponse {
  total_students: number;
  present_today: number;
  absent_today: number;
  tardy_today: number;
  attendance_rate: number;
  chronic_absenteeism_rate: number;
  recent_trends?: Array<{
    date: string;
    attendance_rate: number;
  }>;
}

export interface ClassCreateRequest {
  name: string;
  grade_level: string;
  subject?: string;
  room_number?: string;
  campus_id: string;
  teacher_id: string;
  capacity?: number;
  schedule?: string;
}

export interface ClassUpdateRequest {
  name?: string;
  subject?: string;
  room_number?: string;
  capacity?: number;
  schedule?: string;
}

export interface ClassResponse {
  id: string;
  name: string;
  grade_level: string;
  subject: string | null;
  room_number: string | null;
  campus_id: string;
  teacher_id: string;
  teacher_name: string;
  campus_name: string;
  capacity: number | null;
  enrolled_count: number;
  schedule: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassListParams {
  campus_id?: string;
  teacher_id?: string;
  grade_level?: string;
  page?: number;
  page_size?: number;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'transferred'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['M', 'F', 'Other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export interface StudentCreateRequest {
  student_number: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  grade_level: string;
  date_of_birth?: string;
  gender?: Gender;
  campus_id: string;
  parent_email?: string;
  parent_phone?: string;
  emergency_contact?: string;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  grade_level?: string;
  date_of_birth?: string;
  gender?: Gender;
  status?: StudentStatus;
  parent_email?: string;
  parent_phone?: string;
  emergency_contact?: string;
}

export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  full_name: string;
  grade_level: string;
  date_of_birth: string | null;
  gender: Gender | null;
  campus_id: string;
  campus_name: string;
  status: StudentStatus;
  parent_email: string | null;
  parent_phone: string | null;
  emergency_contact: string | null;
  attendance_rate: number;
  created_at: string;
  updated_at: string;
}

export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentListParams {
  campus_id?: string;
  class_id?: string;
  grade_level?: string;
  search?: string;
  status?: string[];
  page?: number;
  page_size?: number;
}

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'tardy', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export interface AttendanceMarkRequest {
  date: string;
  records: Array<{
    student_id: string;
    status: AttendanceStatus;
    notes?: string;
  }>;
}

export interface AttendanceMarkResponse {
  marked_count: number;
  records: AttendanceResponse[];
}

export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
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
  notes: string | null;
  marked_by: string;
  marked_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListParams {
  campus_id?: string;
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: string[];
  page?: number;
  page_size?: number;
}

export interface ClassAttendanceResponse {
  class_id: string;
  class_name?: string;
  date: string;
  students: Array<{
    student_id: string;
    student_name: string;
    student_number?: string;
    status: AttendanceStatus;
    notes: string | null;
    attendance_id: string | null;
  }>;
  summary?: {
    total_students: number;
    present: number;
    absent: number;
    tardy: number;
    excused: number;
  };
}

export interface StudentAttendanceResponse {
  student_id: string;
  student_name?: string;
  records: AttendanceResponse[];
  summary?: {
    total_days: number;
    present: number;
    absent: number;
    tardy: number;
    excused: number;
    attendance_rate: number;
  };
}

export const NOTIFICATION_TYPE_OPTIONS = ['sms', 'email', 'push', 'voice'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'delivered', 'failed'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  student_id: string;
  student_name: string;
  type: NotificationType;
  status: NotificationStatus;
  message: string;
  recipient?: string;
  sent_at: string | null;
  delivered_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface NotificationListParams {
  student_id?: string;
  type?: NotificationType;
  status?: NotificationStatus;
  page?: number;
  page_size?: number;
}