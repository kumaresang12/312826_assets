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
  gender: Gender | null;
  phone: string;
  email: string;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  insurance_carrier: string | null;
  insurance_policy_number: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  date_of_birth: string;
  gender: Gender | null;
  phone: string;
  email: string;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  insurance_carrier: string | null;
  insurance_policy_number: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentRequest {
  patient_id: string;
  provider_id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason: string | null;
  notes: string | null;
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  provider_id: string;
  patient_name: string;
  provider_name: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordRequest {
  patient_id: string;
  provider_id: string;
  visit_date: string;
  visit_type: VisitType;
  chief_complaint: string | null;
  history_present_illness: string | null;
  physical_examination: string | null;
  assessment: string | null;
  plan: string | null;
  vital_signs: Record<string, unknown> | null;
  medications: string[] | null;
  allergies: string[] | null;
  diagnosis_codes: string[] | null;
}

export interface MedicalRecordResponse {
  id: string;
  patient_id: string;
  provider_id: string;
  patient_name: string;
  provider_name: string;
  visit_date: string;
  visit_type: VisitType;
  chief_complaint: string | null;
  history_present_illness: string | null;
  physical_examination: string | null;
  assessment: string | null;
  plan: string | null;
  vital_signs: Record<string, unknown> | null;
  medications: string[] | null;
  allergies: string[] | null;
  diagnosis_codes: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  title: string;
  specialty: Specialty;
  license_number: string;
  phone: string;
  email: string;
  status: ProviderStatus;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  insurance_carrier?: string;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AppointmentListParams {
  patient_id?: string;
  provider_id?: string;
  status?: AppointmentStatus[];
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
  total_pages: number;
}

export interface MedicalRecordListParams {
  patient_id?: string;
  provider_id?: string;
  visit_type?: VisitType;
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
  total_pages: number;
}

export interface ProviderListParams {
  search?: string;
  specialty?: Specialty;
  status?: ProviderStatus;
  page?: number;
  page_size?: number;
}

export interface ProviderListResponse {
  providers: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface HealthResponse {
  status: string;
}

export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['routine', 'follow_up', 'urgent', 'consultation'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const VISIT_TYPE_OPTIONS = ['routine', 'follow_up', 'urgent', 'emergency'] as const;
export type VisitType = typeof VISIT_TYPE_OPTIONS[number];

export const SPECIALTY_OPTIONS = ['family_medicine', 'internal_medicine', 'cardiology', 'dermatology', 'orthopedics', 'pediatrics', 'psychiatry', 'radiology'] as const;
export type Specialty = typeof SPECIALTY_OPTIONS[number];

export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];