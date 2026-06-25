export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const DOCTOR_STATUS_OPTIONS = ['active', 'on_leave', 'inactive'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'emergency', 'telemedicine'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  allergies: string | null;
  medical_notes: string | null;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  allergies?: string | null;
  medical_notes?: string | null;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone?: string;
  email?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  allergies?: string | null;
  medical_notes?: string | null;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  sort_by?: 'last_name' | 'created_at' | 'date_of_birth';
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
export interface DoctorResponse {
  id: string;
  first_name: string;
  last_name: string;
  specialty: string;
  license_number: string | null;
  phone: string;
  email: string | null;
  consultation_fee: number | null;
  bio: string | null;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}
export interface DoctorCreate {
  first_name: string;
  last_name: string;
  specialty: string;
  license_number?: string | null;
  phone: string;
  email?: string | null;
  consultation_fee?: number | null;
  bio?: string | null;
}
export interface DoctorUpdate {
  first_name?: string;
  last_name?: string;
  specialty?: string;
  license_number?: string | null;
  phone?: string;
  email?: string | null;
  consultation_fee?: number | null;
  bio?: string | null;
  status?: DoctorStatus;
}
export interface DoctorListParams {
  search?: string;
  specialty?: string;
  status?: DoctorStatus;
  sort_by?: 'last_name' | 'specialty' | 'created_at';
  order?: 'asc' | 'desc';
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
export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason: string | null;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason?: string | null;
  notes?: string | null;
}
export interface AppointmentUpdate {
  doctor_id?: string;
  appointment_datetime?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  reason?: string | null;
  notes?: string | null;
  status?: AppointmentStatus;
}
export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'appointment_datetime' | 'created_at';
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
  total_patients: number;
  active_patients: number;
  total_doctors: number;
  active_doctors: number;
  todays_appointments: number;
  pending_appointments: number;
  completed_appointments_today: number;
  cancelled_appointments_today: number;
}
export interface UpcomingAppointmentsResponse {
  items: AppointmentResponse[];
}