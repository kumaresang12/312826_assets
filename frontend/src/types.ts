export interface Doctor {
  id: string;
  employee_id: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  qualification: string;
  experience_years: number;
  consultation_fee: number;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}
export const DOCTOR_STATUS_OPTIONS = ['active', 'on_leave', 'inactive'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export interface DoctorCreate {
  name: string;
  email: string;
  phone?: string;
  specialization: string;
  qualification?: string;
  experience_years?: number;
  consultation_fee?: number;
  status: DoctorStatus;
}
export interface DoctorUpdate {
  name?: string;
  email?: string;
  phone?: string;
  specialization?: string;
  qualification?: string;
  experience_years?: number;
  consultation_fee?: number;
  status?: DoctorStatus;
}
export interface DoctorListResponse {
  items: Doctor[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DoctorListParams {
  search?: string;
  specialization?: string;
  status?: DoctorStatus | '';
  sort_by?: 'name' | 'specialization' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Patient {
  id: string;
  patient_number: string;
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: Gender;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  blood_type: BloodType | null;
  created_at: string;
  updated_at: string;
}
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export interface PatientCreate {
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: Gender;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  blood_type?: BloodType | null;
}
export interface PatientUpdate {
  name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  gender?: Gender;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  blood_type?: BloodType | null;
}
export interface PatientListResponse {
  items: Patient[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PatientListParams {
  search?: string;
  gender?: Gender | '';
  sort_by?: 'name' | 'date_of_birth' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Appointment {
  id: string;
  appointment_number: string;
  patient_id: string;
  doctor_id: string;
  patient_name: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  reason: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes?: number;
  reason: string;
  notes?: string | null;
}
export interface AppointmentUpdate {
  appointment_date?: string;
  appointment_time?: string;
  duration_minutes?: number;
  reason?: string;
  status?: AppointmentStatus;
  notes?: string | null;
}
export interface AppointmentListResponse {
  items: Appointment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AppointmentListParams {
  doctor_id?: string;
  patient_id?: string;
  status?: AppointmentStatus | '';
  date_from?: string;
  date_to?: string;
  sort_by?: 'appointment_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_doctors: number;
  active_doctors: number;
  total_patients: number;
  total_appointments: number;
  appointments_today: number;
  appointments_this_week: number;
  pending_appointments: number;
  completed_appointments: number;
}
export interface TodayAppointmentsResponse {
  items: Appointment[];
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}