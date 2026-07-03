export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface StudentRequest {
  first_name: string;
  last_name: string;
  student_number: string;
  grade: string;
  school_id: string;
  email?: string;
  phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_email?: string;
  status?: StudentStatus;
}

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  student_number: string;
  grade: string;
  school_id: string;
  email: string | null;
  phone: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_email: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRequest {
  student_id: string;
  date: string;
  status: AttendanceStatus;
  period?: string;
  notes?: string;
  recorded_by?: string;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
  period: string | null;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DisputeRequest {
  attendance_id: string;
  student_id: string;
  reason: string;
  evidence_description?: string;
}

export interface DisputeResponse {
  id: string;
  attendance_id: string;
  student_id: string;
  reason: string;
  evidence_description: string | null;
  status: DisputeStatus;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferenceRequest {
  student_id: string;
  notification_type: NotificationType;
  channel: NotificationChannel;
  enabled: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  delay_minutes?: number;
}

export interface NotificationPreferenceResponse {
  id: string;
  student_id: string;
  notification_type: NotificationType;
  channel: NotificationChannel;
  enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  delay_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface StudentsListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AttendanceListResponse {
  attendance: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DisputesListResponse {
  disputes: DisputeResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface NotificationPreferencesListResponse {
  preferences: NotificationPreferenceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface StudentsListParams {
  school_id?: string;
  grade?: string;
  status?: StudentStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceListParams {
  school_id?: string;
  student_id?: string;
  date?: string;
  status?: AttendanceStatus[];
  page?: number;
  page_size?: number;
}

export interface StudentAttendanceParams {
  start_date?: string;
  end_date?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}

export interface DisputesListParams {
  student_id?: string;
  status?: DisputeStatus[];
  page?: number;
  page_size?: number;
}

export interface NotificationPreferencesListParams {
  student_id?: string;
  page?: number;
  page_size?: number;
}

export interface DisputeStatusUpdateRequest {
  status: DisputeStatus;
  resolution_notes: string;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'tardy', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const DISPUTE_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'closed'] as const;
export type DisputeStatus = typeof DISPUTE_STATUS_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['absence_alert', 'tardy_alert', 'attendance_confirmation', 'weekly_summary'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const NOTIFICATION_CHANNEL_OPTIONS = ['sms', 'email', 'both'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];

export type CreateStudentInput = StudentRequest;
export type UpdateStudentInput = StudentRequest;
export type CreateAttendanceInput = AttendanceRequest;
export type UpdateAttendanceInput = AttendanceRequest;
export type CreateDisputeInput = DisputeRequest;
export type CreateNotificationPreferenceInput = NotificationPreferenceRequest;
export type UpdateNotificationPreferenceInput = NotificationPreferenceRequest;