export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_number?: string;
  status?: PatientStatus;
}

export interface PatientResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_number?: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface DoctorRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialization: string;
  license_number: string;
  years_of_experience?: number;
  consultation_fee?: number;
  status?: DoctorStatus;
}

export interface DoctorResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialization: string;
  license_number: string;
  years_of_experience?: number;
  consultation_fee?: number;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentRequest {
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  notes?: string;
  status: AppointmentStatus;
  patient_name: string;
  doctor_name: string;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DoctorListParams {
  search?: string;
  specialization?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface DoctorListResponse {
  doctors: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentListParams {
  doctor_id?: string;
  patient_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  appointments: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const DOCTOR_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'emergency'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];