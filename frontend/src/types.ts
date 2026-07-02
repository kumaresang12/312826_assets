export interface Student {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  program: string;
  status: 'active' | 'inactive' | 'graduated' | 'dropped';
  enrollment_date: string;
  graduation_date: string | null;
  attendance_rate: number;
  created_at: string;
  updated_at: string;
}

export interface StudentRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  program: string;
  status?: 'active' | 'inactive' | 'graduated' | 'dropped';
  enrollment_date: string;
  graduation_date?: string;
}

export interface Class {
  id: string;
  class_number: string;
  name: string;
  instructor_id: string;
  instructor_name: string;
  program: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string;
  description?: string;
  max_students?: number;
  enrolled_count: number;
  attendance_taken: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassRequest {
  name: string;
  instructor_id: string;
  program: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string;
  description?: string;
  max_students?: number;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  recorded_at: string;
  notes?: string;
  recorded_by?: string;
  method: 'manual' | 'qr_code' | 'biometric';
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecordRequest {
  student_id: string;
  class_id: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  notes?: string;
  recorded_by?: string;
  method?: 'manual' | 'qr_code' | 'biometric';
}

export interface Alert {
  id: string;
  alert_number: string;
  title: string;
  description?: string;
  rule_type: 'chronic_absenteeism' | 'certification_risk' | 'module_completion_risk' | 'safety_module_absence' | 'cohort_threshold' | 'trainer_performance' | 'regulatory_threshold';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'resolved' | 'dismissed';
  student_id: string;
  student_name: string;
  assigned_to?: string;
  assigned_to_name: string;
  triggered_at: string;
  resolved_at: string | null;
  resolution_notes?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AlertRequest {
  title: string;
  description?: string;
  rule_type: 'chronic_absenteeism' | 'certification_risk' | 'module_completion_risk' | 'safety_module_absence' | 'cohort_threshold' | 'trainer_performance' | 'regulatory_threshold';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status?: 'active' | 'resolved' | 'dismissed';
  student_id: string;
  assigned_to?: string;
  resolution_notes?: string;
  metadata?: Record<string, unknown>;
}

export interface LeaveRequest {
  id: string;
  request_number: string;
  student_id: string;
  student_name: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: 'pending' | 'approved' | 'denied';
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  reviewer_notes?: string;
  days_requested: number;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestRequest {
  student_id: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface StudentsListResponse {
  results: Student[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface StudentsListParams {
  search?: string;
  status?: 'active' | 'inactive' | 'graduated' | 'dropped';
  program?: string;
  page?: number;
  page_size?: number;
}

export interface ClassesListResponse {
  results: Class[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface ClassesListParams {
  search?: string;
  instructor_id?: string;
  program?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  results: AttendanceRecord[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface AttendanceListParams {
  student_id?: string;
  class_id?: string;
  status?: 'present' | 'absent' | 'late' | 'excused';
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AlertsListResponse {
  results: Alert[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface AlertsListParams {
  status?: 'active' | 'resolved' | 'dismissed';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  rule_type?: 'chronic_absenteeism' | 'certification_risk' | 'module_completion_risk' | 'safety_module_absence' | 'cohort_threshold' | 'trainer_performance' | 'regulatory_threshold';
  student_id?: string;
  assigned_to?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveRequestsListResponse {
  results: LeaveRequest[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface LeaveRequestsListParams {
  student_id?: string;
  status?: 'pending' | 'approved' | 'denied';
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface DashboardStats {
  total_students: number;
  active_students: number;
  attendance_rate: number;
  active_alerts: number;
  classes_today: number;
  chronic_absenteeism_count: number;
  certification_risk_count: number;
  compliance_rate: number;
  average_daily_attendance: number;
}

export interface BulkAttendanceRequest {
  class_id: string;
  records: Array<{
    student_id: string;
    status: 'present' | 'absent' | 'late' | 'excused';
    notes?: string;
  }>;
}

export interface BulkAttendanceResponse {
  created_count: number;
  records: AttendanceRecord[];
}

export interface AttendanceReportParams {
  format: 'json' | 'csv' | 'pdf' | 'excel';
  date_from: string;
  date_to: string;
  student_id?: string;
  program?: string;
  instructor_id?: string;
}

export interface AttendanceReportResponse {
  report_id: string;
  download_url: string;
  expires_at: string;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'dropped'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const ALERT_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type AlertPriority = typeof ALERT_PRIORITY_OPTIONS[number];

export const ALERT_STATUS_OPTIONS = ['active', 'resolved', 'dismissed'] as const;
export type AlertStatus = typeof ALERT_STATUS_OPTIONS[number];

export const ALERT_RULE_TYPE_OPTIONS = ['chronic_absenteeism', 'certification_risk', 'module_completion_risk', 'safety_module_absence', 'cohort_threshold', 'trainer_performance', 'regulatory_threshold'] as const;
export type AlertRuleType = typeof ALERT_RULE_TYPE_OPTIONS[number];

export const LEAVE_REQUEST_STATUS_OPTIONS = ['pending', 'approved', 'denied'] as const;
export type LeaveRequestStatus = typeof LEAVE_REQUEST_STATUS_OPTIONS[number];

export const ATTENDANCE_METHOD_OPTIONS = ['manual', 'qr_code', 'biometric'] as const;
export type AttendanceMethod = typeof ATTENDANCE_METHOD_OPTIONS[number];

export const REPORT_FORMAT_OPTIONS = ['json', 'csv', 'pdf', 'excel'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];