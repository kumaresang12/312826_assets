export const PROVIDER_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'ON_LEAVE'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['CONSULTATION', 'FOLLOW_UP', 'PROCEDURE', 'EMERGENCY'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  specialization: string;
  email: string;
  phone: string | null;
  license_number: string | null;
  status: ProviderStatus;
  consultation_duration_minutes: number;
  working_hours_start: string;
  working_hours_end: string;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreate {
  first_name: string;
  last_name: string;
  specialization: string;
  email: string;
  phone?: string;
  license_number?: string;
  status?: ProviderStatus;
  consultation_duration_minutes?: number;
  working_hours_start?: string;
  working_hours_end?: string;
}
export interface ProviderUpdate {
  first_name?: string;
  last_name?: string;
  specialization?: string;
  email?: string;
  phone?: string;
  license_number?: string;
  status?: ProviderStatus;
  consultation_duration_minutes?: number;
  working_hours_start?: string;
  working_hours_end?: string;
}
export interface ProviderListParams {
  search?: string;
  specialization?: string;
  status?: ProviderStatus;
  sort_by?: 'name' | 'specialization' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProviderListResponse {
  items: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PatientResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  email: string;
  phone: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  notes?: string;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  email?: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  notes?: string;
}
export interface PatientListParams {
  search?: string;
  sort_by?: 'name' | 'date_of_birth' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  provider_id: string;
  provider_name: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  provider_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_type: AppointmentType;
  reason?: string;
  notes?: string;
}
export interface AppointmentUpdate {
  appointment_date?: string;
  start_time?: string;
  end_time?: string;
  appointment_type?: AppointmentType;
  status?: AppointmentStatus;
  reason?: string;
  notes?: string;
}
export interface AppointmentListParams {
  provider_id?: string;
  patient_id?: string;
  status?: AppointmentStatus;
  appointment_type?: AppointmentType;
  start_date?: string;
  end_date?: string;
  sort_by?: 'appointment_date' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AppointmentListResponse {
  items: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_appointments_today: number;
  completed_appointments_today: number;
  cancelled_appointments_today: number;
  no_show_today: number;
  total_patients: number;
  total_providers: number;
  active_providers: number;
  upcoming_appointments: number;
}
export interface TodaysAppointmentsResponse {
  items: AppointmentResponse[];
  total: number;
}
export interface RescheduleInput {
  appointment_date: string;
  start_time: string;
  end_time: string;
}
export interface CancelInput {
  cancellation_reason: string;
}