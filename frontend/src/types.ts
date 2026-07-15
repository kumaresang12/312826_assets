export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  medical_history?: string;
}

export interface PatientUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  medical_history?: string;
  status?: 'active' | 'inactive' | 'deceased';
}

export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  medical_history: string | null;
  status: 'active' | 'inactive' | 'deceased';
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
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentRequest {
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  reason: string;
  notes?: string;
}

export interface AppointmentUpdateRequest {
  appointment_datetime?: string;
  reason?: string;
  notes?: string;
  status?: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  appointment_datetime: string;
  reason: string;
  notes: string | null;
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  created_at: string;
  updated_at: string;
}

export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  items: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DoctorResponse {
  id: string;
  first_name: string;
  last_name: string;
  specialization: string;
  phone: string;
  email: string;
}

export interface AdmissionRequest {
  patient_id: string;
  bed_id: string;
  admission_reason: string;
  admitting_doctor_id: string;
  expected_discharge_date?: string | null;
}

export interface AdmissionUpdateRequest {
  bed_id?: string;
  admission_reason?: string;
  expected_discharge_date?: string | null;
  actual_discharge_date?: string | null;
  discharge_notes?: string;
  status?: 'admitted' | 'discharged' | 'transferred';
}

export interface AdmissionResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  bed_id: string;
  bed_number: string;
  ward: string;
  admission_date: string;
  admission_reason: string;
  admitting_doctor_id: string;
  admitting_doctor_name: string;
  expected_discharge_date: string | null;
  actual_discharge_date: string | null;
  discharge_notes: string | null;
  status: 'admitted' | 'discharged' | 'transferred';
  created_at: string;
  updated_at: string;
}

export interface AdmissionListParams {
  patient_id?: string;
  status?: string;
  ward?: string;
  page?: number;
  page_size?: number;
}

export interface AdmissionListResponse {
  items: AdmissionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BedResponse {
  id: string;
  bed_number: string;
  ward: string;
  room_number: string;
  bed_type: 'general' | 'icu' | 'private' | 'semi_private';
  status: 'available' | 'occupied' | 'maintenance';
  patient_name: string | null;
}

export interface PrescriptionRequest {
  patient_id: string;
  doctor_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration_days: number;
  instructions?: string;
  notes?: string;
}

export interface PrescriptionUpdateRequest {
  dosage?: string;
  frequency?: string;
  duration_days?: number;
  instructions?: string;
  notes?: string;
  status?: 'active' | 'completed' | 'cancelled';
}

export interface PrescriptionResponse {
  id: string;
  prescription_number: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration_days: number;
  instructions: string | null;
  notes: string | null;
  status: 'active' | 'completed' | 'cancelled';
  prescribed_date: string;
  created_at: string;
  updated_at: string;
}

export interface PrescriptionListParams {
  patient_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface PrescriptionListResponse {
  items: PrescriptionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const ADMISSION_STATUS_OPTIONS = ['admitted', 'discharged', 'transferred'] as const;
export type AdmissionStatus = typeof ADMISSION_STATUS_OPTIONS[number];

export const BED_TYPE_OPTIONS = ['general', 'icu', 'private', 'semi_private'] as const;
export type BedType = typeof BED_TYPE_OPTIONS[number];

export const BED_STATUS_OPTIONS = ['available', 'occupied', 'maintenance'] as const;
export type BedStatus = typeof BED_STATUS_OPTIONS[number];

export const PRESCRIPTION_STATUS_OPTIONS = ['active', 'completed', 'cancelled'] as const;
export type PrescriptionStatus = typeof PRESCRIPTION_STATUS_OPTIONS[number];