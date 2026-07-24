export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface PatientRequest {
  name: string;
  species: 'cat' | 'dog' | 'bird' | 'rabbit' | 'other';
  breed: string;
  date_of_birth: string;
  gender?: 'male' | 'female' | 'unknown';
  color?: string;
  weight?: number;
  microchip_id?: string;
  owner_name: string;
  owner_phone: string;
  owner_email?: string;
  owner_address?: string;
  emergency_contact?: string;
  emergency_phone?: string;
  status?: 'active' | 'inactive';
  notes?: string;
}

export interface PatientResponse extends PatientRequest {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface AppointmentRequest {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: 'consultation' | 'follow_up' | 'surgery' | 'vaccination' | 'emergency';
  duration_minutes?: number;
  status?: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  reason?: string;
}

export interface AppointmentResponse extends AppointmentRequest {
  id: string;
  created_at: string;
  updated_at: string;
  patient_name: string;
  doctor_name: string;
}

export interface MedicalRecordRequest {
  patient_id: string;
  doctor_id: string;
  record_type: 'examination' | 'surgery' | 'vaccination' | 'lab_result';
  record_date: string;
  chief_complaint?: string;
  examination_notes?: string;
  diagnosis?: string;
  treatment?: string;
  medications?: string;
  follow_up_required?: boolean;
  follow_up_date?: string;
  weight?: number;
  temperature?: number;
  heart_rate?: number;
  respiratory_rate?: number;
}

export interface MedicalRecordResponse extends MedicalRecordRequest {
  id: string;
  created_at: string;
  updated_at: string;
  patient_name: string;
  doctor_name: string;
}

export interface DoctorResponse {
  id: string;
  name: string;
  specialization: string;
  phone?: string;
  email?: string;
  status: 'active' | 'inactive';
}

export interface PatientListParams {
  search?: string;
  species?: string;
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

export interface AppointmentListParams {
  date_from?: string;
  date_to?: string;
  doctor_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  appointments: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicalRecordListParams {
  patient_id?: string;
  record_type?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface MedicalRecordListResponse {
  records: MedicalRecordResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DoctorListResponse {
  doctors: DoctorResponse[];
}

export const SPECIES_OPTIONS = ['cat', 'dog', 'bird', 'rabbit', 'other'] as const;
export type Species = typeof SPECIES_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'unknown'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'surgery', 'vaccination', 'emergency'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const RECORD_TYPE_OPTIONS = ['examination', 'surgery', 'vaccination', 'lab_result'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];

export const DOCTOR_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];