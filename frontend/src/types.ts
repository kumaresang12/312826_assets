export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface EmployeeRequest {
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  department: string;
  job_title?: string | null;
  employee_group: EmployeeGroup;
  hourly_rate: number;
  overtime_eligible?: boolean;
  hire_date?: string;
  status?: EmployeeStatus;
}

export interface EmployeeResponse {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone?: string | null;
  department: string;
  job_title?: string | null;
  employee_group: EmployeeGroup;
  hourly_rate: number;
  overtime_eligible: boolean;
  hire_date?: string | null;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRequest {
  employee_id: string;
  punch_type: PunchType;
  punch_time: string;
  location_lat?: number | null;
  location_lng?: number | null;
  notes?: string | null;
}

export interface AttendanceUpdateRequest {
  punch_time?: string;
  notes?: string | null;
  approval_reason?: string;
}

export interface AttendanceResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  punch_type: PunchType;
  punch_time: string;
  location_lat?: number | null;
  location_lng?: number | null;
  status: AttendanceStatus;
  hours_worked?: number | null;
  overtime_hours?: number | null;
  notes?: string | null;
  approval_reason?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScheduleRequest {
  employee_id: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  break_duration_minutes?: number;
  notes?: string | null;
}

export interface ScheduleResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  break_duration_minutes: number;
  scheduled_hours: number;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OvertimeRequestRequest {
  employee_id: string;
  request_date: string;
  overtime_hours: number;
  reason: string;
  urgency?: OvertimeUrgency;
}

export interface OvertimeRequestUpdateRequest {
  status?: OvertimeStatus;
  approval_notes?: string | null;
}

export interface OvertimeRequestResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  request_date: string;
  overtime_hours: number;
  reason: string;
  urgency: OvertimeUrgency;
  status: OvertimeStatus;
  approval_notes?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceSummaryReport {
  date_from: string;
  date_to: string;
  total_employees: number;
  summary_by_employee: Array<{
    employee_id: string;
    employee_name: string;
    department: string;
    total_hours: number;
    overtime_hours: number;
    days_present: number;
    days_absent: number;
    late_count: number;
  }>;
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  employee_group?: EmployeeGroup[];
  status?: EmployeeStatus;
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  employees: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListParams {
  employee_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus[];
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  records: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ScheduleListParams {
  employee_id?: string;
  department?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface ScheduleListResponse {
  schedules: ScheduleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface OvertimeRequestListParams {
  employee_id?: string;
  status?: OvertimeStatus[];
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface OvertimeRequestListResponse {
  requests: OvertimeRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const EMPLOYEE_GROUP_OPTIONS = ['full_time', 'part_time', 'contractor', 'union', 'exempt', 'non_exempt'] as const;
export type EmployeeGroup = typeof EMPLOYEE_GROUP_OPTIONS[number];

export const EMPLOYEE_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export const PUNCH_TYPE_OPTIONS = ['clock_in', 'clock_out', 'break_start', 'break_end'] as const;
export type PunchType = typeof PUNCH_TYPE_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'early_departure'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const OVERTIME_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type OvertimeStatus = typeof OVERTIME_STATUS_OPTIONS[number];

export const OVERTIME_URGENCY_OPTIONS = ['low', 'medium', 'high'] as const;
export type OvertimeUrgency = typeof OVERTIME_URGENCY_OPTIONS[number];

export type CreateEmployeeInput = Omit<EmployeeRequest, 'status'> & { status: EmployeeStatus };
export type UpdateEmployeeInput = Partial<CreateEmployeeInput>;
export type CreateAttendanceInput = AttendanceRequest;
export type UpdateAttendanceInput = AttendanceUpdateRequest;
export type CreateScheduleInput = ScheduleRequest;
export type UpdateScheduleInput = Partial<ScheduleRequest>;
export type CreateOvertimeRequestInput = OvertimeRequestRequest;
export type UpdateOvertimeRequestInput = OvertimeRequestUpdateRequest;