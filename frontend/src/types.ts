export interface Department {
  id: string;
  name: string;
  description: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  first_name: string;
  last_name: string;
  department_id: string;
  department_name: string;
  specialization: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TimeSlot {
  date: string;
  time: string;
  available: boolean;
}

export const APPOINTMENT_REQUEST_STATUS_OPTIONS = ['PENDING', 'CONFIRMED', 'REJECTED', 'EXPIRED'] as const;
export type AppointmentRequestStatus = typeof APPOINTMENT_REQUEST_STATUS_OPTIONS[number];

export interface AppointmentRequest {
  id: string;
  reference_id: string;
  patient_first_name: string;
  patient_last_name: string;
  patient_phone: string;
  patient_email: string;
  department_id: string;
  department_name: string;
  doctor_id: string;
  doctor_name: string;
  requested_date: string;
  requested_time: string;
  reason_for_visit: string;
  medications: string | null;
  allergies: string | null;
  insurance_id: string | null;
  status: AppointmentRequestStatus;
  rejection_reason: string | null;
  alternative_dates: string[] | null;
  confirmed_date: string | null;
  confirmed_time: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAppointmentRequest {
  patient_first_name: string;
  patient_last_name: string;
  patient_phone: string;
  patient_email: string;
  department_id: string;
  doctor_id: string;
  requested_date: string;
  requested_time: string;
  reason_for_visit: string;
  medications?: string | null;
  allergies?: string | null;
  insurance_id?: string | null;
}

export const UPDATE_APPOINTMENT_REQUEST_STATUS_OPTIONS = ['CONFIRMED', 'REJECTED'] as const;
export type UpdateAppointmentRequestStatus = typeof UPDATE_APPOINTMENT_REQUEST_STATUS_OPTIONS[number];

export interface UpdateAppointmentRequest {
  status: UpdateAppointmentRequestStatus;
  rejection_reason?: string | null;
  alternative_dates?: string[] | null;
  confirmed_date?: string | null;
  confirmed_time?: string | null;
  processed_by: string;
}

export interface AppointmentRequestListParams {
  status?: string;
  department_id?: string;
  doctor_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentRequestList {
  items: AppointmentRequest[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const APPOINTMENT_STATUS_OPTIONS = ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export interface Appointment {
  id: string;
  appointment_request_id: string;
  patient_first_name: string;
  patient_last_name: string;
  patient_phone: string;
  patient_email: string;
  department_id: string;
  department_name: string;
  doctor_id: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  reason_for_visit: string;
  medications: string | null;
  allergies: string | null;
  insurance_id: string | null;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentListParams {
  doctor_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentList {
  items: Appointment[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DoctorSchedule {
  id: string;
  doctor_id: string;
  doctor_name: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  buffer_minutes: number;
  max_appointments_per_day: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateDoctorSchedule {
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  buffer_minutes?: number;
  max_appointments_per_day: number;
}

export interface UpdateDoctorSchedule {
  day_of_week?: number;
  start_time?: string;
  end_time?: string;
  slot_duration_minutes?: number;
  buffer_minutes?: number;
  max_appointments_per_day?: number;
  active?: boolean;
}

export interface DoctorScheduleListParams {
  doctor_id?: string;
}

export interface AnalyticsDashboard {
  total_requests: number;
  pending_requests: number;
  confirmed_appointments: number;
  rejected_requests: number;
  completion_rate: number;
  average_processing_hours?: number;
  department_stats: Array<{
    department_name: string;
    total_requests: number;
    pending_count: number;
    confirmed_count: number;
  }>;
  daily_trends: Array<{
    date: string;
    requests_count: number;
    confirmations_count: number;
  }>;
}

export interface AnalyticsDashboardParams {
  date_from?: string;
  date_to?: string;
  department_id?: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}