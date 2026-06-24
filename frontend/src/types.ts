export const DOCTOR_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export const SPECIALTY_OPTIONS = ['general_practice', 'cardiology', 'dermatology', 'neurology', 'orthopedics', 'pediatrics', 'psychiatry'] as const;
export type Specialty = typeof SPECIALTY_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface DoctorResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: Specialty;
  status: DoctorStatus;
  consultation_duration_minutes: number;
  working_hours_start: string;
  working_hours_end: string;
  created_at: string;
  updated_at: string;
}
export interface DoctorCreate {
  name: string;
  email: string;
  phone: string;
  specialty: Specialty;
  status?: DoctorStatus;
  consultation_duration_minutes?: number;
  working_hours_start?: string;
  working_hours_end?: string;
}
export interface DoctorUpdate {
  name?: string;
  email?: string;
  phone?: string;
  specialty?: Specialty;
  status?: DoctorStatus;
  consultation_duration_minutes?: number;
  working_hours_start?: string;
  working_hours_end?: string;
}
export interface DoctorListParams {
  search?: string;
  specialty?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DoctorListResponse {
  items: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PatientResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: Gender | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  medical_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender?: Gender | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  medical_notes?: string | null;
}
export interface PatientUpdate {
  name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  gender?: Gender | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  medical_notes?: string | null;
}
export interface PatientListParams {
  search?: string;
  sort_by?: string;
  order?: string;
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
  appointment_number: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  doctor_specialty: string;
  appointment_datetime: string;
  end_datetime: string;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  reason?: string | null;
  notes?: string | null;
}
export interface AppointmentUpdate {
  appointment_datetime?: string;
  status?: AppointmentStatus;
  reason?: string | null;
  notes?: string | null;
}
export interface AppointmentListParams {
  doctor_id?: string;
  patient_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: string;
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
export interface AvailabilitySlot {
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}
export interface DoctorAvailabilityResponse {
  doctor_id: string;
  slots: AvailabilitySlot[];
}
export interface DashboardStats {
  total_doctors: number;
  total_patients: number;
  total_appointments_today: number;
  total_appointments_week: number;
  appointments_by_status: {
    scheduled: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    no_show: number;
  };
}