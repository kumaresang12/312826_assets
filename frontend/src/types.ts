export interface Patient {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: PatientGender;
  email: string;
  phone: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  blood_type: BloodType | null;
  allergies: string | null;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: PatientGender;
  email: string;
  phone: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  blood_type?: BloodType | null;
  allergies?: string | null;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: PatientGender;
  email?: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  blood_type?: BloodType | null;
  allergies?: string | null;
  status?: PatientStatus;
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
  status?: PatientStatus;
  gender?: PatientGender;
  sort_by?: 'last_name' | 'date_of_birth' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const PATIENT_GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type PatientGender = typeof PATIENT_GENDER_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export interface Doctor {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialty: DoctorSpecialty;
  license_number: string;
  license_expiry: string;
  consultation_fee: number;
  bio: string | null;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}
export interface DoctorCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialty: DoctorSpecialty;
  license_number: string;
  license_expiry: string;
  consultation_fee: number;
  bio?: string | null;
}
export interface DoctorUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  specialty?: DoctorSpecialty;
  license_number?: string;
  license_expiry?: string;
  consultation_fee?: number;
  bio?: string | null;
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
  specialty?: DoctorSpecialty;
  status?: DoctorStatus;
  sort_by?: 'last_name' | 'specialty' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const DOCTOR_SPECIALTY_OPTIONS = ['general_practice', 'cardiology', 'dermatology', 'neurology', 'orthopedics', 'pediatrics', 'psychiatry', 'radiology'] as const;
export type DoctorSpecialty = typeof DOCTOR_SPECIALTY_OPTIONS[number];
export const DOCTOR_STATUS_OPTIONS = ['active', 'on_leave', 'inactive'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export interface Appointment {
  id: string;
  appointment_number: string;
  patient_id: string;
  doctor_id: string;
  patient_name: string;
  doctor_name: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason: string;
  notes?: string | null;
}
export interface AppointmentUpdate {
  patient_id?: string;
  doctor_id?: string;
  scheduled_at?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  status?: AppointmentStatus;
  reason?: string;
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
  patient_id?: string;
  doctor_id?: string;
  status?: AppointmentStatus;
  appointment_type?: AppointmentType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'scheduled_at' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'emergency', 'routine_checkup', 'procedure'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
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
  items: Appointment[];
}