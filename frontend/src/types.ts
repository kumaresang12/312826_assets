export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Student {
  id: string;
  school_id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  grade_level: string;
  email: string | null;
  phone: string | null;
  parent_email: string | null;
  parent_phone: string | null;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface CreateStudentRequest {
  school_id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  grade_level: string;
  email?: string | null;
  phone?: string | null;
  parent_email?: string | null;
  parent_phone?: string | null;
  status?: 'active' | 'inactive';
}

export interface UpdateStudentRequest {
  first_name?: string;
  last_name?: string;
  grade_level?: string;
  email?: string | null;
  phone?: string | null;
  parent_email?: string | null;
  parent_phone?: string | null;
  status?: 'active' | 'inactive';
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  date: string;
  status: 'present' | 'absent' | 'tardy' | 'excused';
  check_in_time: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAttendanceRequest {
  student_id: string;
  date: string;
  status: 'present' | 'absent' | 'tardy' | 'excused';
  check_in_time?: string | null;
  notes?: string | null;
}

export interface UpdateAttendanceRequest {
  status?: 'present' | 'absent' | 'tardy' | 'excused';
  check_in_time?: string | null;
  notes?: string | null;
}

export interface AttendanceDispute {
  id: string;
  attendance_record_id: string;
  student_id: string;
  dispute_reason: string;
  requested_status: 'present' | 'absent' | 'tardy' | 'excused';
  status: 'pending' | 'approved' | 'rejected';
  resolution_notes: string | null;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateDisputeRequest {
  attendance_record_id: string;
  student_id: string;
  dispute_reason: string;
  requested_status?: 'present' | 'absent' | 'tardy' | 'excused';
}

export interface UpdateDisputeRequest {
  status?: 'approved' | 'rejected';
  resolution_notes?: string;
  resolved_by?: string;
}

export interface Notification {
  id: string;
  student_id: string;
  type: 'absence_alert' | 'tardy_alert' | 'attendance_summary';
  channel: 'email' | 'sms';
  recipient: string;
  subject: string | null;
  message: string;
  status: 'pending' | 'sent' | 'failed' | 'delivered';
  sent_at: string | null;
  delivered_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferences {
  id: string;
  student_id: string;
  absence_alerts_enabled: boolean;
  absence_alert_channel: 'email' | 'sms' | 'both';
  tardy_alerts_enabled: boolean;
  tardy_alert_channel: 'email' | 'sms' | 'both';
  weekly_summary_enabled: boolean;
  weekly_summary_channel: 'email' | 'sms';
  created_at: string;
  updated_at: string;
}

export interface UpdatePreferencesRequest {
  absence_alerts_enabled?: boolean;
  absence_alert_channel?: 'email' | 'sms' | 'both';
  tardy_alerts_enabled?: boolean;
  tardy_alert_channel?: 'email' | 'sms' | 'both';
  weekly_summary_enabled?: boolean;
  weekly_summary_channel?: 'email' | 'sms';
}

export interface StudentsListParams {
  school_id?: string;
  grade_level?: string;
  status?: 'active' | 'inactive';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface StudentsListResponse {
  students: Student[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentAttendanceParams {
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface StudentAttendanceResponse {
  attendance: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListParams {
  school_id?: string;
  student_id?: string;
  date?: string;
  status?: 'present' | 'absent' | 'tardy' | 'excused';
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  records: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface DisputesListParams {
  school_id?: string;
  student_id?: string;
  status?: 'pending' | 'approved' | 'rejected';
  page?: number;
  page_size?: number;
}

export interface DisputesListResponse {
  disputes: AttendanceDispute[];
  total: number;
  page: number;
  page_size: number;
}

export interface NotificationsListParams {
  student_id?: string;
  type?: 'absence_alert' | 'tardy_alert' | 'attendance_summary';
  status?: 'pending' | 'sent' | 'failed' | 'delivered';
  channel?: 'email' | 'sms';
  page?: number;
  page_size?: number;
}

export interface NotificationsListResponse {
  notifications: Notification[];
  total: number;
  page: number;
  page_size: number;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'tardy', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const DISPUTE_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type DisputeStatus = typeof DISPUTE_STATUS_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['absence_alert', 'tardy_alert', 'attendance_summary'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'failed', 'delivered'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];

export const NOTIFICATION_CHANNEL_OPTIONS = ['email', 'sms'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];

export const ALERT_CHANNEL_OPTIONS = ['email', 'sms', 'both'] as const;
export type AlertChannel = typeof ALERT_CHANNEL_OPTIONS[number];