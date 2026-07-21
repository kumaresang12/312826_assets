export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  allergies?: string;
  status?: 'active' | 'inactive' | 'deceased';
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  phone?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  allergies?: string;
  status?: 'active' | 'inactive' | 'deceased';
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  allergies?: string;
  status: 'active' | 'inactive' | 'deceased';
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  patient_id: string;
  provider_id: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: 'consultation' | 'follow_up' | 'procedure' | 'emergency';
  duration_minutes?: number;
  notes?: string;
  status?: 'scheduled' | 'confirmed' | 'checked_in' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
}

export interface AppointmentUpdate {
  appointment_date?: string;
  appointment_time?: string;
  appointment_type?: 'consultation' | 'follow_up' | 'procedure' | 'emergency';
  duration_minutes?: number;
  notes?: string;
  status?: 'scheduled' | 'confirmed' | 'checked_in' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  provider_id: string;
  patient_name?: string;
  provider_name?: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: 'consultation' | 'follow_up' | 'procedure' | 'emergency';
  duration_minutes: number;
  notes?: string;
  status: 'scheduled' | 'confirmed' | 'checked_in' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordCreate {
  patient_id: string;
  record_type: 'soap_note' | 'vital_signs' | 'lab_result' | 'medication' | 'procedure';
  content: Record<string, unknown>;
  notes?: string;
  provider_id?: string;
}

export interface MedicalRecordUpdate {
  content?: Record<string, unknown>;
  notes?: string;
}

export interface MedicalRecordResponse {
  id: string;
  patient_id: string;
  patient_name?: string;
  record_type: 'soap_note' | 'vital_signs' | 'lab_result' | 'medication' | 'procedure';
  content: Record<string, unknown>;
  notes?: string;
  provider_id?: string;
  provider_name?: string;
  created_at: string;
  updated_at: string;
}

export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  specialty: string;
  license_number?: string;
  phone?: string;
  email?: string;
  status: 'active' | 'inactive';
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

export interface AppointmentListParams {
  patient_id?: string;
  provider_id?: string;
  status?: string[];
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

export interface MedicalRecordListParams {
  patient_id?: string;
  record_type?: string[];
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface MedicalRecordListResponse {
  items: MedicalRecordResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ProviderListParams {
  specialty?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface ProviderListResponse {
  items: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'emergency'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const RECORD_TYPE_OPTIONS = ['soap_note', 'vital_signs', 'lab_result', 'medication', 'procedure'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];

export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];