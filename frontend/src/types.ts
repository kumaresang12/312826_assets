export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'discharged'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const DOCTOR_STATUS_OPTIONS = ['available', 'on_leave', 'busy'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export const SPECIALIZATION_OPTIONS = ['general_practice', 'cardiology', 'neurology', 'orthopedics', 'pediatrics', 'dermatology'] as const;
export type Specialization = typeof SPECIALIZATION_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['consultation', 'diagnosis', 'prescription', 'lab_result', 'procedure'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];

export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string;
  address?: string;
  blood_type?: BloodType;
  allergies?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_number?: string;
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
  email: string;
  address?: string;
  blood_type?: BloodType;
  allergies?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_number?: string;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone?: string;
  email?: string;
  address?: string;
  blood_type?: BloodType;
  allergies?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_number?: string;
  status?: PatientStatus;
}

export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  blood_type?: BloodType;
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
  employee_id: string;
  first_name: string;
  last_name: string;
  specialization: Specialization;
  phone: string;
  email: string;
  license_number: string;
  office_number?: string;
  consultation_fee?: number;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}

export interface DoctorCreate {
  first_name: string;
  last_name: string;
  specialization: Specialization;
  phone: string;
  email: string;
  license_number: string;
  office_number?: string;
  consultation_fee?: number;
}

export interface DoctorUpdate {
  first_name?: string;
  last_name?: string;
  specialization?: Specialization;
  phone?: string;
  email?: string;
  license_number?: string;
  office_number?: string;
  consultation_fee?: number;
  status?: DoctorStatus;
}

export interface DoctorListParams {
  search?: string;
  specialization?: Specialization;
  status?: DoctorStatus;
  sort_by?: 'last_name' | 'specialization' | 'created_at';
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
  appointment_number: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  reason: string;
  notes?: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  reason: string;
  notes?: string;
}

export interface AppointmentUpdate {
  appointment_date?: string;
  appointment_time?: string;
  duration_minutes?: number;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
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
  diagnosis: string;
  symptoms?: string;
  treatment?: string;
  prescription?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordCreate {
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  record_type: RecordType;
  record_date: string;
  diagnosis: string;
  symptoms?: string;
  treatment?: string;
  prescription?: string;
  notes?: string;
}

export interface MedicalRecordUpdate {
  record_type?: RecordType;
  record_date?: string;
  diagnosis?: string;
  symptoms?: string;
  treatment?: string;
  prescription?: string;
  notes?: string;
}

export interface MedicalRecordListParams {
  patient_id?: string;
  doctor_id?: string;
  record_type?: RecordType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'record_date' | 'created_at' | 'record_type';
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
  available_doctors: number;
  todays_appointments: number;
  pending_appointments: number;
  completed_appointments_this_week: number;
  recent_appointments: AppointmentResponse[];
}