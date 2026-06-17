export const PATIENT_GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type PatientGender = typeof PATIENT_GENDER_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'annual_checkup', 'urgent'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['clinical_note', 'lab_result', 'prescription', 'imaging'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: PatientGender;
  phone: string;
  email: string;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}
export interface PatientCreateRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: PatientGender;
  phone: string;
  email: string;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
}
export interface PatientUpdateRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: PatientGender;
  phone?: string;
  email?: string;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  gender?: PatientGender;
  status?: PatientStatus;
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
export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  specialty: string;
  email: string;
  phone: string;
  license_number?: string;
  npi_number?: string;
  status: ProviderStatus;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreateRequest {
  first_name: string;
  last_name: string;
  specialty: string;
  email: string;
  phone: string;
  license_number?: string;
  npi_number?: string;
}
export interface ProviderUpdateRequest {
  first_name?: string;
  last_name?: string;
  specialty?: string;
  email?: string;
  phone?: string;
  license_number?: string;
  npi_number?: string;
  status?: ProviderStatus;
}
export interface ProviderListParams {
  search?: string;
  specialty?: string;
  status?: ProviderStatus;
  page?: number;
  page_size?: number;
}
export interface ProviderListResponse {
  items: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  provider_id: string;
  provider_name: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreateRequest {
  patient_id: string;
  provider_id: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason?: string;
  notes?: string;
}
export interface AppointmentUpdateRequest {
  provider_id?: string;
  appointment_datetime?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  status?: AppointmentStatus;
  reason?: string;
  notes?: string;
}
export interface AppointmentListParams {
  patient_id?: string;
  provider_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'appointment_datetime' | 'created_at';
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
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  provider_id: string;
  provider_name: string;
  record_type: RecordType;
  record_date: string;
  chief_complaint?: string;
  diagnosis?: string;
  diagnosis_code?: string;
  treatment_plan?: string;
  medications?: string;
  allergies?: string;
  vital_signs?: string;
  lab_results?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface MedicalRecordCreateRequest {
  patient_id: string;
  provider_id: string;
  record_type: RecordType;
  record_date: string;
  chief_complaint?: string;
  diagnosis?: string;
  diagnosis_code?: string;
  treatment_plan?: string;
  medications?: string;
  allergies?: string;
  vital_signs?: string;
  lab_results?: string;
  notes?: string;
}
export interface MedicalRecordUpdateRequest {
  record_type?: RecordType;
  record_date?: string;
  chief_complaint?: string;
  diagnosis?: string;
  diagnosis_code?: string;
  treatment_plan?: string;
  medications?: string;
  allergies?: string;
  vital_signs?: string;
  lab_results?: string;
  notes?: string;
}
export interface MedicalRecordListParams {
  patient_id?: string;
  provider_id?: string;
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