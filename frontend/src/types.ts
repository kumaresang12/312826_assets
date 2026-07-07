export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  middle_name: string | null;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other' | 'unknown';
  phone: string | null;
  email: string | null;
  address: string | null;
  emergency_contact: string | null;
  insurance_info: string | null;
  primary_provider_id: string | null;
  status: 'active' | 'inactive' | 'deceased';
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other' | 'unknown';
  phone: string | null;
  email: string | null;
  address: string | null;
  emergency_contact: string | null;
  insurance_info: string | null;
  primary_provider_id: string | null;
  primary_provider_name: string | null;
  status: 'active' | 'inactive' | 'deceased';
  age: number;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: 'active' | 'inactive' | 'deceased';
  provider_id?: string;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface ClinicalNoteRequest {
  patient_id: string;
  provider_id: string;
  note_type: 'progress' | 'consultation' | 'discharge' | 'admission';
  content: string;
  diagnosis: string | null;
  treatment_plan: string | null;
}

export interface ClinicalNoteResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  provider_id: string;
  provider_name: string;
  note_type: 'progress' | 'consultation' | 'discharge' | 'admission';
  content: string;
  diagnosis: string | null;
  treatment_plan: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClinicalNoteListParams {
  patient_id?: string;
  provider_id?: string;
  note_type?: 'progress' | 'consultation' | 'discharge' | 'admission';
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface ClinicalNoteListResponse {
  notes: ClinicalNoteResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface ProviderRequest {
  first_name: string;
  last_name: string;
  specialty: 'cardiology' | 'neurology' | 'orthopedics' | 'pediatrics' | 'internal_medicine' | 'emergency_medicine';
  license_number: string;
  phone: string | null;
  email: string | null;
  department: string | null;
  status: 'active' | 'inactive';
}

export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  specialty: 'cardiology' | 'neurology' | 'orthopedics' | 'pediatrics' | 'internal_medicine' | 'emergency_medicine';
  license_number: string;
  phone: string | null;
  email: string | null;
  department: string | null;
  status: 'active' | 'inactive';
  patient_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProviderListParams {
  search?: string;
  specialty?: 'cardiology' | 'neurology' | 'orthopedics' | 'pediatrics' | 'internal_medicine' | 'emergency_medicine';
  status?: 'active' | 'inactive';
  page?: number;
  page_size?: number;
}

export interface ProviderListResponse {
  providers: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  notes_today: number;
  active_providers: number;
  recent_notes: ClinicalNoteResponse[];
  recent_patients: PatientResponse[];
}

export const PATIENT_GENDER_OPTIONS = ['male', 'female', 'other', 'unknown'] as const;
export type PatientGender = typeof PATIENT_GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const NOTE_TYPE_OPTIONS = ['progress', 'consultation', 'discharge', 'admission'] as const;
export type NoteType = typeof NOTE_TYPE_OPTIONS[number];

export const PROVIDER_SPECIALTY_OPTIONS = ['cardiology', 'neurology', 'orthopedics', 'pediatrics', 'internal_medicine', 'emergency_medicine'] as const;
export type ProviderSpecialty = typeof PROVIDER_SPECIALTY_OPTIONS[number];

export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];

export type CreatePatientRequest = Omit<PatientRequest, 'status'> & { status?: PatientStatus };
export type UpdatePatientRequest = PatientRequest;
export type CreateClinicalNoteRequest = ClinicalNoteRequest;
export type UpdateClinicalNoteRequest = ClinicalNoteRequest;
export type CreateProviderRequest = Omit<ProviderRequest, 'status'> & { status?: ProviderStatus };
export type UpdateProviderRequest = ProviderRequest;