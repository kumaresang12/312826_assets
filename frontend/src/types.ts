export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['active', 'discharged', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export const DEPARTMENT_OPTIONS = ['cardiology', 'neurology', 'orthopedics', 'pediatrics', 'general_medicine', 'emergency', 'surgery'] as const;
export type Department = typeof DEPARTMENT_OPTIONS[number];
export const DOCTOR_STATUS_OPTIONS = ['active', 'on_leave', 'inactive'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'emergency', 'routine_checkup', 'procedure'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['consultation', 'lab_result', 'prescription', 'diagnosis', 'procedure'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone_number: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  blood_type?: BloodType;
  allergies?: string;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone_number?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  blood_type?: BloodType;
  allergies?: string;
  status?: PatientStatus;
}
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone_number: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  blood_type?: BloodType;
  allergies?: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  gender?: Gender;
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
export interface DoctorCreate {
  first_name: string;
  last_name: string;
  department: Department;
  specialization: string;
  phone_number: string;
  email: string;
  license_number?: string;
  years_of_experience?: number;
}
export interface DoctorUpdate {
  first_name?: string;
  last_name?: string;
  department?: Department;
  specialization?: string;
  phone_number?: string;
  email?: string;
  license_number?: string;
  years_of_experience?: number;
  status?: DoctorStatus;
}
export interface DoctorResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  department: Department;
  specialization: string;
  phone_number: string;
  email: string;
  license_number?: string;
  years_of_experience?: number;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}
export interface DoctorListParams {
  search?: string;
  department?: Department;
  status?: DoctorStatus;
  sort_by?: 'last_name' | 'created_at';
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
export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  scheduled_at: string;
  appointment_type: AppointmentType;
  duration_minutes: number;
  reason?: string;
  notes?: string;
}
export interface AppointmentUpdate {
  doctor_id?: string;
  scheduled_at?: string;
  appointment_type?: AppointmentType;
  duration_minutes?: number;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}
export interface AppointmentResponse {
  id: string;
  appointment_number: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  scheduled_at: string;
  appointment_type: AppointmentType;
  duration_minutes: number;
  reason?: string;
  notes?: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}
export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'scheduled_at' | 'created_at';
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
export interface MedicalRecordCreate {
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  record_type: RecordType;
  record_date: string;
  title: string;
  description?: string;
  diagnosis?: string;
  treatment?: string;
  medications?: string;
  follow_up_instructions?: string;
}
export interface MedicalRecordUpdate {
  record_type?: RecordType;
  record_date?: string;
  title?: string;
  description?: string;
  diagnosis?: string;
  treatment?: string;
  medications?: string;
  follow_up_instructions?: string;
}
export interface MedicalRecordResponse {
  id: string;
  record_number: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  appointment_id?: string;
  record_type: RecordType;
  record_date: string;
  title: string;
  description?: string;
  diagnosis?: string;
  treatment?: string;
  medications?: string;
  follow_up_instructions?: string;
  created_at: string;
  updated_at: string;
}
export interface MedicalRecordListParams {
  patient_id?: string;
  doctor_id?: string;
  record_type?: RecordType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'record_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MedicalRecordListResponse {
  items: MedicalRecordResponse[];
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
  appointments_today: number;
  appointments_scheduled: number;
  appointments_completed_today: number;
  recent_records: number;
}