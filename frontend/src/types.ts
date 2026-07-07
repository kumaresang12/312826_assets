export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'early_departure'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const PERIOD_OPTIONS = ['current_month', 'last_30_days', 'current_year'] as const;
export type Period = typeof PERIOD_OPTIONS[number];

export const REPORT_TYPE_OPTIONS = ['monthly_summary', 'detailed_attendance', 'punctuality', 'absence'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];

export const FORMAT_OPTIONS = ['pdf', 'csv'] as const;
export type Format = typeof FORMAT_OPTIONS[number];

export const IMPORT_STRATEGY_OPTIONS = ['replace', 'append'] as const;
export type ImportStrategy = typeof IMPORT_STRATEGY_OPTIONS[number];

export const IMPORT_STATUS_OPTIONS = ['queued', 'processing', 'completed', 'failed'] as const;
export type ImportStatus = typeof IMPORT_STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
  arrival_time: string | null;
  departure_time: string | null;
  notes: string | null;
  minutes_late: number | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceSummary {
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
  early_departure_days: number;
  attendance_rate: number;
  punctuality_rate: number;
  avg_minutes_late: number | null;
}

export interface AttendanceListParams {
  start_date?: string;
  end_date?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  data: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface LoginRequest {
  access_code: string;
}

export interface LoginResponse {
  token: string;
  student_id: string;
  expires_at: string;
}

export interface WeeklyData {
  week_start: string;
  attendance_rate: number;
  late_count: number;
}

export interface TrendsComparison {
  current_week_vs_previous: number;
  current_month_vs_previous: number;
}

export interface AttendanceTrends {
  weekly_data: WeeklyData[];
  punctuality_index: number;
  comparison: TrendsComparison;
}

export interface ReportRequest {
  report_type: ReportType;
  format: Format;
  start_date?: string;
  end_date?: string;
}

export interface ReportResponse {
  id: string;
  download_url: string;
  expires_at: string;
}

export interface NotificationPreferences {
  id: string;
  email: string;
  phone: string | null;
  absence_alerts: boolean;
  late_alerts: boolean;
  trend_warnings: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferencesRequest {
  email: string;
  phone: string | null;
  absence_alerts: boolean;
  late_alerts: boolean;
  trend_warnings: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
}

export interface ImportResponse {
  job_id: string;
  status: string;
}

export interface ImportJob {
  id: string;
  filename?: string;
  status: ImportStatus;
  import_strategy?: ImportStrategy;
  total_records: number;
  processed_records: number;
  error_count: number;
  error_details: string[] | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HealthResponse {
  status: string;
}